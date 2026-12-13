import 'dotenv/config';
import mongoose from 'mongoose';
import app from './app.js';
import connectDB from './config/db.js';

const PORT = process.env.PORT || 5001;
let httpServer;

const shutdown = async (signal, exitCode = 0) => {
  console.log(`Received ${signal}. Shutting down gracefully...`);
  try {
    if (httpServer) {
      await new Promise((resolve) => httpServer.close(resolve));
    }
    if (mongoose.connection.readyState === 1) {
      await mongoose.disconnect();
    }
  } finally {
    process.exit(exitCode);
  }
};

process.on('unhandledRejection', (reason) => {
  console.error('Unhandled Promise Rejection:', reason instanceof Error ? reason.message : reason);
  shutdown('unhandledRejection', 1);
});

process.on('SIGINT', () => shutdown('SIGINT', 0));
process.on('SIGTERM', () => shutdown('SIGTERM', 0));

const startServer = async () => {
  try {
    if (!process.env.JWT_SECRET) {
      throw new Error(
        'JWT_SECRET is not defined. Copy server/.env.example to server/.env and set a strong JWT_SECRET.'
      );
    }

    await connectDB();
    httpServer = app.listen(PORT, () => {
      console.log(`CloudDesk server running on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error(`Failed to start server: ${error.message}`);
    process.exit(1);
  }
};

startServer();
