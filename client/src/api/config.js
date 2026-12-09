// Call the server directly (different port) so CORS applies. Origin = scheme + host + port.
export const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';
