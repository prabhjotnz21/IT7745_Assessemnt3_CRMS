import { useState } from 'react';
import { formatDate } from '../api.js';
import MaintenanceForm from '../components/MaintenanceForm.jsx';

export default function Maintenance({ vehicles, records, onSave, busy }) {
  const [showForm, setShowForm] = useState(false);

  async function save(form) {
    const result = await onSave(form);
    if (result) setShowForm(false);
  }

  return (
    <>
      <div className="page-title">
        <h1>Maintenance</h1>
        <button className="btn" onClick={() => setShowForm(!showForm)}>
          Record service
        </button>
      </div>
      {showForm && (
        <MaintenanceForm vehicles={vehicles} onSave={save}
          onCancel={() => setShowForm(false)} busy={busy} />
      )}
      <section className="panel">
        <h2>Service records</h2>
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Vehicle</th><th>Date</th><th>Mileage</th><th>Work completed</th></tr>
            </thead>
            <tbody>
              {records.map(item => (
                <tr key={item.record_id}>
                  <td>{item.registration}</td>
                  <td>{formatDate(item.service_date)}</td>
                  <td>{Number(item.mileage).toLocaleString()} km</td>
                  <td>{item.details}</td>
                </tr>
              ))}
              {!records.length && <tr><td colSpan="4">No records found.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
