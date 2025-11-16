module.exports = (sequelize, DataTypes) => {
  const StockEntry = sequelize.define('StockEntry', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    productId: {
      type: DataTypes.INTEGER
    },
    qty: {
      type: DataTypes.INTEGER
    },
    unitPrice: {
      type: DataTypes.DECIMAL(10, 2)
    },
    invoiceNo: {
      type: DataTypes.STRING,
      allowNull: true
    },
    totalAmount: {
      type: DataTypes.DECIMAL(10, 2)
    }
  }, {
    timestamps: true
  });

  StockEntry.associate = (models) => {
    StockEntry.belongsTo(models.Product, {
      foreignKey: 'productId',
      as: 'product',
      onDelete: 'CASCADE'
    });
  };

  return StockEntry;
};
