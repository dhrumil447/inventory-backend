const { sequelize, DataTypes } = require('../db');
const Product = require('../models/Product')(sequelize, DataTypes);
const Category = require('../models/Category')(sequelize, DataTypes);
const StockEntry = require('../models/StockEntry')(sequelize, DataTypes);

// Initialize associations
if (Product.associate) {
  Product.associate({ Category });
}

// GET all products
exports.getAllProducts = async (req, res) => {
  try {
    const products = await Product.findAll({
      include: [{
        model: Category,
        as: 'category'
      }]
    });
    res.json(products);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// GET single product
exports.getProductById = async (req, res) => {
  try {
    const { id } = req.params;
    const product = await Product.findByPk(id, {
      include: [{
        model: Category,
        as: 'category'
      }]
    });
    
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }
    
    res.json(product);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// POST create product
exports.createProduct = async (req, res) => {
  try {
    const { sku, name, categoryId, costPrice, sellingPrice, gstPercent, stockQty } = req.body;
    
    const product = await Product.create({
      sku,
      name,
      categoryId,
      costPrice,
      sellingPrice,
      gstPercent,
      stockQty
    });
    
    res.status(201).json(product);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// PUT update product
exports.updateProduct = async (req, res) => {
  try {
    const { id } = req.params;
    const { sku, name, categoryId, costPrice, sellingPrice, gstPercent, stockQty } = req.body;
    
    const product = await Product.findByPk(id);
    
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }
    
    await product.update({
      sku,
      name,
      categoryId,
      costPrice,
      sellingPrice,
      gstPercent,
      stockQty
    });
    
    res.json(product);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// DELETE product
exports.deleteProduct = async (req, res) => {
  const { id } = req.params;
  const t = await sequelize.transaction();
  
  try {
    const product = await Product.findByPk(id, { transaction: t });
    
    if (!product) {
      await t.rollback();
      return res.status(404).json({ message: 'Product not found' });
    }
    
    // Delete child rows first (stock entries)
    await StockEntry.destroy({ where: { productId: id }, transaction: t });
    
    // Now delete the product
    await Product.destroy({ where: { id }, transaction: t });
    
    await t.commit();
    res.json({ success: true, message: 'Product and related data deleted successfully' });
  } catch (error) {
    await t.rollback();
    console.error(error);
    res.status(500).json({ error: error.message });
  }
};
