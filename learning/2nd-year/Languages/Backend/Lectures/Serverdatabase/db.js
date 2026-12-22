const mongoose = require('mongoose');

async function connectDatabase() {
    const mongoUri = process.env.MONGODB_URI;

    if (!mongoUri) {
        throw new Error('MONGODB_URI is missing. Add it to the .env file.');
    }

    await mongoose.connect(mongoUri, {
        dbName: 'ITM',
        serverApi: {
            version: '1',
            strict: true,
            deprecationErrors: true
        }
    });

    console.log('Connected to the ITM database');
}

module.exports = connectDatabase;
