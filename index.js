import 'dotenv/config';
import express from 'express';
import session from 'express-session';
import pool from './db.js';
import { run } from './helpers.js';
import authRoutes from './routes/auth.js';
import bookingRoutes from './routes/bookings.js';
import vehicleRoutes from './routes/vehicles.js';
import maintenanceRoutes from './routes/maintenance.js';
import recommendationRoutes from './routes/recommendations.js';
import reportsRoutes from './routes/reports.js';

const app = express();
app.use(express.json());

if (!process.env.SESSION_SECRET || process.env.SESSION_SECRET.length < 20) {
  throw new Error('Set a long SESSION_SECRET in server/.env');
}

app.use(session({
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: 'lax',
    secure: false,
    maxAge: 8 * 60 * 60 * 1000
  }
}));

app.get('/api/health', run(async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ ok: true, database: 'connected' });
  } catch {
    res.status(503).json({ ok: false, database: 'disconnected' });
  }
}));

app.use('/api', authRoutes);

app.use('/api', (req, res, next) => {
  if (!req.session.user) {
    return res.status(401).json({ error: 'Please log in.' });
  }
  next();
});

app.use('/api', bookingRoutes);
app.use('/api', vehicleRoutes);
app.use('/api', maintenanceRoutes);
app.use('/api', recommendationRoutes);
app.use('/api', reportsRoutes);

app.use((error, req, res, next) => {
  console.error(error);
  res.status(error.status || 500).json({
    error: error.status ? error.message : 'Server error. Check the terminal.'
  });
});

const port = Number(process.env.PORT || 5000);
app.listen(port, () => console.log(`CRMS server running on port ${port}`));
