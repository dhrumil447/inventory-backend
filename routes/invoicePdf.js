const express = require('express');
const router = express.Router();
const PDFDocument = require('pdfkit');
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

// GET invoice PDF
router.get('/api/invoices/:id/pdf', async (req, res) => {
  try {
    const { id } = req.params;

    // Fetch invoice with related data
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
              attributes: ['id', 'name', 'sku']
            }
          ]
        }
      ]
    });

    if (!invoice) {
      return res.status(404).json({ message: 'Invoice not found' });
    }

    // Create PDF document
    const doc = new PDFDocument({ margin: 50 });

    // Set response headers
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=invoice-${invoice.invoiceNo}.pdf`);

    // Pipe PDF to response
    doc.pipe(res);

    // Invoice Header
    doc.fontSize(20).text('INVOICE', { align: 'center' });
    doc.moveDown();

    // Invoice Details
    doc.fontSize(12);
    doc.text(`Invoice No: ${invoice.invoiceNo}`, { align: 'left' });
    doc.text(`Date: ${new Date(invoice.createdAt).toLocaleDateString()}`, { align: 'left' });
    doc.moveDown();

    // Customer Details
    doc.fontSize(14).text('Bill To:', { underline: true });
    doc.fontSize(12);
    doc.text(`Customer Name: ${invoice.customerName || 'N/A'}`);
    doc.text(`Phone: ${invoice.customerPhone || 'N/A'}`);
    doc.moveDown();

    // User/Cashier Details
    if (invoice.user) {
      doc.fontSize(10).text(`Cashier: ${invoice.user.name} (${invoice.user.email})`, { align: 'left' });
      doc.moveDown();
    }

    // Item Table Header
    const tableTop = doc.y;
    const itemHeight = 25;
    
    doc.fontSize(10).font('Helvetica-Bold');
    doc.text('Product', 50, tableTop);
    doc.text('Qty', 250, tableTop, { width: 50, align: 'right' });
    doc.text('Unit Price', 310, tableTop, { width: 70, align: 'right' });
    doc.text('GST %', 390, tableTop, { width: 50, align: 'right' });
    doc.text('Total', 450, tableTop, { width: 90, align: 'right' });

    // Draw line under header
    doc.moveTo(50, tableTop + 15).lineTo(540, tableTop + 15).stroke();

    // Item Table Rows
    doc.font('Helvetica');
    let yPosition = tableTop + 25;

    invoice.items.forEach((item) => {
      const productName = item.Product ? item.Product.name : 'Unknown Product';
      
      doc.fontSize(10);
      doc.text(productName, 50, yPosition, { width: 190 });
      doc.text(item.qty.toString(), 250, yPosition, { width: 50, align: 'right' });
      doc.text(parseFloat(item.unitPrice).toFixed(2), 310, yPosition, { width: 70, align: 'right' });
      doc.text(parseFloat(item.gstPercent).toFixed(2), 390, yPosition, { width: 50, align: 'right' });
      doc.text(parseFloat(item.itemTotal).toFixed(2), 450, yPosition, { width: 90, align: 'right' });
      
      yPosition += itemHeight;
    });

    // Draw line before totals
    doc.moveTo(50, yPosition).lineTo(540, yPosition).stroke();
    yPosition += 10;

    // Totals Section
    doc.fontSize(11).font('Helvetica-Bold');
    
    doc.text('Subtotal:', 380, yPosition);
    doc.text(parseFloat(invoice.subtotal).toFixed(2), 450, yPosition, { width: 90, align: 'right' });
    yPosition += 20;

    doc.text('Discount:', 380, yPosition);
    doc.text(parseFloat(invoice.discount).toFixed(2), 450, yPosition, { width: 90, align: 'right' });
    yPosition += 20;

    doc.text('GST Total:', 380, yPosition);
    doc.text(parseFloat(invoice.gstTotal).toFixed(2), 450, yPosition, { width: 90, align: 'right' });
    yPosition += 20;

    // Draw line before grand total
    doc.moveTo(380, yPosition).lineTo(540, yPosition).stroke();
    yPosition += 10;

    doc.fontSize(13).font('Helvetica-Bold');
    doc.text('Grand Total:', 380, yPosition);
    doc.text(parseFloat(invoice.grandTotal).toFixed(2), 450, yPosition, { width: 90, align: 'right' });

    // Footer
    doc.fontSize(9).font('Helvetica').text(
      'Thank you for your business!',
      50,
      doc.page.height - 50,
      { align: 'center' }
    );

    // Finalize PDF
    doc.end();
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
