import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Plus, Search, RefreshCw, Package, Truck, PackageCheck, PackageOpen, AlertCircle, CheckCircle2, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api, statusLabels } from '../lib/api';
import ParcelCard from '../components/ParcelCard';
import Footer from '../components/Footer';
import ParcelLoading from '../components/ParcelLoading';

function CancelDialog({ parcel, onClose, onConfirm }) {
  const ref = useRef(null);
  useEffect(() => { ref.current.showModal(); }, []);
  return <dialog ref={ref} className="modal" onCancel={onClose} aria-labelledby="cancel-title">
    <h2 id="cancel-title">Cancel this booking?</h2>
    <p className="muted">Your parcel to {parcel.destinationCity} will be cancelled. This cannot be undone.</p>
    <div className="modal-actions"><button autoFocus className="button secondary" onClick={onClose}>Keep booking</button><button className="button danger" onClick={onConfirm}>Cancel booking</button></div>
  </dialog>;
}

export default function MyParcelsPage() {
  const { token, role, logout } = useAuth();
  const navigate = useNavigate();
  const [parcels, setParcels] = useState([]), [loading, setLoading] = useState(true), [error, setError] = useState('');
  const [filter, setFilter] = useState('all'), [query, setQuery] = useState(''), [busy, setBusy] = useState('');
  const [reload, setReload] = useState(0), [notice, setNotice] = useState(''), [cancelTarget, setCancelTarget] = useState(null);

  useEffect(() => {
    if (role !== 'customer') return;
    const controller = new AbortController();
    setLoading(true); setError('');
    api('/parcels/my', { token, signal: controller.signal })
      .then(data => setParcels(data.parcels))
      .catch(e => {
        if (e.name === 'AbortError') return;
        if (e.status === 401) { logout(); navigate('/', { replace: true }); }
        else setError('Unable to load your parcels. Please try again.');
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [token, role, reload]);

  if (role === 'agent' || role === 'admin') return <Navigate to={role === 'admin' ? '/admin' : '/agent'} replace/>;

  async function cancelParcel() {
    const parcel = cancelTarget;
    setCancelTarget(null); setBusy(parcel.trackingId); setError(''); setNotice('');
    try {
      const data = await api(`/parcels/${parcel._id}/cancel`, { token, method: 'PATCH' });
      setParcels(items => items.map(p => p._id === data.parcel._id ? data.parcel : p));
      setNotice(`Booking to ${data.parcel.destinationCity} cancelled.`);
    } catch (e) {
      if (e.status === 401) { logout(); navigate('/'); } else setError(e.message);
    } finally { setBusy(''); }
  }

  const filtered = parcels.filter(p => (filter === 'all' || (filter === 'active' ? !['delivered', 'cancelled'].includes(p.status) : p.status === filter)) && `${p.trackingId} ${p.destinationCity}`.toLowerCase().includes(query.toLowerCase()));
  const active = parcels.filter(p => !['delivered', 'cancelled'].includes(p.status)).length;

  return <main className="page">
    <div className="page-heading"><div><h1>My parcels</h1></div><Link className="button primary" to="/book"><Plus size={18} aria-hidden="true"/>Book a parcel</Link></div>
    <div className="shipment-tabs" role="group" aria-label="Quick parcel filters">{[['all',Package,'All parcels',parcels.length],['active',Truck,'Active',active],['delivered',PackageCheck,'Delivered',parcels.filter(p=>p.status==='delivered').length]].map(([value,Icon,label,count])=><button key={value} type="button" aria-pressed={filter===value} onClick={()=>setFilter(value)}><Icon size={18} strokeWidth={1.7} aria-hidden="true"/><span>{label}</span><strong>{loading?'…':count}</strong></button>)}</div>
    <section aria-label="Shipments">
      <h2 className="sr-only">Shipments</h2>
      <div className="toolbar"><div className="search"><Search size={17} aria-hidden="true"/><input aria-label="Search parcels" value={query} onChange={e => setQuery(e.target.value)} placeholder="Search destination or tracking ID"/>{query&&<button type="button" className="search-clear" onClick={()=>setQuery('')} aria-label="Clear search" title="Clear search"><X size={16} aria-hidden="true"/></button>}</div><div className="filter"><label htmlFor="status-filter">Status</label><select id="status-filter" value={filter} onChange={e => setFilter(e.target.value)}><option value="all">All statuses</option><option value="active">Active</option>{Object.entries(statusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></div><button className="icon-button refresh" onClick={() => setReload(n => n + 1)} disabled={loading} title="Refresh parcels" aria-label="Refresh parcels"><RefreshCw size={17} aria-hidden="true"/></button></div>
      {error && <div className="alert error" role="alert"><AlertCircle size={19} aria-hidden="true"/><span>{error}</span><button className="text-button" onClick={() => setReload(n => n + 1)}>Try again</button></div>}
      {notice && <div className="alert success" role="status"><CheckCircle2 size={19} aria-hidden="true"/><span>{notice}</span><button className="icon-button" aria-label="Dismiss notification" onClick={()=>setNotice('')}><X size={16} aria-hidden="true"/></button></div>}
      {loading ? <ParcelLoading/> : filtered.length ? <><div className="parcel-grid">{filtered.map(p => <ParcelCard key={p._id} {...p} busy={busy === p.trackingId} onCancel={trackingId => setCancelTarget(parcels.find(item => item.trackingId === trackingId))}/>)}</div><p className="results-note">{filtered.length} of {parcels.length} parcels</p></> : !error && <div className="empty visual-empty"><span className="empty-symbol"><PackageOpen size={42} strokeWidth={1.3} aria-hidden="true"/></span><h2>{parcels.length ? 'No matching parcels' : 'Book your first parcel'}</h2><p className="muted">{parcels.length ? 'Try another search or clear your filters.' : 'Choose a hub. Add your parcel. Review and book.'}</p>{parcels.length?<button className="button secondary" onClick={()=>{setFilter('all');setQuery('');}}>Clear filters</button>:<Link to="/book" className="button primary"><Plus size={17} aria-hidden="true"/>Book a parcel</Link>}</div>}
    </section>
    <Footer/>
    {cancelTarget && <CancelDialog parcel={cancelTarget} onClose={() => setCancelTarget(null)} onConfirm={cancelParcel}/>}
  </main>;
}
