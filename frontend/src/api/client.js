import axios from 'axios';

/**
 * Instance Axios configurée pour communiquer avec l'API Express.
 * `withCredentials: true` est obligatoire pour envoyer et recevoir
 * le cookie JWT httpOnly.
 */
const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

export default apiClient;
