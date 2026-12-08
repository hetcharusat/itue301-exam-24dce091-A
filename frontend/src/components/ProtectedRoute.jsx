import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
export default function ProtectedRoute({ requiredRole }) {
  const { token, role } = useAuth();
  const location = useLocation();
  if (!token) return <Navigate to="/login" state={{from:location.pathname}} replace/>;
  if (requiredRole && role !== requiredRole) return <Navigate to={role === 'admin' ? '/admin' : role === 'agent' ? '/agent' : '/my-parcels'} replace/>;
  return <Outlet/>;
}
