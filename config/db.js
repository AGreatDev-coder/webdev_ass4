const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/secure_connect_db');
    console.log(`[db] MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`[db] MongoDB Connection Error: ${error.message}`);
    process.exit(1);
  }
};

module.exports = connectDB;
