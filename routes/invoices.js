const express = require('express');
const router = express.Router();
const invoiceController = require('../controllers/invoiceController');
const authMiddleware = require('../middleware/auth');

// POST create invoice
router.post('/api/invoices', authMiddleware, invoiceController.createInvoice);

// GET invoice summary (must be before /:id route)
router.get('/api/invoices/summary', authMiddleware, invoiceController.getInvoiceSummary);
router.get('/summary', authMiddleware, invoiceController.getInvoiceSummary);

// GET all invoices
router.get('/api/invoices', authMiddleware, invoiceController.getAllInvoices);

// GET single invoice
router.get('/api/invoices/:id', authMiddleware, invoiceController.getInvoiceById);

// DELETE invoice
router.delete('/api/invoices/:id', authMiddleware, invoiceController.deleteInvoice);

module.exports = router;
