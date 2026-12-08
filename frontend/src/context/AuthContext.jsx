import { createContext, useContext, useState } from 'react';
const AuthContext = createContext(null);
function restore() {
  try {
    const value = JSON.parse(sessionStorage.getItem('swiftparcel-auth'));
    return value?.token && value?.customer && value?.role ? value : { customer: null, token: null, role: null };
  } catch { return { customer: null, token: null, role: null }; }
}
export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(restore);
  function login({ customer, token, role }) {
    const value = { customer, token, role };
    sessionStorage.setItem('swiftparcel-auth', JSON.stringify(value)); setAuth(value);
  }
  function logout() { sessionStorage.removeItem('swiftparcel-auth'); setAuth({ customer: null, token: null, role: null }); }
  return <AuthContext.Provider value={{ ...auth, login, logout }}>{children}</AuthContext.Provider>;
}
export const useAuth = () => useContext(AuthContext);
