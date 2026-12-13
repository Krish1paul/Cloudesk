import mongoose from 'mongoose';

const connectDB = async () => {
  const mongoUri = process.env.MONGO_URI;

  if (!mongoUri) {
    throw new Error(
      'MONGO_URI is not defined. Copy server/.env.example to server/.env and add your MongoDB Atlas connection string.'
    );
  }

  const conn = await mongoose.connect(mongoUri);
  console.log(`MongoDB Atlas connected: ${conn.connection.host}`);
  return conn;
};

export default connectDB;
