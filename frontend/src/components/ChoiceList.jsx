import { useRef } from 'react';
import { Check, ChevronDown } from 'lucide-react';
export default function ChoiceList({ id, label, value, options, onChange, disabled=false }) {
  const ref=useRef(null);
  const selected=options.find(option=>option.value===value);
  return <details ref={ref} className={`choice-list ${disabled?'is-disabled':''}`} onKeyDown={event=>{if(event.key==='Escape'){ref.current.open=false;ref.current.querySelector('summary').focus();}}}>
    <summary id={id} aria-label={label} onClick={event=>{if(disabled)event.preventDefault();}}><span key={value}>{selected?.label || 'Choose…'}</span><ChevronDown size={20} aria-hidden="true"/></summary>
    <ul aria-label={label}>{options.map(option=><li key={option.value}><button type="button" disabled={option.disabled} aria-pressed={value===option.value} onClick={()=>{onChange(option.value);ref.current.open=false;ref.current.querySelector('summary').focus();}}><span><strong>{option.label}</strong>{option.note&&<small>{option.note}</small>}</span>{value===option.value&&<Check size={18} aria-hidden="true"/>}</button></li>)}</ul>
  </details>;
}
