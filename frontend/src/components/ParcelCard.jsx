import { useId, useState, useEffect, useRef } from 'react';
import { ChevronDown, Weight, MapPin, Route, Copy, Check, Building2, Zap, Package } from 'lucide-react';
import { money, statusLabels } from '../lib/api';
import DeliveryStages, { DELIVERY_ICONS } from './DeliveryStages';
export const statusColors = { booked: 'blue', 'in-transit': 'orange', 'out-for-delivery': 'purple', delivered: 'green', cancelled: 'grey' };
export default function ParcelCard({ trackingId, destinationCity, weightKg, serviceType, status, charge, onCancel, originHubId, createdAt, busy, children }) {
  const [expanded, setExpanded] = useState(false);
  const [copyMessage,setCopyMessage]=useState('');
  const previousStatus=useRef(status);
  const [statusUpdated,setStatusUpdated]=useState(false);
  useEffect(()=>{if(previousStatus.current===status)return;previousStatus.current=status;setStatusUpdated(true);const timer=setTimeout(()=>setStatusUpdated(false),4500);return()=>clearTimeout(timer);},[status]);
  useEffect(()=>{if(!copyMessage)return;const timer=setTimeout(()=>setCopyMessage(''),1800);return()=>clearTimeout(timer);},[copyMessage]);
  async function copyId(){try{await navigator.clipboard.writeText(trackingId);setCopyMessage('Copied');}catch{setCopyMessage('Copy unavailable');}}
  const detailsId = useId();
  const StatusIcon = DELIVERY_ICONS[status] || DELIVERY_ICONS.booked;
  return <article className={`parcel-card parcel-record ${expanded?'tracking-open':''} ${statusUpdated?'status-updated':''}`} data-parcel-status={status}>
    {statusUpdated&&<span className="sr-only" role="status">Status updated to {statusLabels[status]}</span>}
    <div className="parcel-destination"><span className={`parcel-state-icon ${statusColors[status] || 'grey'}`}><StatusIcon size={22} strokeWidth={1.7} aria-hidden="true"/></span><div><div className="parcel-city-pair"><div><span className="route-field-label">From</span><strong>{originHubId?.city || 'Origin hub'}</strong></div><Route size={16} aria-hidden="true"/><div><span className="route-field-label">To</span><h3>{destinationCity}</h3></div></div><span className={`badge ${statusColors[status] || 'grey'}`}>{statusLabels[status] || status}</span></div></div>
    <div className="parcel-identifiers"><span className="detail-caption">Tracking ID</span><span className="tracking-copy"><span className="tracking-id">{trackingId}</span><button type="button" onClick={copyId} className="copy-id-button" aria-label={`Copy tracking ID ${trackingId}`} title={copyMessage||'Copy tracking ID'}>{copyMessage==='Copied'?<Check size={13} aria-hidden="true"/>:<Copy size={13} aria-hidden="true"/>}</button>{copyMessage&&<span className="copy-id-tooltip" role="status">{copyMessage}</span>}</span><span className="parcel-origin"><Building2 size={13} aria-hidden="true"/>{originHubId?.name || 'Collection hub'}</span></div>
    <div className="parcel-facts"><span className="parcel-weight"><Weight size={15} aria-hidden="true"/><span><small>Weight</small>{weightKg} kg</span></span><span className="parcel-service">{serviceType==='express'?<Zap size={15} aria-hidden="true"/>:<Package size={15} aria-hidden="true"/>}<span><small>Service</small>{serviceType === 'express' ? <span className="express">EXPRESS</span> : 'Standard'}</span></span><strong><small>Charge</small>{money(charge)}</strong></div>
    <div className="parcel-actions"><time dateTime={createdAt}>{createdAt ? new Date(createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Booked'}</time><div className="parcel-action-links"><button className="button secondary track-toggle" aria-expanded={expanded} aria-controls={detailsId} aria-label={`${expanded ? 'Hide' : 'View'} tracking for ${trackingId}`} onClick={() => setExpanded(!expanded)}><Route size={15} aria-hidden="true"/>Track<ChevronDown size={14} aria-hidden="true"/></button>{status === 'booked' && onCancel && <button className="text-button cancel" disabled={busy} onClick={() => onCancel(trackingId)}>{busy ? 'Cancelling…' : 'Cancel'}</button>}{children}</div></div>
    <div id={detailsId} className={`tracking-disclosure ${expanded ? 'is-open' : ''}`}><div><section className="tracking-content" aria-label={`Delivery stages for ${trackingId}`}>
      <div className="tracking-heading"><strong>{originHubId?.city || 'Origin hub'} to {destinationCity}</strong><span className={`badge ${statusColors[status]||'grey'}`}>{statusLabels[status]}</span></div>
      <DeliveryStages status={status}/>
    </section></div></div>
  </article>;
}
