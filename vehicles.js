import { Router } from 'express';
import pool from '../db.js';
import { run, fail, isDate, validTier, validStatus } from '../helpers.js';

const router = Router();

router.get('/vehicles', run(async (req, res) => {
  const [rows] = await pool.query(`
    SELECT v.*, c.name AS category,
      EXISTS (
        SELECT 1 FROM bookings b
        WHERE b.vehicle_id = v.vehicle_id AND b.status = 'confirmed'
          AND b.start_date <= CURDATE() AND b.end_date > CURDATE()
      ) AS on_hire
    FROM vehicles v
    JOIN categories c ON c.category_id = v.category_id
    ORDER BY v.registration
  `);
  res.json(rows);
}));

router.post('/vehicles', run(async (req, res) => {
  const d = req.body;
  const registration = String(d.registration || '').trim().toUpperCase();
  const mileage = Number(d.mileage);
  const lastMileage = Number(d.last_service_mileage);

  if (!/^[A-Z0-9 -]{3,20}$/.test(registration) ||
      !validStatus(d.status) || !validTier(d.service_tier) ||
      !Number.isInteger(mileage) || mileage < 0 ||
      !Number.isInteger(lastMileage) || lastMileage < 0 || lastMileage > mileage ||
      !isDate(d.last_service_date) || !isDate(d.next_service_date) ||
      d.next_service_date <= d.last_service_date) {
    throw fail('Check the vehicle information.');
  }

  const [[category]] = await pool.execute(
    'SELECT category_id FROM categories WHERE category_id = ?', [d.category_id]
  );
  if (!category) throw fail('Choose a valid vehicle category.');

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [[last]] = await connection.query(`
      SELECT vehicle_id FROM vehicles ORDER BY vehicle_id DESC LIMIT 1 FOR UPDATE
    `);
    const id = last ? Number(last.vehicle_id) + 1 : 1;

    await connection.execute(`
      INSERT INTO vehicles
      (vehicle_id, registration, category_id, mileage, status,
       last_service_date, last_service_mileage, next_service_date, service_tier)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [id, registration, d.category_id, mileage, d.status,
      d.last_service_date, lastMileage, d.next_service_date, d.service_tier]);

    await connection.commit();
    res.status(201).json({ vehicle_id: id });
  } catch (error) {
    await connection.rollback();
    if (error.code === 'ER_DUP_ENTRY') throw fail('Vehicle ID or registration already exists.', 409);
    throw error;
  } finally {
    connection.release();
  }
}));

router.patch('/vehicles/:id', run(async (req, res) => {
  const d = req.body;
  const mileage = Number(d.mileage);

  if (!validStatus(d.status) || !Number.isInteger(mileage) ||
      mileage < 0 || !isDate(d.next_service_date)) {
    throw fail('Check the status, mileage and service date.');
  }

  const [[vehicle]] = await pool.execute(
    'SELECT * FROM vehicles WHERE vehicle_id = ?', [req.params.id]
  );
  if (!vehicle) throw fail('Vehicle not found.', 404);
  if (mileage < vehicle.last_service_mileage ||
      d.next_service_date <= vehicle.last_service_date) {
    throw fail('Mileage or next service date is too early.');
  }

  await pool.execute(`
    UPDATE vehicles SET status = ?, mileage = ?, next_service_date = ?
    WHERE vehicle_id = ?
  `, [d.status, mileage, d.next_service_date, req.params.id]);

  res.json({ ok: true });
}));

export default router;
