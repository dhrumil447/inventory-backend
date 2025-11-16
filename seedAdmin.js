const bcrypt = require('bcrypt');
const { sequelize, DataTypes } = require('./db');
const User = require('./models/User')(sequelize, DataTypes);

async function seedAdmin() {
  try {
    const hashedPassword = await bcrypt.hash('password123', 10);
    
    await User.create({
      name: 'Admin',
      email: 'admin@demo.com',
      password: hashedPassword,
      role: 'admin'
    });
    
    console.log('Admin seeded');
    process.exit(0);
  } catch (error) {
    console.error(error);
    process.exit(1);
  }
}

seedAdmin();
