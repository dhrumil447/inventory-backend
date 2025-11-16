const express = require('express');
const router = express.Router();
const stockEntryController = require('../controllers/stockEntryController');
const authMiddleware = require('../middleware/auth');

// GET all stock entries
router.get('/api/stock-entries', authMiddleware, stockEntryController.getAllStockEntries);

// GET single stock entry
router.get('/api/stock-entries/:id', authMiddleware, stockEntryController.getStockEntryById);

// POST create stock entry
router.post('/api/stock-entries', authMiddleware, stockEntryController.createStockEntry);

// PUT update stock entry
router.put('/api/stock-entries/:id', authMiddleware, stockEntryController.updateStockEntry);

// DELETE stock entry
router.delete('/api/stock-entries/:id', authMiddleware, stockEntryController.deleteStockEntry);

module.exports = router;
