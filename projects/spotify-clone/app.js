'use strict';

const cros = require('cors');
const cookieParser = require('cookie-parser');
const express = require('express');


const app = express();
app.use(cros());
app.use(cookieParser());
app.use(express.json());

// EJS Setting
app.set('view engine', 'ejs');

// Login Page
app.get('/login', (req, res) => {
    res.send('Login Page');
});

app.listen(3000, () => {
    console.log('Server is running on port 3000');
});