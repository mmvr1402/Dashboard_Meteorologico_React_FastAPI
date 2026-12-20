import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

// Cliente HTTP público de solo lectura: NO envía encabezado Authorization ni JWT
const publicClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 8000,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const fetchUltimaLectura = async (sensorId) => {
  const response = await publicClient.get('/api/lecturas/ultima', {
    params: { sensor_id: sensorId },
  });
  return response.data;
};

export const fetchLecturasHistoricas = async ({ sensorId, fechaInicio, fechaFin, page = 1, limit = 10 }) => {
  const params = {
    sensor_id: sensorId,
    page,
    limit,
  };
  if (fechaInicio) params.fecha_inicio = fechaInicio;
  if (fechaFin) params.fecha_fin = fechaFin;

  const response = await publicClient.get('/api/lecturas', { params });
  return response.data;
};

export const fetchPromediosDiarios = async ({ sensorId, fechaInicio, fechaFin }) => {
  const params = { sensor_id: sensorId };
  if (fechaInicio) params.fecha_inicio = fechaInicio;
  if (fechaFin) params.fecha_fin = fechaFin;

  const response = await publicClient.get('/api/lecturas/promedios', { params });
  return response.data;
};
