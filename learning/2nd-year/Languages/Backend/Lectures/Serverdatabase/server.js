require('dotenv').config();

const express = require('express');
const mongoose = require('mongoose');

const app = express();
const port = process.env.PORT || 3000;
const mongoUri = process.env.MONGODB_URI;

app.use(express.json());

app.get('/', (req, res) => {
    res.json({ message: 'Server is running' });
});

app.get('/health', (req, res) => {
    const isDatabaseConnected = mongoose.connection.readyState === 1;

    res.status(isDatabaseConnected ? 200 : 503).json({
        server: 'ok',
        database: isDatabaseConnected ? 'connected' : 'disconnected'
    });
});

async function startServer() {
    if (!mongoUri) {
        throw new Error('MONGODB_URI is missing. Add it to the .env file.');
    }

    await mongoose.connect(mongoUri, {
        serverApi: {
            version: '1',
            strict: true,
            deprecationErrors: true
        }
    });

    app.listen(port, () => {
        console.log(`Server running at http://localhost:${port}`);
        console.log('MongoDB connected with Mongoose');
    });
}

startServer().catch((error) => {
    console.error('Unable to start server:', error.message);
    process.exit(1);
});
