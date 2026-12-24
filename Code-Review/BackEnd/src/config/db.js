const mongoose = require('mongoose');

async function connectDB() {
  const uri =
    process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/frigga_code_review';

  mongoose.set('strictQuery', true);
  await mongoose.connect(uri);
  console.log(`MongoDB connected: ${mongoose.connection.host}/${mongoose.connection.name}`);
}

module.exports = connectDB;
