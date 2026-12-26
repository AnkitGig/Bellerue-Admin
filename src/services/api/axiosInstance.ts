import axios from 'axios';
// Use this in the services once the backend exists. Mock services do not call it.
export const api = axios.create({ baseURL: import.meta.env.VITE_API_BASE_URL, timeout: 15000, withCredentials: true });
