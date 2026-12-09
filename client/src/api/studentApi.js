// Students: dùng axios (tự stringify body, tự gắn Content-Type, tự parse JSON, tự throw khi 4xx/5xx)
import axios from 'axios';
import { API_URL } from './config';

const api = axios.create({ baseURL: API_URL });

// params -> query string: /students?classId=...&search=...
export const getStudents = (params) => api.get('/students', { params }).then((res) => res.data);
export const createStudent = (data) => api.post('/students', data).then((res) => res.data);
export const updateStudent = (id, data) => api.put(`/students/${id}`, data).then((res) => res.data);
export const deleteStudent = (id) => api.delete(`/students/${id}`);
