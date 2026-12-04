import { Router } from 'express';
import bcrypt from 'bcryptjs';
import pool from '../db.js';
import { run } from '../helpers.js';

const router = Router();

router.get('/me', (req, res) => {
  res.json({ user: req.session.user || null });
});

router.post('/login', run(async (req, res, next) => {
  const username = String(req.body.username || '').trim();
  const password = String(req.body.password || '');

  const [rows] = await pool.execute(`
    SELECT a.staff_id, a.password_hash, u.name, u.role
    FROM staff_accounts a
    JOIN users u ON u.user_id = a.staff_id
    WHERE a.username = ? AND a.active = 1
  `, [username]);

  const account = rows[0];
  const valid = account && await bcrypt.compare(password, account.password_hash);

  if (!valid) {
    return res.status(401).json({ error: 'Wrong username or password.' });
  }

  req.session.regenerate(error => {
    if (error) return next(error);
    req.session.user = {
      id: account.staff_id,
      name: account.name,
      role: account.role
    };
    res.json({ user: req.session.user });
  });
}));

router.post('/logout', (req, res) => {
  req.session.destroy(() => {
    res.clearCookie('connect.sid');
    res.json({ ok: true });
  });
});

export default router;
