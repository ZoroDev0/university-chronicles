require('dotenv').config();
const http = require('http');
const app = require('./app');
const connectDB = require('./config/database');
const { initSocket } = require('./config/socket');
const logger = require('./utils/logger');

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    // 1. Connect to MongoDB
    await connectDB();

    // 2. Create HTTP Server
    const server = http.createServer(app);

    // 3. Initialize Socket.io
    initSocket(server);

    // 4. Start Listening
    server.listen(PORT, () => {
      logger.info(`🚀 QuickBite Server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
      logger.info(`📚 Swagger Documentation available at http://localhost:${PORT}/api-docs`);
      logger.info(`🔍 Health check available at http://localhost:${PORT}/api/health`);
    });

    // Graceful Shutdown
    const handleShutdown = () => {
      logger.info('Shutting down server gracefully...');
      server.close(() => {
        logger.info('HTTP server closed.');
        process.exit(0);
      });
    };

    process.on('SIGTERM', handleShutdown);
    process.on('SIGINT', handleShutdown);
  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
};

startServer();
