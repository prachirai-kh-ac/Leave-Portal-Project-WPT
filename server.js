const express = require('express');
const cors = require('cors');
const initDb = require('./initDb');

const app = express();
const port = 5000;

app.use(cors());
app.use(express.json());

// Initialize DB on start
initDb().catch(err => {
  console.error("Failed to initialize database", err);
});

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/leave-types', require('./routes/leaveTypes'));
app.use('/api/leaves', require('./routes/leaves'));
app.use('/api/dashboard', require('./routes/dashboard'));

app.listen(port, () => {
  console.log(`Backend server running on http://localhost:${port}`);
});
