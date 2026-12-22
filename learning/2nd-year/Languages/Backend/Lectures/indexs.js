const express = require('express');
const app = express();
const port = 3000;

// Middleware
app.use((req, res, next) => {
    const start = Date.now();
    res.on('finish',()=>{
        const duration = Date.now() - start;
        console.log(`${req.method} ${req.originalUrl} - ${duration}ms`);
    })
    next();
});

// Sample route
app.get('/home', (req, res) => {
    res.send('Hello, World!');
});

// Start the server
app.listen(port, () => {
    console.log(`Server is running on http://localhost:${port}`);
});