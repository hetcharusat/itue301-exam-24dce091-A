import { useId, useState } from 'react';
import { Building2, MapPin, Check, ChevronDown, Route } from 'lucide-react';

export default function RouteComposer({ hubs, originHubId, destinationCity, onOriginChange, onDestinationChange, loading = false, compact = false }) {
  const [pickerOpen, setPickerOpen] = useState(!originHubId);
  const listId = useId();
  const origin = hubs.find(hub => hub._id === originHubId);
  const options = ['Mumbai', 'Delhi', 'Bengaluru', 'Pune'];
  return <div className={`route-composer ${compact ? 'route-composer-edit' : ''}`}>
    <div className="route-canvas">
      <div className={`route-endpoint ${origin ? 'has-value' : ''}`}><span className="route-endpoint-icon"><Building2 size={25} strokeWidth={1.6} aria-hidden="true"/></span><span className="endpoint-label">From</span><button type="button" className="origin-selector" aria-expanded={pickerOpen} aria-controls={listId} onClick={() => setPickerOpen(!pickerOpen)} disabled={loading}><strong>{origin?.city || 'Choose a hub'}</strong><span>{origin?.name || 'Collection point'}</span><ChevronDown size={17} aria-hidden="true"/></button></div>
      <span className="route-connection" aria-hidden="true"><svg viewBox="0 0 70 50" fill="none"><path d="M3 25h58m-9-8 9 8-9 8"/></svg><Route size={17}/></span>
      <label className={`route-endpoint route-destination ${destinationCity.trim() ? 'has-value' : ''}`}><span className="route-endpoint-icon"><MapPin size={25} strokeWidth={1.6} aria-hidden="true"/></span><span className="endpoint-label">To</span><input aria-label="Destination city" value={destinationCity} onChange={event => onDestinationChange(event.target.value)} required maxLength={100} pattern=".*\S.*" placeholder="Which city?" autoComplete="address-level2"/><span className="destination-caption">Destination city</span></label>
    </div>
    <div id={listId} className={`route-picker ${pickerOpen ? 'is-open' : ''}`}><div><fieldset><legend className="sr-only">Origin hub</legend>{loading ? <p className="muted">Loading collection hubs…</p> : hubs.map(hub => <label key={hub._id} className={`route-hub-option ${originHubId === hub._id ? 'selected' : ''} ${!hub.isOperational ? 'disabled' : ''}`}><input type="radio" name={`${listId}-origin`} value={hub._id} checked={originHubId === hub._id} disabled={!hub.isOperational} onChange={() => { onOriginChange(hub._id); setPickerOpen(false); }}/><Building2 size={17} aria-hidden="true"/><span><strong>{hub.city}</strong><small>{hub.name}</small></span>{!hub.isOperational ? <small>Unavailable</small> : originHubId === hub._id ? <Check size={17} aria-hidden="true"/> : null}</label>)}</fieldset></div></div>
    <div className="destination-suggestions"><span>Quick pick</span>{options.map(city => <button key={city} type="button" aria-pressed={destinationCity.toLowerCase().trim() === city.toLowerCase()} onClick={() => onDestinationChange(city)}>{city}</button>)}</div>
  </div>;
}
