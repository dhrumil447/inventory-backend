module.exports = (sequelize, DataTypes) => {
  const Invoice = sequelize.define('Invoice', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    invoiceNo: {
      type: DataTypes.STRING,
      unique: true
    },
    userId: {
      type: DataTypes.INTEGER
    },
    customerName: {
      type: DataTypes.STRING
    },
    customerPhone: {
      type: DataTypes.STRING
    },
    subtotal: {
      type: DataTypes.DECIMAL(12, 2)
    },
    discount: {
      type: DataTypes.DECIMAL(12, 2),
      defaultValue: 0
    },
    gstTotal: {
      type: DataTypes.DECIMAL(12, 2)
    },
    grandTotal: {
      type: DataTypes.DECIMAL(12, 2)
    }
  }, {
    timestamps: true
  });

  Invoice.associate = (models) => {
    Invoice.belongsTo(models.User, {
      foreignKey: 'userId',
      as: 'user'
    });
    Invoice.hasMany(models.InvoiceItem, {
      foreignKey: 'invoiceId',
      as: 'items',
      onDelete: 'CASCADE'
    });
  };

  return Invoice;
};
