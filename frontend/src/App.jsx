import { lazy, Suspense, useLayoutEffect } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import LoginPage from './pages/LoginPage';
import LandingPage from './pages/LandingPage';
import BookParcelPage from './pages/BookParcelPage';
import MyParcelsPage from './pages/MyParcelsPage';
import NavBar from './components/NavBar';
import ProtectedRoute from './components/ProtectedRoute';
const AgentPanel = lazy(() => import('./pages/AgentPanel'));
export default function App() {
  const { pathname } = useLocation();
  useLayoutEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return <><NavBar/><Routes>
    <Route path="/" element={<LandingPage/>}/>
    <Route path="/login" element={<LoginPage/>}/>
    <Route path="/welcome" element={<LandingPage/>}/>
    <Route element={<ProtectedRoute/>}>
      <Route path="/book" element={<BookParcelPage/>}/>
      <Route path="/my-parcels" element={<MyParcelsPage/>}/>
    </Route>
    <Route element={<ProtectedRoute requiredRole="agent"/>}>
      <Route path="/agent" element={<Suspense fallback={<main className="page"><div className="loading"><span className="spinner"/>Loading agent tools…</div></main>}><AgentPanel/></Suspense>}/>
      <Route path="/agent/hubs" element={<Suspense fallback={<main className="page">Loading hubs…</main>}><AgentPanel section="hubs"/></Suspense>}/>
    </Route>
    <Route path="*" element={<Navigate to="/" replace/>}/>
    <Route element={<ProtectedRoute requiredRole="admin"/>}>
      <Route path="/admin" element={<Suspense fallback={<main className="page"><div className="loading">Loading admin workspace…</div></main>}><AgentPanel/></Suspense>}/>
      <Route path="/admin/hubs" element={<Suspense fallback={<main className="page">Loading hubs…</main>}><AgentPanel section="hubs"/></Suspense>}/>
    </Route>
  </Routes></>;
}
