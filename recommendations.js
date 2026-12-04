import { Router } from 'express';
import pool from '../db.js';
import { run, fail } from '../helpers.js';
import { calculateCandidates } from '../services/scoring.js';

const router = Router();

router.get('/bookings/:id/recommendations/latest', run(async (req, res) => {
  const [[latest]] = await pool.execute(`
    SELECT run_id FROM recommendation_runs
    WHERE booking_id = ? ORDER BY run_id DESC LIMIT 1
  `, [req.params.id]);

  if (!latest) return res.json(null);

  const [rows] = await pool.execute(`
    SELECT r.*, v.registration, v.service_tier
    FROM recommendations r
    JOIN vehicles v ON v.vehicle_id = r.vehicle_id
    WHERE r.run_id = ? ORDER BY r.\`rank\`
  `, [latest.run_id]);

  res.json({ run_id: latest.run_id, top: rows, excluded: [] });
}));

router.post('/bookings/:id/recommendations', run(async (req, res) => {
  const [[booking]] = await pool.execute(
    'SELECT * FROM bookings WHERE booking_id = ?', [req.params.id]
  );
  if (!booking) throw fail('Booking not found.', 404);
  if (booking.status !== 'pending') throw fail('Booking is not pending.', 409);

  const result = await calculateCandidates(booking);
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();
    const [saved] = await connection.execute(`
      INSERT INTO recommendation_runs (booking_id, staff_id, config_id)
      VALUES (?, ?, 1)
    `, [booking.booking_id, req.session.user.id]);

    for (const vehicle of result.top) {
      await connection.execute(`
        INSERT INTO recommendations
        (run_id, vehicle_id, \`rank\`, mh_score, ub_score,
         am_score, ct_score, final_score, reason)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, [saved.insertId, vehicle.vehicle_id, vehicle.rank,
        vehicle.mh_score, vehicle.ub_score, vehicle.am_score,
        vehicle.ct_score, vehicle.final_score, vehicle.reason]);
    }

    await connection.commit();
    res.json({ run_id: saved.insertId, ...result });
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}));

router.post('/bookings/:id/assign', run(async (req, res) => {
  const { run_id, vehicle_id, override_reason } = req.body;
  const connection = await pool.getConnection();

  try {
    await connection.query('SET TRANSACTION ISOLATION LEVEL READ COMMITTED');
    await connection.beginTransaction();

    const [[booking]] = await connection.execute(
      'SELECT * FROM bookings WHERE booking_id = ? FOR UPDATE',
      [req.params.id]
    );
    if (!booking || booking.status !== 'pending') {
      throw fail('Booking is not pending.', 409);
    }

    const [[runRow]] = await connection.execute(`
      SELECT run_id FROM recommendation_runs
      WHERE run_id = ? AND booking_id = ?
    `, [run_id, booking.booking_id]);
    if (!runRow) throw fail('Please find vehicles again.', 409);

    const [choices] = await connection.execute(`
      SELECT * FROM recommendations WHERE run_id = ? ORDER BY \`rank\`
    `, [run_id]);
    const chosen = choices.find(row => row.vehicle_id === Number(vehicle_id));
    if (!chosen) throw fail('Choose a listed vehicle.', 409);
    if (chosen.rank !== 1 && !String(override_reason || '').trim()) {
      throw fail('Enter a reason for choosing this vehicle.');
    }

    const [[vehicle]] = await connection.execute(
      'SELECT * FROM vehicles WHERE vehicle_id = ? FOR UPDATE',
      [vehicle_id]
    );
    if (!vehicle || vehicle.status !== 'available' ||
        vehicle.category_id !== booking.category_id ||
        vehicle.next_service_date < booking.end_date) {
      throw fail('This vehicle is no longer available.', 409);
    }

    const [overlap] = await connection.execute(`
      SELECT booking_id FROM bookings
      WHERE vehicle_id = ? AND status = 'confirmed'
        AND start_date < ? AND end_date > ?
      LIMIT 1
    `, [vehicle_id, booking.end_date, booking.start_date]);
    if (overlap.length > 0) throw fail('Vehicle already booked for these dates.', 409);

    await connection.execute(`
      UPDATE bookings SET status = 'confirmed', vehicle_id = ?
      WHERE booking_id = ?
    `, [vehicle_id, booking.booking_id]);

    await connection.execute(`
      INSERT INTO assignment_logs
      (booking_id, run_id, recommended_vehicle_id,
       selected_vehicle_id, staff_id, override_reason)
      VALUES (?, ?, ?, ?, ?, ?)
    `, [booking.booking_id, run_id, choices[0].vehicle_id,
      vehicle_id, req.session.user.id,
      chosen.rank === 1 ? null : String(override_reason).trim()]);

    await connection.commit();
    res.json({ ok: true });
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}));

export default router;
