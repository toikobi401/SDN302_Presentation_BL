require('dotenv').config({ quiet: true }); // load .env into process.env (must run before anything else)
const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');

const app = express();
const PORT = process.env.PORT || 5000;

// CORS DEMO: comment out this line -> the browser blocks React (localhost:3000), Postman still works
// app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:3000' }));

// Parse JSON body -> req.body. Without this line req.body is undefined
app.use(express.json());

app.use('/api/classes', require('./routes/classRoutes'));
app.use('/api/students', require('./routes/studentRoutes'));

// 404 also returns JSON so the client can always read { message }
app.use((req, res) => res.status(404).json({ message: `Not found: ${req.method} ${req.originalUrl}` }));

connectDB()
  .then(() => app.listen(PORT, () => console.log(`Server running at http://localhost:${PORT}`)))
  .catch((err) => {
    console.error('Cannot connect MongoDB:', err.message);
    process.exit(1);
  });
