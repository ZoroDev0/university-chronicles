require('dotenv').config();

const express = require('express');
const connectDatabase = require('./db');
const { Teacher, Student, User } = require('./models');

const app = express();
const port = process.env.PORT || 3000;

app.use(express.json());

app.get('/', (request, response) => {
    response.json({ message: 'API is running' });
});

app.post('/auth/register', async (request, response, next) => {
    try {
        const { username, password } = request.body;
        const user = await User.create({ username, password });

        response.status(201).json({
            message: 'User registered successfully',
            user: { id: user._id, username: user.username }
        });
    } catch (error) {
        next(error);
    }
});

app.post('/auth/login', async (request, response, next) => {
    try {
        const { username, password } = request.body;
        const user = await User.findOne({ username }).select('+password');

        if (!user || !(await user.comparePassword(password))) {
            return response.status(401).json({ error: 'Invalid username or password' });
        }

        response.json({
            message: 'Login successful',
            user: { id: user._id, username: user.username }
        });
    } catch (error) {
        next(error);
    }
});

function createCrudRoutes(path, Model) {
    app.get(path, async (request, response, next) => {
        try {
            response.json(await Model.find().sort({ createdAt: -1 }));
        } catch (error) {
            next(error);
        }
    });

    app.get(`${path}/:id`, async (request, response, next) => {
        try {
            const record = await Model.findById(request.params.id);
            if (!record) {
                return response.status(404).json({ error: 'Record not found' });
            }
            response.json(record);
        } catch (error) {
            next(error);
        }
    });

    app.post(path, async (request, response, next) => {
        try {
            const record = await Model.create(request.body);
            response.status(201).json(record);
        } catch (error) {
            next(error);
        }
    });

    app.put(`${path}/:id`, async (request, response, next) => {
        try {
            const record = await Model.findByIdAndUpdate(request.params.id, request.body, {
                new: true,
                runValidators: true
            });
            if (!record) {
                return response.status(404).json({ error: 'Record not found' });
            }
            response.json(record);
        } catch (error) {
            next(error);
        }
    });

    app.delete(`${path}/:id`, async (request, response, next) => {
        try {
            const record = await Model.findByIdAndDelete(request.params.id);
            if (!record) {
                return response.status(404).json({ error: 'Record not found' });
            }
            response.json({ message: 'Record deleted successfully' });
        } catch (error) {
            next(error);
        }
    });
}

createCrudRoutes('/teachers', Teacher);
createCrudRoutes('/students', Student);

app.use((error, request, response, next) => {
    if (error.name === 'ValidationError' || error.code === 11000) {
        return response.status(400).json({ error: error.message });
    }
    if (error.name === 'CastError') {
        return response.status(400).json({ error: 'Invalid record ID' });
    }
    next(error);
});

async function startServer() {
    await connectDatabase();
    app.listen(port, () => {
        console.log(`Server running at http://localhost:${port}`);
    });
}

startServer().catch((error) => {
    console.error('Unable to start server:', error.message);
    process.exit(1);
});
