const { sequelize, DataTypes } = require('../db');
const Invoice = require('../models/Invoice')(sequelize, DataTypes);
const InvoiceItem = require('../models/InvoiceItem')(sequelize, DataTypes);
const Product = require('../models/Product')(sequelize, DataTypes);
const User = require('../models/User')(sequelize, DataTypes);

// Initialize associations
if (Invoice.associate) {
  Invoice.associate({ User, InvoiceItem });
}
if (InvoiceItem.associate) {
  InvoiceItem.associate({ Invoice, Product });
}

// CREATE Invoice
exports.createInvoice = async (req, res) => {
  const { invoiceNo, userId, customerName, customerPhone, discount, items } = req.body;
  
  // Validate items array
  if (!items || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ message: 'Items array is required and must not be empty' });
  }

  const t = await sequelize.transaction();

  try {
    let subtotal = 0;
    let gstTotal = 0;
    const invoiceItemsData = [];

    // Process each item
    for (const item of items) {
      const { productId, qty } = item;

      if (!productId || !qty || qty <= 0) {
        await t.rollback();
        return res.status(400).json({ message: 'Invalid item data: productId and qty are required' });
      }

      // Lock product row FOR UPDATE
      const product = await Product.findByPk(productId, {
        lock: t.LOCK.UPDATE,
        transaction: t
      });

      if (!product) {
        await t.rollback();
        return res.status(404).json({ message: `Product with ID ${productId} not found` });
      }

      // Check stock availability
      if (product.stockQty < qty) {
        await t.rollback();
        return res.status(400).json({ 
          message: `Insufficient stock for product ${product.name}. Available: ${product.stockQty}, Required: ${qty}` 
        });
      }

      // Deduct stock
      await product.update(
        { stockQty: product.stockQty - qty },
        { transaction: t }
      );

      // Calculate item totals
      const unitPrice = product.sellingPrice;
      const gstPercent = product.gstPercent || 0;
      const baseAmount = unitPrice * qty;
      const gstAmount = (baseAmount * gstPercent) / 100;
      const itemTotal = baseAmount + gstAmount;

      subtotal += baseAmount;
      gstTotal += gstAmount;

      invoiceItemsData.push({
        productId,
        qty,
        unitPrice,
        gstPercent,
        itemTotal
      });
    }

    // Apply discount
    const discountAmount = discount || 0;
    const grandTotal = subtotal + gstTotal - discountAmount;

    // Create Invoice
    const invoice = await Invoice.create(
      {
        invoiceNo,
        userId,
        customerName,
        customerPhone,
        subtotal,
        discount: discountAmount,
        gstTotal,
        grandTotal
      },
      { transaction: t }
    );

    // Create InvoiceItems
    for (const itemData of invoiceItemsData) {
      await InvoiceItem.create(
        {
          invoiceId: invoice.id,
          ...itemData
        },
        { transaction: t }
      );
    }

    await t.commit();

    res.status(201).json({
      success: true,
      invoiceId: invoice.id,
      invoiceNo: invoice.invoiceNo,
      grandTotal: invoice.grandTotal
    });
  } catch (error) {
    await t.rollback();
    console.error(error);
    res.status(500).json({ error: error.message });
  }
};

