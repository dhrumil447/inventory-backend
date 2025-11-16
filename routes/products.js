const express = require('express');
const router = express.Router();
const productController = require('../controllers/productController');
const authMiddleware = require('../middleware/auth');

// GET all products (public)
router.get('/api/products', productController.getAllProducts);

// GET single product (public)
router.get('/api/products/:id', productController.getProductById);

// POST create product (protected)
router.post('/api/products', authMiddleware, productController.createProduct);

// PUT update product (protected)
router.put('/api/products/:id', authMiddleware, productController.updateProduct);

// DELETE product (protected)
router.delete('/api/products/:id', authMiddleware, productController.deleteProduct);

module.exports = router;
