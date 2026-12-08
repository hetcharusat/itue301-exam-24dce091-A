import { Package, Truck, MapPinned, PackageCheck, Check, Ban } from 'lucide-react';

export const DELIVERY_FLOW = ['booked', 'in-transit', 'out-for-delivery', 'delivered'];
export const DELIVERY_ICONS = { booked: Package, 'in-transit': Truck, 'out-for-delivery': MapPinned, delivered: PackageCheck, cancelled: Ban };
export const DELIVERY_LABELS = { booked: 'Booked', 'in-transit': 'In transit', 'out-for-delivery': 'Out for delivery', delivered: 'Delivered', cancelled: 'Cancelled' };

export default function DeliveryStages({ status, compact = false }) {
  const current = DELIVERY_FLOW.indexOf(status);
  if (status === 'cancelled') return <div className="cancelled-status"><Ban size={22} aria-hidden="true"/><span>Booking cancelled</span></div>;
  return <ol className={`visual-stages ${compact ? 'visual-stages-compact' : ''}`} aria-label="Delivery progress">{DELIVERY_FLOW.map((stage, index) => {
    const Icon = DELIVERY_ICONS[stage];
    return <li key={stage} className={`${index <= current ? 'reached' : ''} ${index === current ? 'current-stage' : ''}`} aria-current={index === current ? 'step' : undefined}>
      <span className="visual-stage-icon">{index < current ? <Check size={19} aria-hidden="true"/> : <Icon size={20} aria-hidden="true"/>}</span>
      <span>{DELIVERY_LABELS[stage]}</span>
    </li>;
  })}</ol>;
}
