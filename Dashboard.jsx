import Status from '../components/Status.jsx';
import { formatDate } from '../api.js';

export default function Dashboard({ overview, bookings, onNew, onView }) {
  const fleet = overview?.fleet || {};
  const bookingCounts = overview?.reservations || {};
  const cards = [
    { label: 'Total vehicles', value: fleet.total || 0, image: 'vehicle.png' },
    { label: 'Available vehicles', value: fleet.available || 0, image: 'available.png' },
    { label: 'Pending bookings', value: bookingCounts.pending || 0, image: 'pending.png' },
    { label: 'Confirmed bookings', value: bookingCounts.confirmed || 0, image: 'confirmed.png' }
  ];

  return (
    <>
      <div className="page-title">
        <h1>Dashboard</h1>
        <button className="btn" onClick={onNew}>New reservation</button>
      </div>

      <div className="hero">
        <h2>This system helps you choose best cars for customers</h2>
      </div>

      <div className="card-grid">
        {cards.map(card => (
          <div className="summary-card" key={card.label}>
            <img src={`/assets/${card.image}`} alt="" />
            <p>{card.label}</p>
            <strong>{card.value}</strong>
          </div>
        ))}
      </div>

      <section className="panel">
        <div className="panel-title">
          <h2>Recent reservations</h2>
          <button className="btn outline" onClick={() => onView(null)}>All reservations</button>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Booking</th><th>Customer</th><th>Dates</th><th>Status</th><th>Details</th></tr>
            </thead>
            <tbody>
              {bookings.slice(0, 5).map(booking => (
                <tr key={booking.booking_id}>
                  <td>#{booking.booking_id}</td>
                  <td>{booking.customer_name || `${booking.customer_tier} customer`}</td>
                  <td>{formatDate(booking.start_date)} - {formatDate(booking.end_date)}</td>
                  <td><Status value={booking.status} /></td>
                  <td><button className="btn small" onClick={() => onView(booking.booking_id)}>View details</button></td>
                </tr>
              ))}
              {bookings.length === 0 && (
                <tr><td colSpan="5">No reservations yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
