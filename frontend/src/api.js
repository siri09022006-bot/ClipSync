import axios from 'axios'

const baseURL = import.meta.env.VITE_API_URL || 'http://localhost:8081'

export const api = axios.create({ baseURL, timeout: 8000 })

export const fetchHealth = () => api.get('/api/health').then(r => r.data)
export const fetchClients = () => api.get('/api/clients').then(r => r.data)
export const fetchEvents = () => api.get('/api/monitor/events').then(r => r.data)
export const fetchMessages = () => api.get('/api/messages').then(r => r.data)
export const fetchAnalytics = () => api.get('/api/analytics').then(r => r.data)
export const fetchStats = () => api.get('/api/stats').then(r => r.data)
export const sendText = (content, targetId) => api.post('/api/send', { content, targetId }).then(r => r.data)
export const disconnectClient = id => api.get(`/api/clients/${encodeURIComponent(id)}/disconnect`).then(r => r.data)
