import { useEffect, useState } from 'react';
import { api, send } from './api.js';
import Login from './components/Login.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Reservations from './pages/Reservations.jsx';
import Vehicles from './pages/Vehicles.jsx';
import Maintenance from './pages/Maintenance.jsx';
import ActivityLog from './pages/ActivityLog.jsx';

const pages = ['Dashboard', 'Reservations', 'Vehicles', 'Maintenance', 'Activity log'];

export default function App() {
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(true);
  const [page, setPage] = useState('Dashboard');
  const [bookings, setBookings] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [categories, setCategories] = useState([]);
  const [maintenance, setMaintenance] = useState([]);
  const [activity, setActivity] = useState([]);
  const [overview, setOverview] = useState(null);
  const [selectedId, setSelectedId] = useState(null);
  const [newForm, setNewForm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    api('/api/me').then(data => setUser(data.user)).catch(() => setUser(null))
      .finally(() => setChecking(false));
  }, []);

  useEffect(() => {
    if (user) loadData();
  }, [user]);

  async function loadData() {
    try {
      const paths = [
        '/api/bookings', '/api/vehicles', '/api/categories',
        '/api/maintenance', '/api/activity', '/api/overview'
      ];
      const results = await Promise.all(paths.map(path => api(path)));
      setBookings(results[0]);
      setVehicles(results[1]);
      setCategories(results[2]);
      setMaintenance(results[3]);
      setActivity(results[4]);
      setOverview(results[5]);
      setError('');
    } catch (err) {
      setError(err.message);
    }
  }

  async function login(username, password) {
    setBusy(true);
    setError('');
    try {
      const result = await send('/api/login', { username, password });
      setUser(result.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function logout() {
    await send('/api/logout', {}).catch(() => {});
    setUser(null);
    setOverview(null);
    setPage('Dashboard');
    setMessage('');
  }

  async function action(work, success) {
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const result = await work();
      await loadData();
      setMessage(success);
      return result || true;
    } catch (err) {
      setError(err.message);
      return null;
    } finally {
      setBusy(false);
    }
  }

  async function addBooking(form) {
    const result = await action(() => send('/api/bookings', form), 'Reservation saved.');
    if (result) {
      setNewForm(false);
      setSelectedId(result.booking_id);
      setPage('Reservations');
    }
  }

  function viewBooking(id) {
    setPage('Reservations');
    setSelectedId(id);
    setNewForm(false);
  }

  function openNewBooking() {
    setPage('Reservations');
    setNewForm(true);
  }

  if (checking) return <p className="loading">Loading...</p>;
  if (!user) return <Login onLogin={login} busy={busy} error={error} />;

  return (
    <div className="layout">
      <aside className="sidebar">
        <h2>CRMS</h2>
        <nav aria-label="Main menu">
          {pages.map(name => (
            <button key={name} className={page === name ? 'active' : ''}
              onClick={() => { setPage(name); setNewForm(false); setMessage(''); }}>
              {name}
            </button>
          ))}
        </nav>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <strong>Car Rental Management System (CRMS)</strong>
          <div>
            <span className="staff-name">{user.name}</span>
            <button className="btn outline small" onClick={logout}>Logout</button>
          </div>
        </header>

        <main className="content">
          {error && <p className="message error" role="alert">{error}</p>}
          {message && <p className="message success" role="status">{message}</p>}

          {page === 'Dashboard' && (
            <Dashboard overview={overview} bookings={bookings}
              onNew={openNewBooking} onView={viewBooking} />
          )}
          {page === 'Reservations' && (
            <Reservations categories={categories} bookings={bookings}
              selectedId={selectedId} newForm={newForm}
              onCloseForm={value => setNewForm(Boolean(value))}
              onSave={addBooking} onAction={action} busy={busy} />
          )}
          {page === 'Vehicles' && (
            <Vehicles categories={categories} vehicles={vehicles} busy={busy}
              onSave={form => action(() => send('/api/vehicles', form), 'Vehicle saved.')}
              onEdit={(id, form) => action(
                () => send(`/api/vehicles/${id}`, form, 'PATCH'), 'Vehicle updated.'
              )} />
          )}
          {page === 'Maintenance' && (
            <Maintenance vehicles={vehicles} records={maintenance} busy={busy}
              onSave={form => action(() => send('/api/maintenance', form), 'Service saved.')} />
          )}
          {page === 'Activity log' && (
            <ActivityLog activity={activity} onView={viewBooking} />
          )}
        </main>
      </div>
    </div>
  );
}