// GET all invoices
exports.getAllInvoices = async (req, res) => {
  try {
    const { search, from, to, userId } = req.query;
    const { Op } = require('sequelize');

    // Build where clause
    const where = {};

    // Search by invoiceNo, customerName, or customerPhone
    if (search) {
      where[Op.or] = [
        { invoiceNo: { [Op.like]: `%${search}%` } },
        { customerName: { [Op.like]: `%${search}%` } },
        { customerPhone: { [Op.like]: `%${search}%` } }
      ];
    }

    // Date range filter
    if (from || to) {
      where.createdAt = {};
      if (from) {
        where.createdAt[Op.gte] = new Date(from);
      }
      if (to) {
        where.createdAt[Op.lte] = new Date(to);
      }
    }

    // User filter
    if (userId) {
      where.userId = userId;
    }

    const invoices = await Invoice.findAll({
      where,
      include: [
        {
          model: User,
          as: 'user',
          attributes: ['id', 'name', 'email']
        },
        {
          model: InvoiceItem,
          as: 'items',
          include: [
            {
              model: Product,
              attributes: ['id', 'name', 'sku']
            }
          ]
        }
      ],
      order: [['createdAt', 'DESC']]
    });
    res.json(invoices);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
};

// GET single invoice
exports.getInvoiceById = async (req, res) => {
  try {
    const { id } = req.params;
    const invoice = await Invoice.findByPk(id, {
      include: [
        {
          model: User,
          as: 'user',
          attributes: ['id', 'name', 'email']
        },
        {
          model: InvoiceItem,
          as: 'items',
          include: [
            {
              model: Product,
              attributes: ['id', 'name', 'sku', 'sellingPrice', 'gstPercent']
            }
          ]
        }
      ]
    });

    if (!invoice) {
      return res.status(404).json({ message: 'Invoice not found' });
    }

    res.json(invoice);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
};

// DELETE invoice
exports.deleteInvoice = async (req, res) => {
  const { id } = req.params;
  const t = await sequelize.transaction();

  try {
    const invoice = await Invoice.findByPk(id, {
      include: [
        {
          model: InvoiceItem,
          as: 'items'
        }
      ],
      transaction: t
    });

    if (!invoice) {
      await t.rollback();
      return res.status(404).json({ message: 'Invoice not found' });
    }

    // Restore product stock quantities
    for (const item of invoice.items) {
      const product = await Product.findByPk(item.productId, { transaction: t });
      if (product) {
        await product.update(
          { stockQty: product.stockQty + item.qty },
          { transaction: t }
        );
      }
    }

    // Delete invoice items (if CASCADE is not set)
    await InvoiceItem.destroy({ where: { invoiceId: id }, transaction: t });

    // Delete invoice
    await invoice.destroy({ transaction: t });

    await t.commit();
    res.json({ success: true, message: 'Invoice deleted successfully' });
  } catch (error) {
    await t.rollback();
    console.error(error);
    res.status(500).json({ error: error.message });
  }
};

// GET invoice summary
exports.getInvoiceSummary = async (req, res) => {
  try {
    const { Op } = require('sequelize');
    
    // Get today's date range
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    // Get current month date range
    const firstDayOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    const firstDayOfNextMonth = new Date(today.getFullYear(), today.getMonth() + 1, 1);

    // Today's invoices
    const todayInvoices = await Invoice.findAll({
      where: {
        createdAt: {
          [Op.gte]: today,
          [Op.lt]: tomorrow
        }
      }
    });

    // Monthly invoices
    const monthlyInvoices = await Invoice.findAll({
      where: {
        createdAt: {
          [Op.gte]: firstDayOfMonth,
          [Op.lt]: firstDayOfNextMonth
        }
      }
    });

    // Calculate today's metrics
    const totalInvoicesToday = todayInvoices.length;
    const todayRevenue = todayInvoices.reduce((sum, inv) => sum + parseFloat(inv.grandTotal || 0), 0);
    const todayGst = todayInvoices.reduce((sum, inv) => sum + parseFloat(inv.gstTotal || 0), 0);

    // Calculate monthly revenue
    const monthlyRevenue = monthlyInvoices.reduce((sum, inv) => sum + parseFloat(inv.grandTotal || 0), 0);

    // Count unique customers (by customerPhone or customerName)
    const allInvoices = await Invoice.findAll({
      attributes: ['customerName', 'customerPhone']
    });
    
    const uniqueCustomers = new Set();
    allInvoices.forEach(inv => {
      if (inv.customerPhone) {
        uniqueCustomers.add(inv.customerPhone);
      } else if (inv.customerName) {
        uniqueCustomers.add(inv.customerName);
      }
    });

    res.json({
      totalInvoicesToday,
      todayRevenue: parseFloat(todayRevenue.toFixed(2)),
      todayGst: parseFloat(todayGst.toFixed(2)),
      monthlyRevenue: parseFloat(monthlyRevenue.toFixed(2)),
      totalCustomers: uniqueCustomers.size
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
};

