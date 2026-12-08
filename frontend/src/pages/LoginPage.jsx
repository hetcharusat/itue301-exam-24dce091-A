import { useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import BrandPhoto from '../components/BrandPhoto';
export default function LoginPage() {
  const { token, role, login } = useAuth();
  const location = useLocation();
  const [register, setRegister] = useState(false), [name, setName] = useState(''), [email, setEmail] = useState(''), [password, setPassword] = useState(''), [show, setShow] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState('');
  const next = ['/book','/my-parcels'].includes(location.state?.from) ? location.state.from : '/my-parcels';
  if (token) return <Navigate to={role === 'admin' ? '/admin' : role === 'agent' ? '/agent' : next} replace/>;
  async function submit(event) {
    event.preventDefault(); setBusy(true); setError('');
    try { login(await api(`/auth/${register ? 'register' : 'login'}`, { method: 'POST', body: { name, email, password } })); }
    catch (e) { setError(e.message); } finally { setBusy(false); }
  }
  return <main className="login-layout"><section className="login-form-section"><div className="login-form">
    <h1>{register ? 'Create an account' : 'Sign in'}</h1>
    <p className="muted">{register ? 'Book parcels and follow their delivery status.' : 'Access your bookings and delivery updates.'}</p>
    <form onSubmit={submit}>
      {register && <label>Full name<input autoComplete="name" value={name} onChange={e => setName(e.target.value)} required maxLength={100}/></label>}
      <label>Email address<input type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} required placeholder="you@example.com"/></label>
      <label>Password<div className="password-field"><input type={show ? 'text' : 'password'} autoComplete={register ? 'new-password' : 'current-password'} value={password} onChange={e => setPassword(e.target.value)} required minLength={register ? 8 : undefined}/><button type="button" className="icon-button" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'}>{show ? <EyeOff size={18} aria-hidden="true"/> : <Eye size={18} aria-hidden="true"/>}</button></div>{register && <small>At least 8 characters</small>}</label>
      {error && <div className="alert error" role="alert">{error}</div>}
      <button className="button primary full" disabled={busy}>{busy ? 'Please wait…' : register ? 'Create account' : 'Sign in'}</button>
    </form>
    <p className="auth-switch">{register ? 'Already registered?' : 'New to SwiftParcel?'} <button className="text-button" onClick={() => { setRegister(!register); setError(''); }}>{register ? 'Sign in' : 'Create an account'}</button></p>
  </div></section><aside className="login-art" aria-label="SwiftParcel parcel artwork"><BrandPhoto/></aside></main>;
}
