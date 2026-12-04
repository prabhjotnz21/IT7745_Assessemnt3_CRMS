import { Router } from 'express';
import pool from '../db.js';
import { run } from '../helpers.js';

const router = Router();

router.get('/categories', run(async (req, res) => {
  const [rows] = await pool.query('SELECT * FROM categories ORDER BY category_id');
  res.json(rows);
}));

router.get('/overview', run(async (req, res) => {
  const [[fleet]] = await pool.query(`
    SELECT COUNT(*) AS total,
      COALESCE(SUM(status = 'available'), 0) AS available,
      COALESCE(SUM(status = 'maintenance'), 0) AS maintenance,
      COALESCE(SUM(status = 'unavailable'), 0) AS unavailable
    FROM vehicles
  `);

  const [[reservations]] = await pool.query(`
    SELECT COUNT(*) AS total,
      COALESCE(SUM(status = 'pending'), 0) AS pending,
      COALESCE(SUM(status = 'confirmed'), 0) AS confirmed,
      COALESCE(SUM(status = 'cancelled'), 0) AS cancelled
    FROM bookings
  `);

  res.json({ fleet, reservations });
}));

router.get('/activity', run(async (req, res) => {
  const [rows] = await pool.query(`
    SELECT 'assignment' AS type, a.log_id AS id, a.booking_id,
      a.created_at AS occurred_at, v.registration AS vehicle_registration,
      a.override_reason AS detail
    FROM assignment_logs a
    JOIN vehicles v ON v.vehicle_id = a.selected_vehicle_id
    UNION ALL
    SELECT 'cancellation', c.log_id, c.booking_id, c.created_at, NULL, c.reason
    FROM cancellation_logs c
    UNION ALL
    SELECT 'recommendation', r.run_id, r.booking_id, r.created_at, NULL, NULL
    FROM recommendation_runs r
    ORDER BY occurred_at DESC, id DESC LIMIT 60
  `);
  res.json(rows);
}));

export default router;
