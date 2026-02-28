const express = require('express');
const cors = require('cors');
const path = require('path');
const app = express();

app.use(cors());

require('dotenv').config();
const PORT = process.env.PORT || 4005;

// middleware
app.use(express.json());

// Serve frontend static files
app.use(express.static(path.join(__dirname, 'frontend')));

const blogs = require('./routes/blog');
app.use('/api/v1', blogs);

app.listen(PORT, () => {
  console.log(`Example app listening at http://localhost:${PORT}`);
});

const dbConnect = require('./config/database');
dbConnect();

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'frontend', 'index.html'));
});
