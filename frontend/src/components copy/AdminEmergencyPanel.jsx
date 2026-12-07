import React, { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../services/api';

export default function AdminEmergencyPanel() {
  const [items, setItems] = useState([]);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState('');
  const load = useCallback(async () => { try { const data = await apiRequest('/emergencies'); setItems(data.emergencies || []); setError(''); } catch (e) { setError(e.message); } }, []);
  useEffect(() => { load(); const timer = window.setInterval(load, 10000); return () => window.clearInterval(timer); }, [load]);
  const update = async (id, status) => { try { setBusyId(id); await apiRequest(`/emergencies/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }); await load(); } catch (e) { setError(e.message); } finally { setBusyId(''); } };
  return <section style={{ margin: '22px 0', padding: 20, background: '#fff', border: '1px solid #e4e7ec', borderRadius: 14 }}>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}><div><h2 style={{ margin: 0 }}>Emergency Control Center</h2><p style={{ color: '#667085', margin: '5px 0' }}>Incoming patient SOS requests. Auto-refreshes every 10 seconds.</p></div><button onClick={load}>Refresh</button></div>
    {error && <p role="alert" style={{ color: '#b42318' }}>{error}</p>}
    {items.length === 0 ? <p>No emergency requests received.</p> : <div style={{ overflowX: 'auto' }}><table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 700 }}><thead><tr>{['Patient','Phone','Received','GPS location','Status','Actions'].map(x => <th key={x} style={{ textAlign: 'left', padding: 10, borderBottom: '1px solid #ddd' }}>{x}</th>)}</tr></thead><tbody>{items.map(item => { const lat = item.location?.latitude; const lon = item.location?.longitude; const closed = ['resolved','cancelled'].includes(item.status); return <tr key={item._id}><td style={{ padding: 10 }}>{item.patient?.name || item.patientName}</td><td style={{ padding: 10 }}>{item.patient?.phone || item.patientPhone || '—'}</td><td style={{ padding: 10 }}>{new Date(item.createdAt).toLocaleString()}</td><td style={{ padding: 10 }}>{Number.isFinite(lat) && Number.isFinite(lon) ? <a href={`https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=16/${lat}/${lon}`} target="_blank" rel="noreferrer">View map</a> : 'Unavailable'}<small style={{ display: 'block' }}>±{Math.round(item.location?.accuracyMeters || 0)} m</small></td><td style={{ padding: 10 }}>{item.status}</td><td style={{ padding: 10 }}>{!closed && <><button disabled={busyId === item._id} onClick={() => update(item._id, 'acknowledged')}>Acknowledge</button> <button disabled={busyId === item._id} onClick={() => update(item._id, 'resolved')}>Resolve</button> <button disabled={busyId === item._id} onClick={() => update(item._id, 'cancelled')}>Cancel</button></>}</td></tr>; })}</tbody></table></div>}
    <p style={{ color: '#b42318', fontSize: 12 }}>Demo control panel only. Acknowledging a request does not mean an ambulance has been dispatched.</p>
  </section>;
}
