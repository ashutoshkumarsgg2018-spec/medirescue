import React, { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../services/api';

const panel = {
  margin: '18px 0',
  padding: '20px',
  border: '1px solid #f1c5c5',
  borderRadius: '16px',
  background: '#fffafa'
};

const statusStyles = {
  pending: { background: '#fff4cc', color: '#854d0e' },
  acknowledged: { background: '#dbeafe', color: '#1d4ed8' },
  resolved: { background: '#dcfce7', color: '#166534' },
  cancelled: { background: '#f3f4f6', color: '#4b5563' }
};

export default function EmergencySOS() {
  const [busy, setBusy] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [requests, setRequests] = useState([]);
  const [notes, setNotes] = useState('');
  const [locationAccuracy, setLocationAccuracy] = useState(null);

  const loadRequests = useCallback(async () => {
    setLoadingHistory(true);

    try {
      const data = await apiRequest('/emergencies/my');
      setRequests(data.emergencies || []);
    } catch (err) {
      setError(err.message || 'Unable to load emergency history.');
    } finally {
      setLoadingHistory(false);
    }
  }, []);

  useEffect(() => {
    loadRequests();
  }, [loadRequests]);

  const sendSOS = () => {
    if (busy) return;

    setError('');
    setMessage('');
    setLocationAccuracy(null);

    const confirmed = window.confirm(
      'Are you sure you want to submit an SOS emergency request?\n\n' +
      'Your current GPS coordinates and optional notes will be shared ' +
      'with authorized MediRescue administrators.\n\n' +
      'This does NOT contact 112 or dispatch an ambulance.'
    );

    if (!confirmed) return;

    if (!navigator.geolocation) {
      setError(
        'GPS is not supported by this browser. ' +
        'For a real emergency, call 112.'
      );
      return;
    }

    setBusy(true);

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const latitude = position.coords.latitude;
          const longitude = position.coords.longitude;
          const accuracy = position.coords.accuracy;

          setLocationAccuracy(accuracy);

          const data = await apiRequest('/emergencies', {
            method: 'POST',
            body: JSON.stringify({
              latitude,
              longitude,
              accuracyMeters: accuracy,
              notes: notes.trim()
            })
          });

          setMessage(
            data.message || 'Emergency request submitted successfully.'
          );

          setNotes('');

          await loadRequests();

        } catch (err) {
          setError(
            err.message || 'Unable to submit emergency request.'
          );
        } finally {
          setBusy(false);
        }
      },

      (geoError) => {
        setBusy(false);

        let reason = 'Unable to retrieve your location.';

        if (geoError.code === 1) {
          reason = 'Location permission was denied.';
        } else if (geoError.code === 2) {
          reason = 'Your current location is unavailable.';
        } else if (geoError.code === 3) {
          reason = 'GPS request timed out.';
        }

        setError(
          `${reason} Check your browser location permission and try again. ` +
          'For a real emergency, call 112.'
        );
      },

      {
        enableHighAccuracy: true,
        timeout: 20000,
        maximumAge: 0
      }
    );
  };

  return (
    <section style={panel} aria-labelledby="sos-title">

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          gap: 12,
          flexWrap: 'wrap',
          alignItems: 'center'
        }}
      >
        <div>
          <p style={{ color: '#b42318', fontWeight: 800, margin: 0 }}>
            EMERGENCY REQUEST
          </p>

          <h2 id="sos-title" style={{ margin: '6px 0' }}>
            Request emergency assistance
          </h2>

          <p style={{ margin: 0, color: '#667085' }}>
            Your GPS location will be shared with authorized
            administrators after confirmation.
          </p>
        </div>

        <button
          type="button"
          onClick={sendSOS}
          disabled={busy}
          style={{
            background: busy ? '#999' : '#c62828',
            color: 'white',
            border: 0,
            borderRadius: 10,
            padding: '13px 22px',
            fontWeight: 800,
            cursor: busy ? 'not-allowed' : 'pointer'
          }}
        >
          {busy ? 'Submitting SOS...' : '🆘 SEND SOS'}
        </button>
      </div>

      <label
        htmlFor="sos-notes"
        style={{ display: 'block', marginTop: 14, fontWeight: 600 }}
      >
        Additional information (optional)
      </label>

      <textarea
        id="sos-notes"
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        maxLength={500}
        rows={3}
        placeholder="Briefly describe the emergency..."
        disabled={busy}
        style={{
          width: '100%',
          marginTop: 6,
          padding: 10,
          borderRadius: 8,
          border: '1px solid #d0d5dd',
          boxSizing: 'border-box'
        }}
      />

      <p style={{ fontSize: 12, color: '#667085', textAlign: 'right' }}>
        {notes.length}/500 characters
      </p>

      {locationAccuracy !== null && (
        <p style={{ color: '#475467', fontSize: 13 }}>
          GPS accuracy: approximately {Math.round(locationAccuracy)} metres.
        </p>
      )}

      {message && (
        <p role="status" style={{ color: '#067647' }}>
          ✅ {message}
        </p>
      )}

      {error && (
        <p role="alert" style={{ color: '#b42318' }}>
          ⚠️ {error}
        </p>
      )}

      <div style={{ marginTop: 18 }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 10
          }}
        >
          <strong>My recent emergency requests</strong>

          <button
            type="button"
            onClick={loadRequests}
            disabled={loadingHistory}
          >
            {loadingHistory ? 'Refreshing...' : '↻ Refresh'}
          </button>
        </div>

        {loadingHistory && requests.length === 0 && (
          <p>Loading emergency history...</p>
        )}

        {!loadingHistory && requests.length === 0 && (
          <p style={{ color: '#667085' }}>
            No SOS requests submitted.
          </p>
        )}

        {requests.slice(0, 5).map((item) => (
          <div
            key={item._id}
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 10,
              padding: '12px 0',
              borderBottom: '1px solid #eee'
            }}
          >
            <div>
              <strong>
                {new Date(item.createdAt).toLocaleString()}
              </strong>

              <p style={{ margin: '4px 0', fontSize: 12, color: '#667085' }}>
                GPS: {item.location?.latitude?.toFixed(5) ?? 'N/A'},
                {' '}
                {item.location?.longitude?.toFixed(5) ?? 'N/A'}
              </p>
            </div>

            <span
              style={{
                ...statusStyles[item.status],
                padding: '5px 10px',
                borderRadius: 20,
                fontSize: 12,
                fontWeight: 700
              }}
            >
              {(item.status || 'unknown').toUpperCase()}
            </span>
          </div>
        ))}
      </div>

      <p style={{
        color: '#b42318',
        fontSize: 12,
        marginBottom: 0,
        marginTop: 18
      }}>
        IMPORTANT: This academic demonstration does not dispatch an
        ambulance or contact emergency services. In a real emergency
        in India, call 112.
      </p>

    </section>
  );
}