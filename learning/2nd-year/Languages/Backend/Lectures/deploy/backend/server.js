const express = require("express");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

app.use((req, res, next) => {
    res.header("Access-Control-Allow-Origin", process.env.FRONTEND_URL || "*");
    res.header("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
    res.header("Access-Control-Allow-Headers", "Content-Type");

    if (req.method === "OPTIONS") {
        return res.sendStatus(204);
    }

    next();
});

app.get("/api/welcome", (req, res) => {
    res.json({ message: "Welcome to our website" });
});

app.get("/api/about", (req, res) => {
    res.json({
        title: "About Us",
        message: "We build simple and useful web experiences.",
    });
});

app.post("/api/contact", (req, res) => {
    const { name, email, message } = req.body;

    if (!name || !email || !message) {
        return res.status(400).json({
            error: "name, email, and message are required",
        });
    }

    res.status(201).json({
        message: `Thank you, ${name}. Your message was received.`,
    });
});

app.get("/health", (req, res) => {
    res.json({ status: "ok" });
});

app.listen(PORT, () => {
    console.log(`Backend running on port ${PORT}`);
});