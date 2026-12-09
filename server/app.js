require('dotenv').config({ quiet: true }); // nạp biến từ .env vào process.env (phải chạy trước mọi dòng khác)
const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');

const app = express();
const PORT = process.env.PORT || 5000;

// DEMO CORS: comment dòng này -> React (localhost:5173) bị trình duyệt chặn, Postman vẫn gọi được
app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173' }));

// Parse body JSON -> req.body. Thiếu dòng này thì req.body là undefined
app.use(express.json());

app.use('/api/classes', require('./routes/classRoutes'));
app.use('/api/students', require('./routes/studentRoutes'));

// 404 cũng trả JSON để client luôn đọc được { message }
app.use((req, res) => res.status(404).json({ message: `Not found: ${req.method} ${req.originalUrl}` }));

connectDB()
  .then(() => app.listen(PORT, () => console.log(`Server running at http://localhost:${PORT}`)))
  .catch((err) => {
    console.error('Cannot connect MongoDB:', err.message);
    process.exit(1);
  });
