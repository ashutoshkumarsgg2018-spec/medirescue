import React, { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../services/api';

const panel = { margin: '18px 0', padding: '20px', border: '1px solid #f1c5c5', borderRadius: '16px', background: '#fffafa' };

export default function EmergencySOS() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [requests, setRequests] = useState([]);
  const [notes, setNotes] = useState('');

  const loadRequests = useCallback(async () => {
    try {
      const data = await apiRequest('/emergencies/my');
      setRequests(data.emergencies || []);
    } catch (err) { setError(err.message); }
  }, []);

  useEffect(() => { loadRequests(); }, [loadRequests]);

  const sendSOS = () => {
    setError(''); setMessage('');
    if (!window.confirm('Send an SOS emergency request with your current GPS location to the MediRescue admin panel? This does not contact 112.')) return;
    if (!navigator.geolocation) { setError('GPS is not supported by this browser. If this is a real emergency, call 112.'); return; }
    setBusy(true);
    navigator.geolocation.getCurrentPosition(async (position) => {
      try {
        const data = await apiRequest('/emergencies', { method: 'POST', body: JSON.stringify({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracyMeters: position.coords.accuracy,
          notes
        }) });
        setMessage(data.message || 'SOS request submitted.');
        setNotes('');
        await loadRequests();
      } catch (err) { setError(err.message); }
      finally { setBusy(false); }
    }, (geoError) => {
      setBusy(false);
      const reason = geoError.code === 1 ? 'Location permission was denied.' : geoError.code === 2 ? 'Your location is unavailable.' : 'GPS request timed out.';
      setError(`${reason} Enable location permission and try again. For a real emergency, call 112.`);
    }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 });
  };

  return <section style={panel} aria-labelledby="sos-title">
    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
      <div><p style={{ color: '#b42318', fontWeight: 800, margin: 0 }}>EMERGENCY REQUEST</p><h2 id="sos-title" style={{ margin: '6px 0' }}>Request emergency assistance</h2><p style={{ margin: 0, color: '#667085' }}>Your GPS location will be shared with the authorized admin/dispatcher after confirmation.</p></div>
      <button type="button" onClick={sendSOS} disabled={busy} style={{ background: '#c62828', color: 'white', border: 0, borderRadius: 10, padding: '13px 22px', fontWeight: 800, cursor: busy ? 'wait' : 'pointer' }}>{busy ? 'Getting GPS…' : '🆘 SEND SOS'}</button>
    </div>
    <label htmlFor="sos-notes" style={{ display: 'block', marginTop: 14, fontWeight: 600 }}>Additional information (optional)</label>
    <textarea id="sos-notes" value={notes} onChange={e => setNotes(e.target.value)} maxLength={500} rows={2} placeholder="Briefly describe the emergency" style={{ width: '100%', marginTop: 6, padding: 10, borderRadius: 8, border: '1px solid #d0d5dd', boxSizing: 'border-box' }} />
    {message && <p role="status" style={{ color: '#067647' }}>{message}</p>}{error && <p role="alert" style={{ color: '#b42318' }}>{error}</p>}
    <div style={{ marginTop: 14 }}><strong>My recent requests</strong><button type="button" onClick={loadRequests} style={{ marginLeft: 12 }}>Refresh</button>
      {requests.length === 0 ? <p style={{ color: '#667085' }}>No SOS requests submitted.</p> : requests.slice(0, 5).map(item => <div key={item._id} style={{ display: 'flex', justifyContent: 'space-between', gap: 10, padding: '9px 0', borderBottom: '1px solid #eee' }}><span>{new Date(item.createdAt).toLocaleString()}</span><strong>{item.status}</strong></div>)}
    </div>
    <p style={{ color: '#b42318', fontSize: 12, marginBottom: 0 }}>This academic demo does not dispatch an ambulance or contact emergency services. In a real emergency in India, call 112.</p>
  </section>;
}
