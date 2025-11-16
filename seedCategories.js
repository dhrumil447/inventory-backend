const { sequelize, DataTypes } = require('./db');
const Category = require('./models/Category')(sequelize, DataTypes);

async function seedCategories() {
  try {
    const categories = [
      { name: 'Electronics' },
      { name: 'Furniture' },
      { name: 'Stationery' },
      { name: 'Clothing' },
      { name: 'Food & Beverages' }
    ];

    for (const category of categories) {
      await Category.findOrCreate({
        where: { name: category.name },
        defaults: category
      });
    }

    console.log('Categories seeded successfully');
    process.exit(0);
  } catch (error) {
    console.error(error);
    process.exit(1);
  }
}

seedCategories();
