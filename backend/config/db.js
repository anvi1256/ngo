const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI, {
      serverSelectionTimeoutMS: 5000,
    });
    console.log(`✅ MongoDB Connected: ${conn.connection.host}`);

    // Ensure indexes on all collections after connection
    mongoose.connection.once('open', async () => {
      try {
        const NGO = require('../models/NGO');
        await NGO.ensureIndexes();
        console.log('📊 MongoDB indexes ensured');
      } catch (e) {
        console.warn('Index creation warning:', e.message);
      }
    });
  } catch (error) {
    console.error('❌ MongoDB connection error:', error.message);
    process.exit(1);
  }
};

module.exports = connectDB;
