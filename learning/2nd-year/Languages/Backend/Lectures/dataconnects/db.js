require('dotenv').config();

const mongoose = require('mongoose');

async function connectDatabase() {
    const mongoUri = process.env.MONGODB_URI;

    if (!mongoUri) {
        throw new Error('MONGODB_URI is missing. Add it to the .env file.');
    }

    if (mongoose.connection.readyState === 1) {
        return mongoose.connection;
    }

    await mongoose.connect(mongoUri, {
        serverApi: {
            version: '1',
            strict: true,
            deprecationErrors: true
        }
    });

    console.log('MongoDB connected with Mongoose');
    return mongoose.connection;
}

module.exports = connectDatabase;
