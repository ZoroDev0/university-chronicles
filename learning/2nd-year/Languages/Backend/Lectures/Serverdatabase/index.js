require('dotenv').config();

const express = require('express');
const mongoose = require('mongoose');
const connectDatabase = require('./db');
const { Teacher, Student } = require('./models');

const app = express();
const port = process.env.PORT || 3000;

app.use(express.json());

app.get('/', (req, res) => {
    res.json({ message: 'ITM server is running' });
});

app.get('/health', (req, res) => {
    const isDatabaseConnected = mongoose.connection.readyState === 1;

    res.status(isDatabaseConnected ? 200 : 503).json({
        server: 'ok',
        database: isDatabaseConnected ? 'connected' : 'disconnected',
        databaseName: 'ITM'
    });
});

app.get('/api/teachers', async (req, res) => {
    try {
        res.json(await Teacher.find().sort({ name: 1 }));
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.post('/api/teachers', async (req, res) => {
    try {
        const teacher = await Teacher.create(req.body);
        res.status(201).json(teacher);
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

app.get('/api/students', async (req, res) => {
    try {
        res.json(await Student.find().sort({ name: 1 }));
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.post('/api/students', async (req, res) => {
    try {
        const student = await Student.create(req.body);
        res.status(201).json(student);
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

async function startServer() {
    await connectDatabase();

    app.listen(port, () => {
        console.log(`ITM server running at http://localhost:${port}`);
    });
}

startServer().catch((error) => {
    console.error('Unable to start server:', error.message);
    process.exit(1);
});
