// Classes: dùng fetch
import { API_URL } from './config';

const request = async (path, options = {}) => {
  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    // fetch không tự thêm header: có body JSON thì phải tự khai báo Content-Type
    headers: options.body ? { 'Content-Type': 'application/json' } : undefined,
  });
  if (res.status === 204) return null; // DELETE trả 204: không có body, gọi res.json() sẽ lỗi
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || `HTTP ${res.status}`); // fetch không tự throw khi 4xx/5xx
  return data;
};

export const getClasses = () => request('/classes'); // GET
export const createClass = (data) => request('/classes', { method: 'POST', body: JSON.stringify(data) });
export const updateClass = (id, data) => request(`/classes/${id}`, { method: 'PUT', body: JSON.stringify(data) });
export const deleteClass = (id) => request(`/classes/${id}`, { method: 'DELETE' });
