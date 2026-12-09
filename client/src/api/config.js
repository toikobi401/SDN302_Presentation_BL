// Gọi thẳng server (khác port) để thấy CORS. Origin = scheme + host + port.
export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
