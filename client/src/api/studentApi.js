// Students: uses axios (stringifies the body, sets Content-Type, parses JSON, throws on 4xx/5xx)
import axios from 'axios';
import { API_URL } from './config';

const api = axios.create({ baseURL: API_URL });

// params -> query string: /students?classId=...&search=...
export const getStudents = (params) => api.get('/students', { params }).then((res) => res.data);
export const createStudent = (data) => api.post('/students', data).then((res) => res.data);
export const updateStudent = (id, data) => api.put(`/students/${id}`, data).then((res) => res.data);
export const deleteStudent = (id) => api.delete(`/students/${id}`);

// Same endpoint, shaped by the server: the client renders the fields as they are
export const getFormattedStudents = (params) =>
  api.get('/students', { params: { ...params, view: 'formatted' } }).then((res) => res.data);
