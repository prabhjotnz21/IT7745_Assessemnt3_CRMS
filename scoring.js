import pool from '../db.js';
import { days } from '../helpers.js';

function limit(value) {
  return Math.max(0, Math.min(100, value));
}

function round(value) {
  return Math.round(value * 100) / 100;
}

export async function calculateCandidates(booking) {
  const [vehicles] = await pool.execute(
    'SELECT * FROM vehicles WHERE category_id = ? ORDER BY registration',
    [booking.category_id]
  );
  const [bookings] = await pool.query(`
    SELECT vehicle_id, start_date, end_date FROM bookings
    WHERE status = 'confirmed' AND vehicle_id IS NOT NULL
  `);
  const [[config]] = await pool.query(
    'SELECT * FROM scoring_config WHERE config_id = 1'
  );

  if (!config) throw new Error('Scoring settings are missing.');

  const mhWeight = Number(config.weight_mh) / 100;
  const ubWeight = Number(config.weight_ub) / 100;
  const amWeight = Number(config.weight_am) / 100;
  const ctWeight = Number(config.weight_ct) / 100;

  const today = new Date().toISOString().slice(0, 10);
  const monthStart = new Date(Date.parse(`${today}T00:00:00Z`) - 30 * 86400000)
    .toISOString().slice(0, 10);

  function historyFor(vehicle) {
    return bookings.filter(item => item.vehicle_id === vehicle.vehicle_id);
  }

  function usedDays(vehicle) {
    return historyFor(vehicle).reduce((total, booking) => {
      const start = booking.start_date > monthStart ? booking.start_date : monthStart;
      const end = booking.end_date < today ? booking.end_date : today;
      return total + Math.max(0, days(start, end));
    }, 0);
  }

  const uses = vehicles.map(usedDays);
  const average = uses.reduce((sum, value) => sum + value, 0)
    / Math.max(1, vehicles.length);

  const eligible = [];
  const excluded = [];

  for (let i = 0; i < vehicles.length; i++) {
    const vehicle = vehicles[i];
    const history = historyFor(vehicle);
    let issue = '';

    if (vehicle.status !== 'available') {
      issue = 'Vehicle unavailable';
    } else if (vehicle.next_service_date < booking.end_date) {
      issue = 'Service due before return';
    } else if (history.some(item =>
      item.start_date < booking.end_date && item.end_date > booking.start_date
    )) {
      issue = 'Already booked for these dates';
    }

    if (issue) {
      excluded.push({
        vehicle_id: vehicle.vehicle_id,
        registration: vehicle.registration,
        reason: issue
      });
      continue;
    }

    const serviceDays = Math.max(0, days(vehicle.last_service_date, today));
    const drivenKm = Math.max(0, vehicle.mileage - vehicle.last_service_mileage);
    const mh = limit(100 - Math.min(50, serviceDays / 365 * 50)
      - Math.min(50, drivenKm / 15000 * 50));
    const ub = average === 0 ? 100 : limit(100 * (1 - uses[i] / (2 * average)));

    let before = 7;
    let after = 7;
    for (const item of history) {
      if (item.end_date <= booking.start_date) {
        before = Math.min(before, Math.min(7, days(item.end_date, booking.start_date)));
      }
      if (item.start_date >= booking.end_date) {
        after = Math.min(after, Math.min(7, days(booking.end_date, item.start_date)));
      }
    }
    const am = 100 * (before + after) / 14;
    const ct = vehicle.service_tier === booking.customer_tier ? 100 : 50;
    const score = mhWeight * mh + ubWeight * ub + amWeight * am + ctWeight * ct;

    const factors = [
      { name: 'maintenance', value: mh * mhWeight },
      { name: 'use balance', value: ub * ubWeight },
      { name: 'availability', value: am * amWeight },
      { name: 'customer tier', value: ct * ctWeight }
    ].sort((a, b) => b.value - a.value);

    eligible.push({
      vehicle_id: vehicle.vehicle_id,
      registration: vehicle.registration,
      service_tier: vehicle.service_tier,
      mh_score: round(mh),
      ub_score: round(ub),
      am_score: round(am),
      ct_score: round(ct),
      final_score: round(score),
      reason: `Best factors: ${factors[0].name} and ${factors[1].name}`
    });
  }

  eligible.sort((a, b) => b.final_score - a.final_score
    || b.mh_score - a.mh_score
    || a.registration.localeCompare(b.registration));

  return {
    top: eligible.slice(0, 3).map((vehicle, index) => ({
      ...vehicle, rank: index + 1
    })),
    excluded
  };
}
