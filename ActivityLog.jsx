export default function ActivityLog({ activity, onView }) {
  const names = {
    assignment: 'Vehicle assigned',
    cancellation: 'Booking cancelled',
    recommendation: 'Recommendations made'
  };

  return (
    <>
      <h1>Activity log</h1>
      <section className="panel">
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Action</th><th>Booking</th><th>Date</th><th>Details</th><th>Open</th></tr>
            </thead>
            <tbody>
              {activity.map(item => (
                <tr key={`${item.type}-${item.id}`}>
                  <td>{names[item.type] || item.type}</td>
                  <td>#{item.booking_id}</td>
                  <td>{item.occurred_at}</td>
                  <td>{item.detail || item.vehicle_registration || '-'}</td>
                  <td><button className="btn small" onClick={() => onView(item.booking_id)}>View booking</button></td>
                </tr>
              ))}
              {!activity.length && <tr><td colSpan="5">No activity yet.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
