const express = require('express');
const connectDB = require('../db');
const { verifyToken, verifyAdmin } = require('../middleware/authMiddleware');

const router = express.Router();

// Get all leave types (both admin and employee need this)
router.get('/', verifyToken, async (req, res) => {
  try {
    const db = await connectDB();
    const [rows] = await db.query('SELECT * FROM leave_types');
    res.json(rows);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Create new leave type
router.post('/', verifyAdmin, async (req, res) => {
  try {
    const { name, description } = req.body;
    if (!name) return res.status(400).json({ message: 'Name is required' });

    const db = await connectDB();
    await db.query('INSERT INTO leave_types (name, description) VALUES (?, ?)', [name, description]);
    
    // Grant 10 balance of new type to existing users
    const [users] = await db.query('SELECT id FROM users WHERE role = "employee"');
    const [newType] = await db.query('SELECT id FROM leave_types WHERE name = ?', [name]);
    
    for (const user of users) {
      await db.query('INSERT INTO leave_balances (user_id, leave_type_id, balance) VALUES (?, ?, 10)', [user.id, newType[0].id]);
    }

    res.status(201).json({ message: 'Leave type created' });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
        return res.status(400).json({ message: 'Leave type already exists' });
    }
    res.status(500).json({ message: 'Server error' });
  }
});

// Update leave type
router.put('/:id', verifyAdmin, async (req, res) => {
  try {
    const { name, description } = req.body;
    const db = await connectDB();
    await db.query('UPDATE leave_types SET name = ?, description = ? WHERE id = ?', [name, description, req.params.id]);
    res.json({ message: 'Leave type updated' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Delete leave type
router.delete('/:id', verifyAdmin, async (req, res) => {
  try {
    const db = await connectDB();
    await db.query('DELETE FROM leave_types WHERE id = ?', [req.params.id]);
    res.json({ message: 'Leave type deleted' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
