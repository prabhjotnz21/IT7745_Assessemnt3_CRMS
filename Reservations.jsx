import { useEffect, useState } from 'react';
import { api, formatDate, send } from '../api.js';
import BookingForm from '../components/BookingForm.jsx';
import Status from '../components/Status.jsx';

export default function Reservations({
    categories, bookings, selectedId, newForm, onCloseForm,
    onSave, onAction, busy
}) {
    const [search, setSearch] = useState('');
    const [selected, setSelected] = useState(selectedId);
    const [recommendations, setRecommendations] = useState(null);
    const [cancelReason, setCancelReason] = useState('');
    const [showCancel, setShowCancel] = useState(false);
    const [otherVehicle, setOtherVehicle] = useState(null);
    const [otherReason, setOtherReason] = useState('');
    const [changeOpen, setChangeOpen] = useState(false);
    const [vehicleList, setVehicleList] = useState([]);
    const [newVehicleId, setNewVehicleId] = useState('');
    const [changeReason, setChangeReason] = useState('');

    useEffect(() => {
        setSelected(selectedId);
    }, [selectedId]);

    const booking = bookings.find(item => item.booking_id === selected)
        || (selected === null ? null : bookings[0]);
    const rows = bookings.filter(item =>
        [item.booking_id, item.customer_name, item.category, item.registration]
            .join(' ').toLowerCase().includes(search.toLowerCase())
    );

    useEffect(() => {
        setRecommendations(null);
        setShowCancel(false);
        setOtherVehicle(null);
        setChangeOpen(false);
        if (!booking || booking.status !== 'pending') return;

        api(`/api/bookings/${booking.booking_id}/recommendations/latest`)
            .then(setRecommendations)
            .catch(() => setRecommendations(null));
    }, [booking?.booking_id]);

    async function generate() {
        if (!booking) return;
        const result = await onAction(
            () => send(`/api/bookings/${booking.booking_id}/recommendations`, {}),
            'Recommendations ready.'
        );
        if (result) setRecommendations(result);
    }

    async function assign(vehicle, reason = '') {
        if (!booking || !recommendations) return;
        const done = await onAction(
            () => send(`/api/bookings/${booking.booking_id}/assign`, {
                run_id: recommendations.run_id,
                vehicle_id: vehicle.vehicle_id,
                override_reason: reason
            }),
            'Vehicle assigned.'
        );
        if (done) {
            setOtherVehicle(null);
            setRecommendations(null);
        }
    }

    async function cancel() {
        if (!booking || !cancelReason.trim()) return;
        const done = await onAction(
            () => send(`/api/bookings/${booking.booking_id}/cancel`, {
                reason: cancelReason.trim()
            }),
            'Booking cancelled.'
        );
        if (done) {
            setShowCancel(false);
            setCancelReason('');
        }
    }

    async function openChange() {
        try {
            setVehicleList(await api('/api/vehicles'));
            setChangeOpen(true);
        } catch (error) {
            window.alert(error.message);
        }
    }

    async function saveChange() {
        const done = await onAction(
            () => send(`/api/bookings/${booking.booking_id}/change-vehicle`, {
                vehicle_id: Number(newVehicleId), reason: changeReason.trim()
            }), 'Vehicle changed.'
        );
        if (done) {
            setChangeOpen(false);
            setNewVehicleId('');
            setChangeReason('');
        }
    }

    return (
        <>
            <div className="page-title">
                <h1>Reservations</h1>
                <button className="btn" onClick={() => onCloseForm(!newForm)}>
                    {newForm ? 'Close form' : 'New reservation'}
                </button>
            </div>

            {newForm && (
                <BookingForm categories={categories} onSave={onSave}
                    onCancel={() => onCloseForm(false)} busy={busy} />
            )}

            <section className="panel">
                <div className="panel-title">
                    <h2>Booking list</h2>
                    <input className="search" value={search}
                        onChange={event => setSearch(event.target.value)}
                        placeholder="Search bookings" aria-label="Search bookings" />
                </div>
                <div className="table-wrap">
                    <table>
                        <thead>
                            <tr><th>Booking</th><th>Customer</th><th>Type</th><th>Status</th><th>Details</th></tr>
                        </thead>
                        <tbody>
                            {rows.map(item => (
                                <tr key={item.booking_id}>
                                    <td>#{item.booking_id}</td>
                                    <td>{item.customer_name || `${item.customer_tier} customer`}</td>
                                    <td>{item.category}</td>
                                    <td><Status value={item.status} /></td>
                                    <td>
                                        <button className="btn small" onClick={() => {
                                            setSelected(item.booking_id);
                                            setRecommendations(null);
                                        }}>View details</button>
                                    </td>
                                </tr>
                            ))}
                            {rows.length === 0 && <tr><td colSpan="5">No bookings found.</td></tr>}
                        </tbody>
                    </table>
                </div>
            </section>

            {booking && (
                <section className="panel detail-panel">
                    <div className="panel-title">
                        <h2>Booking #{booking.booking_id}</h2>
                        <Status value={booking.status} />
                    </div>
                    <div className="detail-grid">
                        <p><b>Customer:</b> {booking.customer_name || `${booking.customer_tier} customer`}</p>
                        <p><b>Customer tier:</b> {booking.customer_tier}</p>
                        <p><b>Vehicle type:</b> {booking.category}</p>
                        <p><b>Assigned vehicle:</b> {booking.registration || '-'}</p>
                        <p><b>Pickup:</b> {formatDate(booking.start_date)}</p>
                        <p><b>Return:</b> {formatDate(booking.end_date)}</p>
                        {booking.customer_email && <p><b>Email:</b> {booking.customer_email}</p>}
                        {booking.customer_phone && <p><b>Phone:</b> {booking.customer_phone}</p>}
                        {booking.pickup_location && <p><b>Pickup place:</b> {booking.pickup_location}</p>}
                        {booking.return_location && <p><b>Return place:</b> {booking.return_location}</p>}
                        {booking.notes && <p className="wide"><b>Notes:</b> {booking.notes}</p>}
                    </div>

                    {booking.status === 'pending' && (
                        <button className="btn" disabled={busy} onClick={generate}>
                            Find suitable vehicles
                        </button>
                    )}

                    {booking.status === 'confirmed' && (
                        <>
                            <button className="btn beside" disabled={busy} onClick={openChange}>
                                Change vehicle
                            </button>
                            {changeOpen && (
                                <div className="action-box">
                                    <label>Select replacement vehicle
                                        <select value={newVehicleId}
                                            onChange={event => setNewVehicleId(event.target.value)}>
                                            <option value="">Select vehicle</option>
                                            {vehicleList.filter(vehicle =>
                                                Number(vehicle.vehicle_id) !== Number(booking.vehicle_id)
                                            ).map(vehicle => (
                                                <option key={vehicle.vehicle_id} value={vehicle.vehicle_id}>
                                                    {vehicle.registration} ({vehicle.status})
                                                </option>
                                            ))}
                                        </select>
                                    </label>
                                    <label>Reason
                                        <textarea rows="2" value={changeReason}
                                            onChange={event => setChangeReason(event.target.value)} />
                                    </label>
                                    <button className="btn" disabled={busy || !newVehicleId || !changeReason.trim()}
                                        onClick={saveChange}>Save change</button>
                                    <button className="btn light beside" onClick={() => setChangeOpen(false)}>
                                        Cancel
                                    </button>
                                </div>
                            )}
                        </>
                    )}

                    {booking.status !== 'cancelled' && (
                        <button className="btn outline beside" onClick={() => setShowCancel(!showCancel)}>
                            Cancel booking
                        </button>
                    )}

                    {showCancel && (
                        <div className="action-box">
                            <label>Reason for cancellation
                                <textarea rows="2" value={cancelReason}
                                    onChange={event => setCancelReason(event.target.value)} />
                            </label>
                            <button className="btn danger" disabled={busy || !cancelReason.trim()}
                                onClick={cancel}>Confirm cancellation</button>
                        </div>
                    )}

                    {booking.status === 'pending' && recommendations && (
                        <div className="recommendations">
                            <h3>Recommended vehicles</h3>
                            {recommendations.top.length === 0 && <p>No suitable vehicles for these dates.</p>}
                            <div className="recommendation-grid">
                                {recommendations.top.map(vehicle => (
                                    <div className="recommendation-card" key={vehicle.vehicle_id}>
                                        <h4>{vehicle.registration}</h4>
                                        <p>Rank: {vehicle.rank}</p>
                                        <strong>Score: {Number(vehicle.final_score).toFixed(1)}/100</strong>
                                        <p>Maintenance: {Number(vehicle.mh_score).toFixed(1)}</p>
                                        <p>Use balance: {Number(vehicle.ub_score).toFixed(1)}</p>
                                        <p>Availability: {Number(vehicle.am_score).toFixed(1)}</p>
                                        <p>Customer tier: {Number(vehicle.ct_score).toFixed(1)}</p>
                                        <p>{vehicle.reason}</p>
                                        <button className="btn small" disabled={busy}
                                            onClick={() => vehicle.rank === 1
                                                ? assign(vehicle)
                                                : setOtherVehicle(vehicle)}>
                                            Choose vehicle
                                        </button>
                                    </div>
                                ))}
                            </div>
                            {otherVehicle && (
                                <div className="action-box">
                                    <p>Why choose {otherVehicle.registration} instead of rank 1?</p>
                                    <textarea rows="2" value={otherReason}
                                        onChange={event => setOtherReason(event.target.value)} />
                                    <button className="btn" disabled={busy || !otherReason.trim()}
                                        onClick={() => assign(otherVehicle, otherReason)}>
                                        Confirm choice
                                    </button>
                                    <button className="btn light beside"
                                        onClick={() => setOtherVehicle(null)}>Back</button>
                                </div>
                            )}
                            {recommendations.excluded?.length > 0 && (
                                <details className="excluded">
                                    <summary>Excluded vehicles ({recommendations.excluded.length})</summary>
                                    <ul>
                                        {recommendations.excluded.map(vehicle => (
                                            <li key={vehicle.vehicle_id}>{vehicle.registration}: {vehicle.reason}</li>
                                        ))}
                                    </ul>
                                </details>
                            )}
                        </div>
                    )}
                </section>
            )}
        </>
    );
}
