import { Plus, Minus } from 'lucide-react';
export default function WeightControl({value,onChange}) {
  function adjust(delta){onChange(String(Math.min(30,Math.max(.1,Math.round((Number(value||0)+delta)*10)/10))));}
  return <div className="weight-stepper"><span key={value} className="weight-flash" aria-hidden="true"/><button type="button" onClick={()=>adjust(-.5)} disabled={Number(value)<=.1} aria-label="Decrease weight by half a kilogram"><Minus size={22} aria-hidden="true"/></button><div><input aria-label="Weight in kilograms" type="number" min="0.1" max="30" step="0.1" value={value} onChange={event=>onChange(event.target.value)} required/><span>kg</span></div><button type="button" onClick={()=>adjust(.5)} disabled={Number(value)>=30} aria-label="Increase weight by half a kilogram"><Plus size={22} aria-hidden="true"/></button></div>;
}
