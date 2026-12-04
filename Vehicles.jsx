import { useState } from 'react';
import { formatDate } from '../api.js';
import VehicleForm from '../components/VehicleForm.jsx';
import Status from '../components/Status.jsx';

export default function Vehicles({ categories, vehicles, onSave, onEdit, busy }) {
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [search, setSearch] = useState('');
  const rows = vehicles.filter(vehicle =>
    `${vehicle.registration} ${vehicle.category}`.toLowerCase().includes(search.toLowerCase())
  );

  function close() {
    setShowForm(false);
    setEditing(null);
  }

  async function save(form) {
    const result = editing ? await onEdit(editing.vehicle_id, form) : await onSave(form);
    if (result) close();
  }

  return (
    <>
      <div className="page-title">
        <h1>Vehicles</h1>
        <button className="btn" onClick={() => {
          setEditing(null);
          setShowForm(!showForm);
        }}>Add vehicle</button>
      </div>

      {showForm && (
        <VehicleForm key={editing?.vehicle_id || 'new'} categories={categories}
          vehicle={editing} onSave={save} onCancel={close} busy={busy} />
      )}

      <section className="panel">
        <div className="panel-title">
          <h2>Vehicle list</h2>
          <input className="search" placeholder="Search vehicles"
            value={search} onChange={event => setSearch(event.target.value)} />
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Registration</th><th>Category</th><th>Tier</th><th>Mileage</th><th>Status</th><th>Service due</th><th>Edit</th></tr>
            </thead>
            <tbody>
              {rows.map(vehicle => (
                <tr key={vehicle.vehicle_id}>
                  <td>{vehicle.registration}</td>
                  <td>{vehicle.category}</td>
                  <td>{vehicle.service_tier}</td>
                  <td>{Number(vehicle.mileage).toLocaleString()}</td>
                  <td><Status value={vehicle.status} /></td>
                  <td>{formatDate(vehicle.next_service_date)}</td>
                  <td>
                    <button className="btn small outline" onClick={() => {
                      setEditing(vehicle);
                      setShowForm(true);
                    }}>Edit vehicle</button>
                  </td>
                </tr>
              ))}
              {!rows.length && <tr><td colSpan="7">No vehicles found.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
