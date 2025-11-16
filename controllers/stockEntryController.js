const { sequelize, DataTypes } = require('../db');
const StockEntry = require('../models/StockEntry')(sequelize, DataTypes);
const Product = require('../models/Product')(sequelize, DataTypes);

// Initialize associations
if (StockEntry.associate) {
  StockEntry.associate({ Product });
}

// GET all stock entries
exports.getAllStockEntries = async (req, res) => {
  try {
    const stockEntries = await StockEntry.findAll({
      include: [{
        model: Product,
        as: 'product'
      }]
    });
    res.json(stockEntries);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// GET single stock entry
exports.getStockEntryById = async (req, res) => {
  try {
    const { id } = req.params;
    const stockEntry = await StockEntry.findByPk(id, {
      include: [{
        model: Product,
        as: 'product'
      }]
    });
    
    if (!stockEntry) {
      return res.status(404).json({ message: 'Stock entry not found' });
    }
    
    res.json(stockEntry);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// POST create stock entry
exports.createStockEntry = async (req, res) => {
  try {
    const { productId, qty, unitPrice, invoiceNo, totalAmount } = req.body;
    
    // Create stock entry
    const stockEntry = await StockEntry.create({
      productId,
      qty,
      unitPrice,
      invoiceNo,
      totalAmount
    });
    
    // Update product stock quantity
    const product = await Product.findByPk(productId);
    if (product) {
      await product.update({
        stockQty: product.stockQty + qty
      });
    }
    
    res.status(201).json(stockEntry);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// PUT update stock entry
exports.updateStockEntry = async (req, res) => {
  try {
    const { id } = req.params;
    const { productId, qty, unitPrice, invoiceNo, totalAmount } = req.body;
    
    const stockEntry = await StockEntry.findByPk(id);
    
    if (!stockEntry) {
      return res.status(404).json({ message: 'Stock entry not found' });
    }
    
    // Calculate quantity difference
    const oldQty = stockEntry.qty;
    const qtyDifference = qty - oldQty;
    
    // Update stock entry
    await stockEntry.update({
      productId,
      qty,
      unitPrice,
      invoiceNo,
      totalAmount
    });
    
    // Update product stock quantity if quantity changed
    if (qtyDifference !== 0) {
      const product = await Product.findByPk(productId);
      if (product) {
        await product.update({
          stockQty: product.stockQty + qtyDifference
        });
      }
    }
    
    res.json(stockEntry);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// DELETE stock entry
exports.deleteStockEntry = async (req, res) => {
  try {
    const { id } = req.params;
    
    const stockEntry = await StockEntry.findByPk(id);
    
    if (!stockEntry) {
      return res.status(404).json({ message: 'Stock entry not found' });
    }
    
    // Update product stock quantity (reduce by entry quantity)
    const product = await Product.findByPk(stockEntry.productId);
    if (product) {
      await product.update({
        stockQty: product.stockQty - stockEntry.qty
      });
    }
    
    await stockEntry.destroy();
    
    res.json({ message: 'Stock entry deleted successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};
