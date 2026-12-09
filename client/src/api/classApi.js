// Classes: uses fetch
import { API_URL } from './config';

const request = async (path, options = {}) => {
  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    // fetch adds no headers by itself: a JSON body needs Content-Type set manually
    headers: options.body ? { 'Content-Type': 'application/json' } : undefined,
  });
  if (res.status === 204) return null; // DELETE returns 204: no body, so res.json() would throw
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || `HTTP ${res.status}`); // fetch does not throw on 4xx/5xx
  return data;
};

export const getClasses = () => request('/classes'); // GET
export const createClass = (data) => request('/classes', { method: 'POST', body: JSON.stringify(data) });
export const updateClass = (id, data) => request(`/classes/${id}`, { method: 'PUT', body: JSON.stringify(data) });
export const deleteClass = (id) => request(`/classes/${id}`, { method: 'DELETE' });
export const getClassStats = () => request('/classes?view=formatted'); // stats computed by MongoDB
