module.exports = (sequelize, DataTypes) => {
  const InvoiceItem = sequelize.define('InvoiceItem', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    invoiceId: {
      type: DataTypes.INTEGER
    },
    productId: {
      type: DataTypes.INTEGER
    },
    qty: {
      type: DataTypes.INTEGER
    },
    unitPrice: {
      type: DataTypes.DECIMAL(12, 2)
    },
    gstPercent: {
      type: DataTypes.DECIMAL(5, 2)
    },
    itemTotal: {
      type: DataTypes.DECIMAL(12, 2)
    }
  }, {
    timestamps: true
  });

  InvoiceItem.associate = (models) => {
    InvoiceItem.belongsTo(models.Invoice, { foreignKey: 'invoiceId' });
    InvoiceItem.belongsTo(models.Product, { foreignKey: 'productId' });
  };

  return InvoiceItem;
};
