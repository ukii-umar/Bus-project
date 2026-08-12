import axios from 'axios';

const BASE = 'http://localhost:8000/api';

const api = axios.create({
  baseURL: BASE,
  timeout: 15000,
});

// ── Dashboard ──────────────────────────────────────────────────────────────
export const getDashboardSummary = () => api.get('/dashboard/summary').then(r => r.data);
export const getHealth = () => api.get('/health').then(r => r.data);

// ── Buses ──────────────────────────────────────────────────────────────────
export const getBuses = (params = {}) => api.get('/buses', { params }).then(r => r.data);
export const getBusSummary = () => api.get('/buses/summary').then(r => r.data);
export const getBus = (id) => api.get(`/buses/${id}`).then(r => r.data);
export const createBus = (data) => api.post('/buses', data).then(r => r.data);
export const updateBus = (id, data) => api.put(`/buses/${id}`, data).then(r => r.data);
export const deleteBus = (id) => api.delete(`/buses/${id}`);
export const getBusEntries = (id, limit = 10) => api.get(`/buses/${id}/entries`, { params: { limit } }).then(r => r.data);

// ── Drivers ────────────────────────────────────────────────────────────────
export const getDrivers = () => api.get('/drivers').then(r => r.data);
export const getDriver = (id) => api.get(`/drivers/${id}`).then(r => r.data);
export const createDriver = (formData) => api.post('/drivers', formData, {
  headers: { 'Content-Type': 'multipart/form-data' },
}).then(r => r.data);
export const updateDriver = (id, data) => api.put(`/drivers/${id}`, data).then(r => r.data);

// ── Entries ────────────────────────────────────────────────────────────────
export const getEntries = (params = {}) => api.get('/entries', { params }).then(r => r.data);
export const simulateEntry = (busId, gate = 'MAIN') =>
  api.post('/entries/simulate-entry', { bus_id: busId, gate }).then(r => r.data);
export const logExit = (entryId) => api.post(`/entries/${entryId}/exit`).then(r => r.data);

// ── GPS ────────────────────────────────────────────────────────────────────
export const getLivePositions = () => api.get('/gps/live').then(r => r.data);
export const getGpsHistory = (busId, limit = 100) =>
  api.get(`/gps/${busId}/history`, { params: { limit } }).then(r => r.data);

// ── Alerts ─────────────────────────────────────────────────────────────────
export const getAlerts = (params = {}) => api.get('/alerts', { params }).then(r => r.data);
export const resolveAlert = (id) => api.put(`/alerts/${id}/resolve`).then(r => r.data);
export const deleteAlert = (id) => api.delete(`/alerts/${id}`);

// ── Reports ────────────────────────────────────────────────────────────────
export const getDailyReport = (date) => api.get('/reports/daily', { params: { report_date: date } }).then(r => r.data);
export const getChartData = (days = 7) => api.get('/reports/chart-data', { params: { days } }).then(r => r.data);
export const downloadPDF = (startDate, endDate) => {
  const url = `${BASE}/reports/export/pdf?start_date=${startDate}&end_date=${endDate}`;
  window.open(url, '_blank');
};
export const downloadExcel = (startDate, endDate) => {
  const url = `${BASE}/reports/export/excel?start_date=${startDate}&end_date=${endDate}`;
  window.open(url, '_blank');
};

export default api;
