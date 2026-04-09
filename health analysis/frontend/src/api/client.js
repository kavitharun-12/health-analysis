import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  timeout: 60000,
  headers: { 'Content-Type': 'application/json' },
});

// ── Patients ────────────────────────────────────────────────────────
export const createPatient = (data) => api.post('/patients/', data);
export const getPatients = () => api.get('/patients/');
export const getPatient = (id) => api.get(`/patients/${id}`);
export const deletePatient = (id) => api.delete(`/patients/${id}`);

// ── Treatment Plans ─────────────────────────────────────────────────
export const generatePlan = (patientId) => api.post(`/treatment/generate/${patientId}`);
export const getPlanHistory = (patientId) => api.get(`/treatment/history/${patientId}`);
export const getPlan = (planId) => api.get(`/treatment/${planId}`);

// ── Drug Interactions ───────────────────────────────────────────────
export const checkInteractions = (medications) => api.post('/interactions/check', { medications });
export const getDrugInfo = (drugName) => api.get(`/interactions/drug/${drugName}`);

export default api;
