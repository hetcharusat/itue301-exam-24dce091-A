import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Copy, Check } from 'lucide-react';
import { money } from '../lib/api';
import DeliveryStages from './DeliveryStages';
export default function BookingReceipt({ parcel, onBookAnother }) {
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState('');
  async function copyTracking() {
    try { await navigator.clipboard.writeText(parcel.trackingId); setCopied(true); setCopyError(''); }
    catch { setCopyError('Copy unavailable. Select the tracking ID to copy it.'); }
  }
  return <section className="booking-success">
    <div className="receipt-confirmation" role="status"><svg viewBox="0 0 36 36" width="36" height="36" fill="none" aria-hidden="true"><circle cx="18" cy="18" r="16"/><path d="m10 18 5 5 11-11" pathLength="1"/></svg><span>Booking saved</span></div>
    <h1>Booking confirmed</h1><p className="muted">Keep the tracking ID below for delivery updates.</p>
    <div className="receipt-ticket"><div className="receipt-main"><div className="receipt-route"><div><span>From</span><strong>{parcel.originHubId?.city || 'Origin hub'}</strong></div><div><span>To</span><strong>{parcel.destinationCity}</strong></div></div><dl className="receipt-facts"><div><dt>Weight</dt><dd>{parcel.weightKg} kg</dd></div><div><dt>Service</dt><dd>{parcel.serviceType}</dd></div><div><dt>Charge</dt><dd>{money(parcel.charge)}</dd></div></dl></div>
      <div className="receipt-stub"><span>Tracking ID</span><strong className="tracking-id">{parcel.trackingId}</strong><button className="text-button" onClick={copyTracking}>{copied ? <Check size={15} aria-hidden="true"/> : <Copy size={15} aria-hidden="true"/>}{copied ? 'Copied' : 'Copy tracking ID'}</button><span className="receipt-feedback" aria-live="polite">{copyError || (copied ? 'Tracking ID copied.' : '')}</span></div>
    </div>
    <DeliveryStages status={parcel.status} compact/>
    <div className="success-actions"><Link className="button primary" to="/my-parcels">View my parcels</Link><button className="button secondary" onClick={onBookAnother}>Book another</button></div>
  </section>;
}
