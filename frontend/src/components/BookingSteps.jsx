import { MapPin, Package, ClipboardCheck, Check } from 'lucide-react';
const STEPS = [{ label: 'Route', Icon: MapPin }, { label: 'Parcel', Icon: Package }, { label: 'Review', Icon: ClipboardCheck }];
export default function BookingSteps({ step, onChange }) {
  return <ol className="booking-steps morphing-steps" style={{'--booking-step':step}} aria-label="Booking steps">{STEPS.map(({ label, Icon }, index) => {
    const content = <><span className="booking-step-icon">{index < step ? <Check size={19} aria-hidden="true"/> : <Icon size={19} aria-hidden="true"/>}</span><span>{label}</span></>;
    return <li key={label} className={index === step ? 'current' : index < step ? 'finished' : ''} aria-current={index === step ? 'step' : undefined}>{index < step ? <button type="button" onClick={() => onChange(index)} aria-label={`Edit ${label.toLowerCase()}`}>{content}</button> : <span>{content}</span>}</li>;
  })}</ol>;
}
