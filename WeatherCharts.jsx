import React from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { formatDateTime } from './CurrentStatsCards';

export default function WeatherCharts({ historialDatos, promediosDatos, loading }) {
  // Ordenar cronológicamente (ascendente) para los gráficos de evolución temporal
  const datosCronologicos = [...(historialDatos || [])]
    .sort((a, b) => new Date(a.fecha_hora) - new Date(b.fecha_hora))
    .map((item) => ({
      ...item,
      etiquetaTiempo: formatDateTime(item.fecha_hora).slice(0, 16),
    }));

  const sinDatosHistorial = !loading && datosCronologicos.length === 0;
  const sinDatosPromedios = !loading && (!promediosDatos || promediosDatos.length === 0);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Gráfico 1: Evolución Temporal de Temperatura */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-5">
          <div className="mb-4">
            <h3 className="text-base font-bold text-slate-800">Evolución Temporal de Temperatura (°C)</h3>
            <p className="text-xs text-slate-500">Registros ordenados cronológicamente según el dispositivo y rango seleccionado</p>
          </div>
          {sinDatosHistorial ? (
            <div className="h-64 flex items-center justify-center text-sm text-slate-400 bg-slate-50 rounded-lg border border-dashed border-slate-200">
              No hay mediciones de temperatura en el rango seleccionado.
            </div>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={datosCronologicos} margin={{ top: 10, right: 20, left: 0, bottom: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="etiquetaTiempo" tick={{ fontSize: 11 }} stroke="#64748b" />
                  <YAxis unit=" °C" tick={{ fontSize: 11 }} stroke="#64748b" domain={['auto', 'auto']} />
                  <Tooltip formatter={(val) => [`${val} °C`, 'Temperatura']} />
                  <Legend />
                  <Line
                    type="monotone"
                    dataKey="temperatura"
                    name="Temperatura (°C)"
                    stroke="#e11d48"
                    strokeWidth={2.5}
                    dot={{ r: 3 }}
                    activeDot={{ r: 6 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Gráfico 2: Evolución Temporal de Humedad */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-5">
          <div className="mb-4">
            <h3 className="text-base font-bold text-slate-800">Evolución Temporal de Humedad Relativa (%)</h3>
            <p className="text-xs text-slate-500">Variación porcentual cronológica en el periodo consultado</p>
          </div>
          {sinDatosHistorial ? (
            <div className="h-64 flex items-center justify-center text-sm text-slate-400 bg-slate-50 rounded-lg border border-dashed border-slate-200">
              No hay mediciones de humedad en el rango seleccionado.
            </div>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={datosCronologicos} margin={{ top: 10, right: 20, left: 0, bottom: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="etiquetaTiempo" tick={{ fontSize: 11 }} stroke="#64748b" />
                  <YAxis unit=" %" tick={{ fontSize: 11 }} stroke="#64748b" domain={[0, 100]} />
                  <Tooltip formatter={(val) => [`${val} %`, 'Humedad']} />
                  <Legend />
                  <Line
                    type="monotone"
                    dataKey="humedad"
                    name="Humedad (%)"
                    stroke="#0284c7"
                    strokeWidth={2.5}
                    dot={{ r: 3 }}
                    activeDot={{ r: 6 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Gráfico 3: Promedios Diarios */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-5">
        <div className="mb-4">
          <h3 className="text-base font-bold text-slate-800">Promedios Diarios de Temperatura (°C) y Humedad (%)</h3>
          <p className="text-xs text-slate-500">Agregación diaria obtenida desde GET /api/lecturas/promedios</p>
        </div>
        {sinDatosPromedios ? (
          <div className="h-64 flex items-center justify-center text-sm text-slate-400 bg-slate-50 rounded-lg border border-dashed border-slate-200">
            No existen promedios diarios disponibles para los filtros aplicados.
          </div>
        ) : (
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={promediosDatos} margin={{ top: 10, right: 20, left: 0, bottom: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="fecha" tick={{ fontSize: 12 }} stroke="#64748b" />
                <YAxis yAxisId="left" unit=" °C" tick={{ fontSize: 11 }} stroke="#e11d48" />
                <YAxis yAxisId="right" orientation="right" unit=" %" tick={{ fontSize: 11 }} stroke="#0284c7" domain={[0, 100]} />
                <Tooltip />
                <Legend />
                <Bar yAxisId="left" dataKey="temperatura_promedio" name="Temp. Promedio (°C)" fill="#f43f5e" radius={[4, 4, 0, 0]} />
                <Bar yAxisId="right" dataKey="humedad_promedio" name="Humedad Promedio (%)" fill="#0ea5e9" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
}
