const { sequelize, DataTypes } = require('./db');
const User = require('./models/User')(sequelize, DataTypes);
const Category = require('./models/Category')(sequelize, DataTypes);
const Product = require('./models/Product')(sequelize, DataTypes);
const StockEntry = require('./models/StockEntry')(sequelize, DataTypes);
const Invoice = require('./models/Invoice')(sequelize, DataTypes);
const InvoiceItem = require('./models/InvoiceItem')(sequelize, DataTypes);

// Initialize associations
if (Product.associate) {
  Product.associate({ Category });
}
if (StockEntry.associate) {
  StockEntry.associate({ Product });
}
if (Invoice.associate) {
  Invoice.associate({ User, InvoiceItem });
}
if (InvoiceItem.associate) {
  InvoiceItem.associate({ Invoice, Product });
}

sequelize.sync({ alter: true })
  .then(() => {
    console.log('DB synced');
    process.exit(0);
  })
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
