import { Router } from 'express';
import pool from '../db.js';
import { run, fail, isDate } from '../helpers.js';

const router = Router();

router.get('/maintenance', run(async (req, res) => {
  const [rows] = await pool.query(`
    SELECT m.*, v.registration, c.name AS category
    FROM maintenance_records m
    JOIN vehicles v ON v.vehicle_id = m.vehicle_id
    JOIN categories c ON c.category_id = v.category_id
    ORDER BY m.service_date DESC, m.record_id DESC LIMIT 150
  `);
  res.json(rows);
}));

router.post('/maintenance', run(async (req, res) => {
  const d = req.body;
  const mileage = Number(d.mileage);
  const details = String(d.details || '').trim();

  if (!isDate(d.service_date) || !isDate(d.next_service_date) ||
      d.next_service_date <= d.service_date ||
      !Number.isInteger(mileage) || mileage < 0 ||
      !details || details.length > 100) {
    throw fail('Check the service information.');
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [[vehicle]] = await connection.execute(
      'SELECT * FROM vehicles WHERE vehicle_id = ? FOR UPDATE', [d.vehicle_id]
    );
    if (!vehicle) throw fail('Vehicle not found.', 404);
    if (mileage < vehicle.last_service_mileage) {
      throw fail('Mileage cannot be less than the last service.');
    }

    await connection.execute(`
      INSERT INTO maintenance_records (vehicle_id, service_date, mileage, details)
      VALUES (?, ?, ?, ?)
    `, [d.vehicle_id, d.service_date, mileage, details]);

    const status = d.mark_available ? 'available' : vehicle.status;
    await connection.execute(`
      UPDATE vehicles
      SET last_service_date = ?, last_service_mileage = ?,
          mileage = GREATEST(mileage, ?), next_service_date = ?, status = ?
      WHERE vehicle_id = ?
    `, [d.service_date, mileage, mileage, d.next_service_date, status, d.vehicle_id]);

    await connection.commit();
    res.status(201).json({ ok: true });
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}));

export default router;
