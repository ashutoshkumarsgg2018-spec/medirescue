import React, { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../services/api';

const statusStyles = {
  pending: { background: '#fff4cc', color: '#854d0e' },
  acknowledged: { background: '#dbeafe', color: '#1d4ed8' },
  resolved: { background: '#dcfce7', color: '#166534' },
  cancelled: { background: '#f3f4f6', color: '#4b5563' }
};

export default function AdminEmergencyPanel() {
  const [items, setItems] = useState([]);
  const [ambulances, setAmbulances] = useState([]);
  const [selectedAmbulances, setSelectedAmbulances] = useState({});
  const [dispatchResults, setDispatchResults] = useState({});
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState('');
  const [loading, setLoading] = useState(true);
  const [showAllEmergencies, setShowAllEmergencies] = useState(false);

  // Load emergency requests
  const load = useCallback(async (showLoader = false) => {
    if (showLoader) setLoading(true);

    try {
      const data = await apiRequest('/emergencies');
      setItems(data.emergencies || []);
      setError('');
    } catch (err) {
      setError(err.message || 'Unable to load emergency requests.');
    } finally {
      setLoading(false);
    }
  }, []);

  // Load approved and available ambulances
  const loadAmbulances = useCallback(async () => {
    try {
      const data = await apiRequest('/admin/drivers');

      const now = Date.now();
      const fiveMinutes = 5 * 60 * 1000;

      const available = (data.drivers || []).filter(driver => {
        const gpsTime = new Date(driver.locationUpdatedAt).getTime();
        const gpsIsFresh =
          Number.isFinite(gpsTime) &&
          now - gpsTime <= fiveMinutes &&
          now >= gpsTime;

        return (
          driver.verificationStatus === 'approved' &&
          driver.availability === 'available' &&
          gpsIsFresh
        );
      });

      setAmbulances(available);
    } catch (err) {
      setError(err.message || 'Unable to load available ambulances.');
    }
  }, []);

  // Initial loading and automatic refresh
  useEffect(() => {
    load(true);
    loadAmbulances();

    const timer = window.setInterval(() => {
      load(false);
      loadAmbulances();
    }, 10000);

    return () => window.clearInterval(timer);
  }, [load, loadAmbulances]);

  // Update emergency status
  const update = async (id, status) => {
    if (busyId) return;

    const confirmed = window.confirm(
      `Are you sure you want to mark this emergency as ${status}?`
    );

    if (!confirmed) return;

    try {
      setBusyId(id);
      setError('');

      await apiRequest(`/emergencies/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status })
      });

      await load(false);
    } catch (err) {
      setError(err.message || 'Unable to update emergency status.');
    } finally {
      setBusyId('');
    }
  };

  // Select ambulance for an SOS request
  const selectAmbulance = (emergencyId, ambulanceId) => {
    setSelectedAmbulances(previous => ({
      ...previous,
      [emergencyId]: ambulanceId
    }));
  };

  // Dispatch selected ambulance
  const dispatchAmbulance = async (item) => {
    if (busyId) return;

    const ambulanceId = selectedAmbulances[item._id];

    if (!ambulanceId) {
      setError('Please select an available ambulance first.');
      return;
    }

    const ambulance = ambulances.find(
      driver => driver._id === ambulanceId
    );

    if (!ambulance) {
      setError('Selected ambulance is no longer available. Refresh and select another.');
      await loadAmbulances();
      return;
    }

    const driverName = ambulance.user?.name || 'Selected driver';
    const registration = ambulance.vehicleRegistrationNumber || '';

    const confirmed = window.confirm(
      `Dispatch ${driverName} (${registration}) to ${item.patientName}'s emergency?`
    );

    if (!confirmed) return;

    try {
      setBusyId(item._id);
      setError('');

      const data = await apiRequest(
        `/emergencies/${item._id}/dispatch`,
        {
          method: 'POST',
          body: JSON.stringify({ ambulanceId })
        }
      );

      setDispatchResults(previous => ({
        ...previous,
        [item._id]: data.booking
      }));

      setSelectedAmbulances(previous => ({
        ...previous,
        [item._id]: ''
      }));

      await Promise.all([
        load(false),
        loadAmbulances()
      ]);

    } catch (err) {
      setError(err.message || 'Ambulance dispatch failed.');
    } finally {
      setBusyId('');
    }
  };

  const activeCount = items.filter(
    item => ['pending', 'acknowledged'].includes(item.status)
  ).length;

  // Show only the four newest emergency requests until the list is expanded.
  const visibleItems = showAllEmergencies ? items : items.slice(0, 4);

  const buttonStyle = {
    padding: '8px 12px',
    border: 'none',
    borderRadius: 6,
    cursor: 'pointer',
    fontWeight: 600
  };

  return (
    <section style={{
      margin: '22px 0',
      padding: 20,
      background: '#fff',
      border: '1px solid #e4e7ec',
      borderRadius: 14
    }}>

      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: 12,
        flexWrap: 'wrap'
      }}>
        <div>
          <h2 style={{ margin: 0 }}>Emergency Control Center</h2>

          <p style={{ color: '#667085', margin: '5px 0' }}>
            Incoming patient SOS requests. Refreshes every 10 seconds.
          </p>

          <strong style={{ color: '#b42318' }}>
            Active emergencies: {activeCount}
          </strong>

          <p style={{ color: '#067647', margin: '5px 0' }}>
            Available ambulances: {ambulances.length}
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            load(true);
            loadAmbulances();
          }}
          disabled={loading}
        >
          {loading ? 'Refreshing...' : '↻ Refresh'}
        </button>
      </div>

      {error && (
        <p role="alert" style={{ color: '#b42318' }}>
          ⚠️ {error}
        </p>
      )}

      {loading && items.length === 0 ? (
        <p>Loading emergency requests...</p>
      ) : items.length === 0 ? (
        <p>No emergency requests received.</p>
      ) : (
        <div style={{ overflowX: 'auto', marginTop: 18 }}>
          <table style={{
            width: '100%',
            borderCollapse: 'collapse',
            minWidth: 1100
          }}>
            <thead>
              <tr>
                {[
                  'Patient',
                  'Phone',
                  'Received',
                  'GPS Location',
                  'Notes',
                  'Status',
                  'Ambulance Dispatch',
                  'Actions'
                ].map(title => (
                  <th
                    key={title}
                    style={{
                      textAlign: 'left',
                      padding: 10,
                      borderBottom: '1px solid #ddd'
                    }}
                  >
                    {title}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody>
              {visibleItems.map(item => {
                const lat = item.location?.latitude;
                const lon = item.location?.longitude;

                const validLocation =
                  Number.isFinite(lat) &&
                  Number.isFinite(lon);

                const pending = item.status === 'pending';
                const acknowledged = item.status === 'acknowledged';
                const closed = ['resolved', 'cancelled'].includes(item.status);

                const selectedBooking = item.booking || dispatchResults[item._id];
                const existingBooking = selectedBooking;

const canDispatch =
  acknowledged &&
  (
    !existingBooking ||
    ['cancelled', 'rejected'].includes(existingBooking.status)
  );

                return (
                  <tr key={item._id}>
                    <td style={{ padding: 10 }}>
                      {item.patient?.name || item.patientName || 'Unknown'}
                    </td>

                    <td style={{ padding: 10 }}>
                      {item.patient?.phone || item.patientPhone || '—'}
                    </td>

                    <td style={{ padding: 10 }}>
                      {new Date(item.createdAt).toLocaleString()}
                    </td>

                    <td style={{ padding: 10 }}>
                      {validLocation ? (
                        <>
                          <a
                            href={`https://www.google.com/maps/search/?api=1&query=${lat},${lon}`}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            📍 View on Google Maps
                          </a>

                          <small style={{ display: 'block' }}>
                            {lat.toFixed(5)}, {lon.toFixed(5)}
                          </small>

                          <small style={{ display: 'block' }}>
                            Accuracy: ±{Math.round(
                              item.location.accuracyMeters || 0
                            )} m
                          </small>
                        </>
                      ) : 'Unavailable'}
                    </td>

                    <td style={{ padding: 10, maxWidth: 180 }}>
                      {item.notes || '—'}
                    </td>

                    <td style={{ padding: 10 }}>
                      <span style={{
                        ...(statusStyles[item.status] || {}),
                        padding: '5px 10px',
                        borderRadius: 20,
                        fontSize: 12,
                        fontWeight: 700
                      }}>
                        {(item.status || 'unknown').toUpperCase()}
                      </span>
                    </td>

                    <td style={{ padding: 10, minWidth: 230 }}>
                      {acknowledged && !selectedBooking && (
                        <>
                          <select
                            value={selectedAmbulances[item._id] || ''}
                            onChange={event =>
                              selectAmbulance(item._id, event.target.value)
                            }
                            disabled={Boolean(busyId) || ambulances.length === 0}
                            style={{
                              width: '100%',
                              padding: 8,
                              marginBottom: 8,
                              border: '1px solid #d0d5dd',
                              borderRadius: 6
                            }}
                          >
                            <option value="">
                              Select available ambulance
                            </option>

                            {ambulances.map(driver => (
                              <option key={driver._id} value={driver._id}>
                                {(driver.user?.name || 'Driver') +
                                  ' | ' +
                                  (driver.vehicleRegistrationNumber || 'No registration') +
                                  ' | ' +
                                  (driver.ambulanceType || 'Ambulance')}
                              </option>
                            ))}
                          </select>

                          <button
                            type="button"
                            disabled={
                              Boolean(busyId) ||
                              !selectedAmbulances[item._id] ||
                              ambulances.length === 0
                            }
                            onClick={() => dispatchAmbulance(item)}
                            style={{
                              ...buttonStyle,
                              width: '100%',
                              background: '#067647',
                              color: '#fff',
                              opacity: busyId ? 0.6 : 1
                            }}
                          >
                            {busyId === item._id
                              ? 'Dispatching...'
                              : '🚑 Dispatch Ambulance'}
                          </button>

                          {ambulances.length === 0 && (
                            <small style={{ color: '#b42318' }}>
                              No approved ambulances with fresh GPS are available.
                            </small>
                          )}
                        </>
                      )}

                      {selectedBooking && (
                        <div style={{
                          padding: 10,
                          background: '#ecfdf3',
                          border: '1px solid #abefc6',
                          borderRadius: 8
                        }}>
                          <strong style={{ color: '#067647' }}>
                            ✓ Ambulance Dispatched
                          </strong>

                          <small style={{ display: 'block', marginTop: 5 }}>
                            Driver: {selectedBooking.driver?.name || 'Assigned'}
                          </small>

                          <small style={{ display: 'block' }}>
                            Booking: {selectedBooking._id}
                          </small>

                          <small style={{ display: 'block' }}>
                            Status: {(selectedBooking.status || 'pending').toUpperCase()}
                          </small>
                        </div>
                      )}

                      {pending && (
                        <small>Acknowledge this SOS before dispatch.</small>
                      )}

                      {closed && <span>Not available</span>}
                    </td>

                    <td style={{ padding: 10 }}>
                      {pending && (
                        <button
                          type="button"
                          disabled={Boolean(busyId)}
                          onClick={() => update(item._id, 'acknowledged')}
                        >
                          Acknowledge
                        </button>
                      )}

                      {acknowledged && (
                        <>
                          <button
                            type="button"
                            disabled={Boolean(busyId)}
                            onClick={() => update(item._id, 'resolved')}
                          >
                            Resolve
                          </button>

                          {' '}

                          <button
                            type="button"
                            disabled={Boolean(busyId)}
                            onClick={() => update(item._id, 'cancelled')}
                          >
                            Cancel
                          </button>
                        </>
                      )}

                      {closed && <span>Closed</span>}

                      {busyId === item._id && (
                        <small style={{ display: 'block' }}>
                          Processing...
                        </small>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {items.length > 4 && (
        <div style={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          gap: 12,
          flexWrap: 'wrap',
          marginTop: 14
        }}>
          <small style={{ color: '#667085' }}>
            {showAllEmergencies
              ? `Showing all ${items.length} emergency requests`
              : `Showing 4 of ${items.length} emergency requests`}
          </small>

          <button
            type="button"
            onClick={() => setShowAllEmergencies(previous => !previous)}
            aria-expanded={showAllEmergencies}
            style={{
              ...buttonStyle,
              background: '#12304a',
              color: '#fff'
            }}
          >
            {showAllEmergencies ? 'Show less' : `Open list (${items.length - 4} more)`}
          </button>
        </div>
      )}

      <p style={{
        color: '#b42318',
        fontSize: 12,
        marginTop: 18
      }}>
        IMPORTANT: This is an academic demonstration, not a live emergency
        dispatch service. In a real emergency in India, call 112.
      </p>

    </section>
  );
}