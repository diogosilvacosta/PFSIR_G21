// Ligação ao MongoDB (Atlas ou local)
const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI);
    console.log(`MongoDB ligado: ${conn.connection.host}`);
  } catch (err) {
    console.error(`Erro de ligação ao MongoDB: ${err.message}`);
    process.exit(1);
  }
};

module.exports = connectDB;
