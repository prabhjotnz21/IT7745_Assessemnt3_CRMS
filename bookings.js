import { Router } from 'express';
import pool from '../db.js';
import { run, fail, isDate, validTier } from '../helpers.js';

const router = Router();

router.get('/bookings', run(async (req, res) => {
    const [rows] = await pool.query(`
    SELECT b.*, c.name AS category, v.registration,
      d.customer_name, d.customer_email, d.customer_phone,
      d.pickup_location, d.return_location, d.notes
    FROM bookings b
    JOIN categories c ON c.category_id = b.category_id
    LEFT JOIN vehicles v ON v.vehicle_id = b.vehicle_id
    LEFT JOIN booking_details d ON d.booking_id = b.booking_id
    ORDER BY b.booking_id DESC
    LIMIT 200
  `);
    res.json(rows);
}));

router.post('/bookings', run(async (req, res) => {
    const data = req.body;
    const name = String(data.customer_name || '').trim();
    const pickup = String(data.pickup_location || '').trim();
    const dropoff = String(data.return_location || '').trim();
    const email = String(data.customer_email || '').trim();

    if (!name || !pickup || !dropoff || name.length > 120 ||
        pickup.length > 120 || dropoff.length > 120 || email.length > 150 ||
        !validTier(data.customer_tier) ||
        !isDate(data.start_date) || !isDate(data.end_date) ||
        data.end_date <= data.start_date ||
        (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) {
        throw fail('Check the customer name, dates, tier and locations.');
    }

    const [[category]] = await pool.execute(
        'SELECT category_id FROM categories WHERE category_id = ?',
        [data.category_id]
    );
    if (!category) throw fail('Choose a valid vehicle type.');

    const connection = await pool.getConnection();
    try {
        await connection.beginTransaction();
        const [booking] = await connection.execute(`
      INSERT INTO bookings (category_id, customer_tier, start_date, end_date)
      VALUES (?, ?, ?, ?)
    `, [data.category_id, data.customer_tier, data.start_date, data.end_date]);

        await connection.execute(`
      INSERT INTO booking_details
      (booking_id, customer_name, customer_email, customer_phone,
       pickup_location, return_location, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `, [booking.insertId, name, email || null,
        String(data.customer_phone || '').trim() || null,
            pickup, dropoff, String(data.notes || '').trim() || null]);

        await connection.commit();
        res.status(201).json({ booking_id: booking.insertId });
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
}));

router.post('/bookings/:id/cancel', run(async (req, res) => {
    const reason = String(req.body.reason || '').trim();
    if (!reason || reason.length > 255) throw fail('Enter a cancellation reason.');

    const connection = await pool.getConnection();
    try {
        await connection.beginTransaction();
        const [[booking]] = await connection.execute(
            'SELECT * FROM bookings WHERE booking_id = ? FOR UPDATE',
            [req.params.id]
        );

        if (!booking || !['pending', 'confirmed'].includes(booking.status)) {
            throw fail('This booking cannot be cancelled.');
        }

        await connection.execute(`
      UPDATE bookings
      SET status = 'cancelled', cancellation_reason = ?, cancelled_at = NOW()
      WHERE booking_id = ?
    `, [reason, booking.booking_id]);

        await connection.execute(`
      INSERT INTO cancellation_logs (booking_id, staff_id, reason)
      VALUES (?, ?, ?)
    `, [booking.booking_id, req.session.user.id, reason]);

        await connection.commit();
        res.json({ ok: true });
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
}));


router.post('/bookings/:id/change-vehicle', run(async (req, res) => {
    const vehicleId = Number(req.body.vehicle_id);
    const reason = String(req.body.reason || '').trim();
    if (!Number.isInteger(vehicleId) || vehicleId < 1 || !reason || reason.length > 255) {
        throw fail('Choose a vehicle and enter a reason.');
    }

    const connection = await pool.getConnection();
    try {
        await connection.query('SET TRANSACTION ISOLATION LEVEL READ COMMITTED');
        await connection.beginTransaction();

        const [[booking]] = await connection.execute(
            'SELECT * FROM bookings WHERE booking_id = ? FOR UPDATE', [req.params.id]
        );
        if (!booking || booking.status !== 'confirmed') {
            throw fail('Only confirmed bookings can be changed.', 409);
        }
        if (Number(booking.vehicle_id) === vehicleId) {
            throw fail('This vehicle is already assigned to the booking.', 409);
        }

        const [[vehicle]] = await connection.execute(
            'SELECT vehicle_id, status FROM vehicles WHERE vehicle_id = ? FOR UPDATE',
            [vehicleId]
        );
        if (!vehicle) throw fail('Vehicle not found.', 404);
        if (vehicle.status === 'maintenance') {
            throw fail('Vehicle is under maintenance.', 409);
        }
        if (vehicle.status !== 'available') {
            throw fail('Vehicle is unavailable.', 409);
        }

        const [[overlap]] = await connection.execute(`
      SELECT booking_id FROM bookings
      WHERE vehicle_id = ? AND booking_id <> ? AND status = 'confirmed'
        AND start_date < ? AND end_date > ?
      LIMIT 1
    `, [vehicleId, booking.booking_id, booking.end_date, booking.start_date]);
        if (overlap) throw fail('Vehicle is already booked for these dates.', 409);

        await connection.execute(
            'UPDATE bookings SET vehicle_id = ? WHERE booking_id = ?',
            [vehicleId, booking.booking_id]
        );
        await connection.execute(`
      INSERT INTO vehicle_change_logs
      (booking_id, old_vehicle_id, new_vehicle_id, staff_id, reason)
      VALUES (?, ?, ?, ?, ?)
    `, [booking.booking_id, booking.vehicle_id, vehicleId, req.session.user.id, reason]);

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
