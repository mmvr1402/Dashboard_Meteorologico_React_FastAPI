import React from 'react';
import { ChevronLeft, ChevronRight, Database } from 'lucide-react';
import { formatDateTime } from './CurrentStatsCards';

export default function HistoricalTable({
  datos,
  page,
  totalPaginas,
  totalRegistros,
  onPageChange,
  loading,
}) {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
      <div className="p-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
            <Database className="w-4 h-4 text-teal-600" />
            Tabla de Mediciones Históricas
          </h3>
          <p className="text-xs text-slate-500">
            Total de registros encontrados: <span className="font-semibold text-slate-700">{totalRegistros}</span>
          </p>
        </div>
        <div className="text-xs text-slate-500">
          Página <span className="font-semibold text-slate-800">{page}</span> de{' '}
          <span className="font-semibold text-slate-800">{totalPaginas}</span>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-600">
              <th className="py-3.5 px-4">ID Lectura</th>
              <th className="py-3.5 px-4">Dispositivo</th>
              <th className="py-3.5 px-4">Fecha y Hora</th>
              <th className="py-3.5 px-4">Temperatura (°C)</th>
              <th className="py-3.5 px-4">Humedad (%)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-sm">
            {loading ? (
              <tr>
                <td colSpan="5" className="py-8 text-center text-slate-400">
                  Cargando registros históricos...
                </td>
              </tr>
            ) : datos.length === 0 ? (
              <tr>
                <td colSpan="5" className="py-8 text-center text-slate-500">
                  No se encontraron mediciones históricas para el dispositivo y rango de fechas seleccionados.
                </td>
              </tr>
            ) : (
              datos.map((row) => (
                <tr key={row.id} className="hover:bg-slate-50 transition-colors">
                  <td className="py-3 px-4 font-mono text-xs text-slate-600">#{row.id}</td>
                  <td className="py-3 px-4">
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-indigo-50 text-indigo-700">
                      {row.sensor_id}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-slate-700">{formatDateTime(row.fecha_hora)}</td>
                  <td className="py-3 px-4 font-semibold text-rose-600">{Number(row.temperatura).toFixed(2)} °C</td>
                  <td className="py-3 px-4 font-semibold text-sky-600">{Number(row.humedad).toFixed(2)} %</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Controles de paginación */}
      <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
        <button
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1 || loading}
          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <ChevronLeft className="w-4 h-4" /> Anterior
        </button>
        <span className="text-xs text-slate-500">
          Mostrando {datos.length} de {totalRegistros} registros
        </span>
        <button
          onClick={() => onPageChange(page + 1)}
          disabled={page >= totalPaginas || loading}
          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed"
        >
          Siguiente <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
