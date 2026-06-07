const express = require('express');
const connectDB = require('../db');
const { verifyToken, verifyAdmin } = require('../middleware/authMiddleware');

const router = express.Router();

// Get employee balances
router.get('/my-balances', verifyToken, async (req, res) => {
  try {
    const db = await connectDB();
    const [balances] = await db.query(`
      SELECT lb.balance, lt.name as type_name, lt.id as type_id
      FROM leave_balances lb
      JOIN leave_types lt ON lb.leave_type_id = lt.id
      WHERE lb.user_id = ?
    `, [req.userId]);
    res.json(balances);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Admin stats
router.get('/admin-stats', verifyAdmin, async (req, res) => {
  try {
    const db = await connectDB();
    const [pendingRequests] = await db.query("SELECT COUNT(*) as count FROM leave_requests WHERE status = 'pending'");
    const [totalEmployees] = await db.query("SELECT COUNT(*) as count FROM users WHERE role = 'employee'");
    const [todayLeaves] = await db.query("SELECT COUNT(*) as count FROM leave_requests WHERE status = 'approved' AND start_date <= CURDATE() AND end_date >= CURDATE()");

    res.json({
      pendingRequests: pendingRequests[0].count,
      totalEmployees: totalEmployees[0].count,
      todayLeaves: todayLeaves[0].count
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
