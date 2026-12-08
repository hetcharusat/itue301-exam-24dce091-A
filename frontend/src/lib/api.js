const BASE = (import.meta.env.VITE_API_URL || 'http://localhost:4000/api/v1').replace(/\/$/, '');
export async function api(path, { token, method = 'GET', body, signal } = {}) {
  const response = await fetch(`${BASE}${path}`, {
    method, signal,
    headers: { ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {})
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) { const error = new Error(data.message || 'Unable to connect. Please try again.'); error.status = response.status; throw error; }
  return data;
}
export const chargeFor = (weight, service) => Math.round((50 + 20 * Number(weight || 0)) * (service === 'express' ? 1.5 : 1));
export const money = amount => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount);
export const statusLabels = { booked: 'Booked', 'in-transit': 'In transit', 'out-for-delivery': 'Out for delivery', delivered: 'Delivered', cancelled: 'Cancelled' };
