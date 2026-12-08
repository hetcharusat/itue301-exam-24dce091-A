import { NavLink, Link } from 'react-router-dom';
import { LogOut, Package, Plus, LayoutList, Settings2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
export default function NavBar() {
  const { customer, token, role, logout } = useAuth();
  const home = '/';
  return <header className="header"><div className="nav-wrap">
    <Link to={home} className="brand"><Package size={23} strokeWidth={1.8} aria-hidden="true"/>SwiftParcel</Link>
    {token ? <><nav aria-label="Main navigation">
      {role === 'customer' && <><NavLink to="/my-parcels"><LayoutList size={17} aria-hidden="true"/>My parcels</NavLink><NavLink to="/book"><Plus size={18} aria-hidden="true"/>Book a parcel</NavLink></>}
      {role === 'agent' && <NavLink to="/agent"><Settings2 size={17} aria-hidden="true"/>Operations</NavLink>}
      {role === 'admin' && <NavLink to="/admin"><Settings2 size={17} aria-hidden="true"/>Admin</NavLink>}
    </nav><div className="account"><span className="account-name">{customer?.name}</span><button className="icon-button signout-button" onClick={logout} aria-label="Sign out" title="Sign out"><LogOut size={18} aria-hidden="true"/><span className="signout-label">Sign out</span></button></div></> : <div className="public-navigation"><NavLink to="/">Home</NavLink><NavLink to="/book">Book a parcel</NavLink><Link className="button secondary" to="/login">Sign in</Link></div>}
  </div></header>;
}
