import { useEffect, useRef, useState } from 'react';
import { money } from '../lib/api';
export default function ChargeValue({value,valid=true}) {
  const previous=useRef(value);const [rising,setRising]=useState(false);
  useEffect(()=>{setRising(value>previous.current);previous.current=value;},[value]);
  const color = !valid ? '#69635c' : value <= 150 ? '#28644b' : value <= 250 ? '#994018' : '#b43127';
  return <strong key={value} className={`charge-value ${rising?'price-rising':''}`} style={{color}}>{valid?money(value):'Add weight'}</strong>;
}
