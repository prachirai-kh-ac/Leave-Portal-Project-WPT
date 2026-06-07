const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const connectDB = require('../db');
const config = require('../config');

const router = express.Router();

router.post('/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) return res.status(400).json({ message: 'All fields are required' });

    const db = await connectDB();
    
    const [existing] = await db.query('SELECT id FROM users WHERE email = ?', [email]);
    if (existing.length > 0) return res.status(400).json({ message: 'Email already exists' });

    const hashedPassword = await bcrypt.hash(password, 10);
    await db.query('INSERT INTO users (name, email, password) VALUES (?, ?, ?)', [name, email, hashedPassword]);
    
    // Auto-create initial leave balances for the new employee
    const [newUser] = await db.query('SELECT id FROM users WHERE email = ?', [email]);
    const userId = newUser[0].id;
    
    const [leaveTypes] = await db.query('SELECT id FROM leave_types');
    for (const type of leaveTypes) {
      await db.query('INSERT INTO leave_balances (user_id, leave_type_id, balance) VALUES (?, ?, ?)', [userId, type.id, 10]); // Default 10 leaves of each type
    }

    res.status(201).json({ message: 'User registered successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { email, password, expectedRole } = req.body;
    if (!email || !password) return res.status(400).json({ message: 'Email and password required' });

    const db = await connectDB();
    const [users] = await db.query('SELECT * FROM users WHERE email = ?', [email]);
    
    if (users.length === 0) return res.status(404).json({ message: 'User not found' });
    
    const user = users[0];
    const isValidPassword = await bcrypt.compare(password, user.password);
    
    if (!isValidPassword) return res.status(401).json({ message: 'Invalid password' });

    if (expectedRole && user.role !== expectedRole) {
      return res.status(403).json({ message: `Access denied. You are not an ${expectedRole}.` });
    }

    const token = jwt.sign({ id: user.id, role: user.role }, config.jwtSecret, { expiresIn: '24h' });
    
    res.status(200).json({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      token: token
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
