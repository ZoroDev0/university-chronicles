const express = require("express");

const app = express();

const PORT = 9090;

app.get("/", (req, res) => {
    res.send("Hello! Server is running.");
});

app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});