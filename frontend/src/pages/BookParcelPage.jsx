import { useEffect, useRef, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { MapPin, Building2, Package, Weight, Truck, Zap, Check, Pencil, ClipboardCheck, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api, chargeFor, money } from '../lib/api';
import Footer from '../components/Footer';
import BookingReceipt from '../components/BookingReceipt';
import BrandPhoto from '../components/BrandPhoto';
import BookingSteps from '../components/BookingSteps';
import RouteComposer from '../components/RouteComposer';
import useBookingMorph from '../hooks/useBookingMorph';
import { readBookingDraft, saveBookingDraft, clearBookingDraft } from '../lib/bookingDraft';
import WeightControl from '../components/WeightControl';
import ChargeValue from '../components/ChargeValue';
import ChoiceList from '../components/ChoiceList';

export default function BookParcelPage() {
  const { token, role, logout } = useAuth();
  const navigate = useNavigate();
  const [draft] = useState(readBookingDraft);
  const [hubs, setHubs] = useState([]), [originHubId, setOriginHubId] = useState(draft?.originHubId || '');
  const [destinationCity, setDestinationCity] = useState(draft?.destinationCity || ''), [weightKg, setWeightKg] = useState(draft ? String(draft.weightKg) : ''), [serviceType, setServiceType] = useState(draft?.serviceType || 'standard');
  const [loading, setLoading] = useState(true), [busy, setBusy] = useState(false), [error, setError] = useState('');
  const [booked, setBooked] = useState(null), [reload, setReload] = useState(0), [step, setStep] = useState(draft ? 2 : 0);
  const stepTitle = useRef(null);
  const stepPanel = useRef(null);
  const morph = useBookingMorph();
  const [editingRoute, setEditingRoute] = useState(false);
  const [routeDraft, setRouteDraft] = useState({ originHubId: '', destinationCity: '' });

  useEffect(() => {
    const c = new AbortController(); setLoading(true); setError('');
    api('/hubs', { signal: c.signal }).then(data => { setHubs(data.hubs); if (draft && !data.hubs.some(h => h._id === draft.originHubId && h.isOperational)) { setStep(0); setError('Choose an available collection hub for this route.'); } })
      .catch(e => { if (e.name !== 'AbortError') setError('Unable to load collection hubs. Please retry.'); })
      .finally(() => { if (!c.signal.aborted) setLoading(false); });
    return () => c.abort();
  }, [reload]);
  useEffect(() => { if (step > 0) stepTitle.current?.focus({ preventScroll: true }); }, [step]);

  if (role === 'agent' || role === 'admin') return <Navigate to={role === 'admin' ? '/admin' : '/agent'} replace/>;
  const origin = hubs.find(h => h._id === originHubId);
  const estimate = chargeFor(weightKg, serviceType);
  const validWeight = Number(weightKg) >= 0.1 && Number(weightKg) <= 30;
  const routeReady = Boolean(origin?.isOperational && destinationCity.trim());

  function changeStep(next) {
    if (next === 2 && routeReady && validWeight) saveBookingDraft({ originHubId, destinationCity: destinationCity.trim(), weightKg: Number(weightKg), serviceType });
    if (!busy) morph(() => { setError(''); setEditingRoute(false); setStep(next); }, { backwards: next < step, element: stepPanel.current });
  }
  function editRoute() {
    morph(() => { setRouteDraft({ originHubId, destinationCity }); setEditingRoute(true); }, { backwards: true, element: stepPanel.current });
  }
  const draftReady = Boolean(hubs.find(h => h._id === routeDraft.originHubId)?.isOperational && routeDraft.destinationCity.trim());
  function saveRoute() {
    if (draftReady) saveBookingDraft({ originHubId: routeDraft.originHubId, destinationCity: routeDraft.destinationCity.trim(), weightKg: Number(weightKg), serviceType });
    if (draftReady) morph(() => { setOriginHubId(routeDraft.originHubId); setDestinationCity(routeDraft.destinationCity.trim()); setEditingRoute(false); }, { element: stepPanel.current });
  }
  async function submit(e) {
    e.preventDefault();
    if (editingRoute) { saveRoute(); return; }
    if (step === 0) { if (routeReady) changeStep(1); return; }
    if (step === 1) { if (validWeight) changeStep(2); return; }
    if (!routeReady || !validWeight || busy) return;
    setBusy(true); setError('');
    try {
      const data = await api('/parcels', { token, method: 'POST', body: { originHubId, destinationCity: destinationCity.trim(), weightKg: Number(weightKg), serviceType } });
      setBooked(data.parcel);
      clearBookingDraft();
    } catch (e) { if (e.status === 401) { logout(); navigate('/'); } else setError(e.message); }
    finally { setBusy(false); }
  }
  if (booked) return <main className="page"><BookingReceipt parcel={booked} onBookAnother={() => { setBooked(null); setDestinationCity(''); setWeightKg(''); setServiceType('standard'); setStep(0); }}/><Footer/></main>;

  return <main className="page booking-page">
    <div className="page-heading"><div><h1>Book a parcel</h1></div><span className="step-count">Step {step + 1} of 3</span></div>
    <BookingSteps step={step} onChange={changeStep}/>
    <form className="booking-layout guided-booking" onSubmit={submit}>
      <div className="booking-form guided-form">
        <div className="guided-step morphing-step" key={step} ref={stepPanel} style={{viewTransitionName:'booking-step-panel'}}>
          {step === 0 && <>
            <h2 ref={stepTitle} tabIndex={-1}><MapPin size={21} aria-hidden="true"/>Where is it going?</h2>
            <div className="route-morph-surface" style={{viewTransitionName:'booking-route'}}><RouteComposer hubs={hubs} originHubId={originHubId} destinationCity={destinationCity} onOriginChange={setOriginHubId} onDestinationChange={setDestinationCity} loading={loading}/></div>
            {!loading && !hubs.some(h => h.isOperational) && !error && <p className="muted">No collection hub is available right now.</p>}
          </>}
          {step === 1 && <>
            <h2 ref={stepTitle} tabIndex={-1}><Package size={21} aria-hidden="true"/>What are you sending?</h2>
            <div className="weight-field"><label>Parcel weight</label><WeightControl value={weightKg} onChange={setWeightKg}/><small>0.1 to 30 kg</small></div>
            <div className="weight-presets" aria-label="Quick weight choices">{[0.5, 1, 2, 5].map(weight => <button key={weight} type="button" aria-pressed={Number(weightKg) === weight} onClick={() => setWeightKg(String(weight))}>{weight} kg</button>)}</div>
            <fieldset className="guided-service service-list-field"><legend>Choose a service</legend><ChoiceList label="Service" value={serviceType} onChange={setServiceType} options={[{value:'standard',label:'Standard',note:`Regular service · ${validWeight?money(chargeFor(weightKg,'standard')):'Add weight'}`},{value:'express',label:'Express',note:`1.5× standard rate · ${validWeight?money(chargeFor(weightKg,'express')):'Add weight'}`}]}/></fieldset>
          </>}
          {step === 2 && <>
            <h2 ref={stepTitle} tabIndex={-1}><ClipboardCheck size={21} aria-hidden="true"/>Review your booking</h2>
            <section className="review-ticket" aria-label="Booking ticket preview">
            <header className="review-ticket-header"><span><Package size={21} aria-hidden="true"/>Your parcel ticket</span><span className="ticket-draft">Not booked yet</span></header>
            <div className={`route-morph-surface ${editingRoute ? 'editing' : ''}`} style={{viewTransitionName:'booking-route'}}>
              {editingRoute ? <><RouteComposer compact hubs={hubs} originHubId={routeDraft.originHubId} destinationCity={routeDraft.destinationCity} onOriginChange={value=>setRouteDraft(draft=>({...draft,originHubId:value}))} onDestinationChange={value=>setRouteDraft(draft=>({...draft,destinationCity:value}))}/><div className="route-editor-actions"><button type="button" className="button secondary" onClick={()=>morph(()=>setEditingRoute(false),{element:stepPanel.current})}>Cancel edit</button><button type="button" className="button primary" disabled={!draftReady} onClick={saveRoute}><Check size={16} aria-hidden="true"/>Save route</button></div></> : <><div className="review-route"><div><span><Building2 size={16} aria-hidden="true"/>From</span><strong>{origin?.city}</strong><small>{origin?.name}</small></div><span className="review-route-line" aria-hidden="true"/><div><span><MapPin size={16} aria-hidden="true"/>To</span><strong>{destinationCity.trim()}</strong><small>Destination city</small></div></div><button type="button" className="button secondary edit-route-button" onClick={editRoute}><Pencil size={15} aria-hidden="true"/>Edit route</button></>}
            </div>
            <div className="ticket-parcel-section"><dl className="review-parcel"><div><dt><Weight size={18} aria-hidden="true"/>Weight</dt><dd>{weightKg} kg</dd></div><div><dt>{serviceType === 'express' ? <Zap size={18} aria-hidden="true"/> : <Truck size={18} aria-hidden="true"/>}Service</dt><dd>{serviceType === 'express' ? 'Express' : 'Standard'}</dd></div></dl>
            <button type="button" className="text-button edit-link" onClick={() => changeStep(1)}><Pencil size={14} aria-hidden="true"/>Edit parcel</button></div>
            </section>
          </>}
        </div>
        {error && <div className="alert error" role="alert"><AlertCircle size={18} aria-hidden="true"/><span>{error}</span>{!hubs.length && <button type="button" className="text-button" onClick={() => setReload(n => n + 1)}>Retry</button>}</div>}
        <div className="booking-navigation">{step > 0 && <button type="button" className="button secondary" onClick={() => changeStep(step - 1)} disabled={busy}>Back</button>}
          <button className="button primary" disabled={busy || loading || editingRoute || (step === 0 && !routeReady) || (step > 0 && !validWeight) || (step === 2 && !routeReady)} aria-busy={busy}>
            {busy ? <span className="busy-mark" aria-hidden="true"/> : step === 0 ? <Package size={17} aria-hidden="true"/> : <ClipboardCheck size={17} aria-hidden="true"/>}
            {busy ? 'Booking…' : step < 2 ? 'Next step' : `Confirm booking · ${money(estimate)}`}
          </button>
        </div>
      </div>
      <aside className="booking-aside"><BrandPhoto compact/><div className="estimate parcel-estimate">
        <header className="estimate-heading"><h2>Your parcel</h2><span className={`estimate-service ${serviceType}`}>{serviceType === 'express' ? <Zap size={14} aria-hidden="true"/> : <Truck size={14} aria-hidden="true"/>}{serviceType === 'express' ? 'Express' : 'Standard'}</span></header>
        <div className="summary-route"><span><Building2 size={16} aria-hidden="true"/><span><small>From</small>{origin?.city || 'Collection hub'}</span></span><span><MapPin size={16} aria-hidden="true"/><span><small>To</small>{destinationCity.trim() || 'Destination'}</span></span></div>
        <div className="estimate-breakdown"><div className="summary-row"><span>Base charge</span><strong>₹50</strong></div><div className="summary-row"><span>Weight <small>₹20 / kg</small></span><strong>{validWeight ? money(20 * Number(weightKg)) : 'Add weight'}</strong></div>{serviceType === 'express' && <div className="summary-row express-charge"><span>Express upgrade <small>1.5× standard</small></span><strong>{validWeight ? `+${money(estimate - chargeFor(weightKg, 'standard'))}` : 'Add weight'}</strong></div>}</div>
        <div className="estimate-total" aria-live="polite"><span>Estimated charge</span><ChargeValue value={estimate} valid={validWeight}/></div>
      </div></aside>
    </form><Footer/>
  </main>;
}
