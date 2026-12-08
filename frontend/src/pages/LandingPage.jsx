import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Building2, MapPin, Package, Weight, Truck, Zap, ClipboardCheck, Route, MapPinned, PackageCheck, AlertCircle } from 'lucide-react';
import { api, chargeFor, money } from '../lib/api';
import { saveBookingDraft } from '../lib/bookingDraft';
import { useAuth } from '../context/AuthContext';
import Footer from '../components/Footer';
import ChoiceList from '../components/ChoiceList';
import WeightControl from '../components/WeightControl';
import ChargeValue from '../components/ChargeValue';

export default function LandingPage() {
  const [hubs, setHubs] = useState([]), [originHubId, setOriginHubId] = useState(''), [destinationCity, setDestinationCity] = useState('');
  const [weightKg, setWeightKg] = useState('2'), [serviceType, setServiceType] = useState('standard');
  const [loading, setLoading] = useState(true), [error, setError] = useState(''), [reload, setReload] = useState(0);
  const { role } = useAuth();
  const navigate = useNavigate();
  useEffect(() => {
    const controller = new AbortController(); setLoading(true); setError('');
    api('/hubs', { signal: controller.signal }).then(data => {
      setHubs(data.hubs); setOriginHubId(current => current || data.hubs.find(h => h.isOperational)?._id || '');
    }).catch(e => { if (e.name !== 'AbortError') setError('Collection hubs are unavailable. Please retry.'); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [reload]);
  const origin = hubs.find(h => h._id === originHubId);
  const validWeight = Number(weightKg) >= .1 && Number(weightKg) <= 30;
  const estimate = chargeFor(weightKg, serviceType);
  function startBooking(event) {
    event.preventDefault();
    if (!origin?.isOperational || !validWeight || !destinationCity.trim()) return;
    saveBookingDraft({ originHubId, destinationCity: destinationCity.trim(), weightKg: Number(weightKg), serviceType });
    navigate('/book');
  }
  return <main className="landing-page">
    <section className="landing-intro"><h1>Choose a route.</h1><p>Set the destination.<br/>See the charge before you book.</p></section>
    <form className="route-board" onSubmit={startBooking}>
      <div className="route-board-heading"><span><Package size={18} aria-hidden="true"/>Parcel booking</span><span>Review before confirmation</span></div>
      <div className="landing-route">
        <div className="board-endpoint"><label htmlFor="landing-origin"><Building2 size={17} aria-hidden="true"/>Send from</label><ChoiceList id="landing-origin" label="Send from" value={originHubId} disabled={loading} options={hubs.map(h=>({value:h._id,label:h.city,note:h.isOperational?h.name:'Unavailable',disabled:!h.isOperational}))} onChange={setOriginHubId}/><small>{origin?.name || 'Choose a collection hub'}</small></div>
        <span className="board-route-join" aria-hidden="true"><Route size={26} strokeWidth={1.4}/></span>
        <div className="board-endpoint"><label htmlFor="landing-destination"><MapPin size={17} aria-hidden="true"/>Send to</label><input id="landing-destination" value={destinationCity} onChange={e => setDestinationCity(e.target.value)} placeholder="Which city?" required maxLength={100} pattern=".*\S.*" autoComplete="address-level2"/><small>Destination city</small></div>
      </div>
      <div className="board-parcel-row">
        <div className="board-detail"><span><Weight size={17} aria-hidden="true"/>Weight</span><WeightControl value={weightKg} onChange={setWeightKg}/></div>
        <div className="board-detail"><span>{serviceType === 'express' ? <Zap size={17} aria-hidden="true"/> : <Truck size={17} aria-hidden="true"/>}Service</span><ChoiceList label="Service" value={serviceType} options={[{value:'standard',label:'Standard',note:'Regular service'},{value:'express',label:'Express',note:'1.5× standard rate'}]} onChange={setServiceType}/></div>
        <div className="board-detail board-quote" aria-live="polite"><span>Estimated charge</span><ChargeValue value={estimate} valid={validWeight}/></div>
        <button className="board-book" disabled={loading || !origin?.isOperational || !validWeight}><ClipboardCheck size={23} aria-hidden="true"/><span>Review booking</span></button>
      </div>
      <div className="board-foot"><span>₹50 base + ₹20/kg · express × 1.5</span><span>0.1–30 kg</span></div>
    </form>
    {error && <div className="alert error" role="alert"><AlertCircle size={18} aria-hidden="true"/><span>{error}</span><button className="text-button" onClick={() => setReload(n => n + 1)}>Retry</button></div>}
    {role && role !== 'customer' && <p className="landing-account-note">Booking uses a customer account. <Link to={role === 'admin' ? '/admin' : '/agent'}>Open your workspace</Link></p>}
    <section className="landing-below landing-essentials"><div><h2>Follow each delivery stage.</h2><ol className="landing-stage-guide" aria-label="Delivery stages">{[[Package,'Booked'],[Truck,'In transit'],[MapPinned,'Out for delivery'],[PackageCheck,'Delivered']].map(([Icon,label])=><li key={label}><Icon size={22} strokeWidth={1.5} aria-hidden="true"/><span>{label}</span></li>)}</ol><Link className="text-button" to="/my-parcels">Find my parcels</Link></div></section>
    <Footer/>
  </main>;
}
