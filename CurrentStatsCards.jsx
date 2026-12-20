import React from 'react';
import { Thermometer, Droplets, Clock, Cpu, AlertCircle } from 'lucide-react';

export const formatDateTime = (isoString) => {
  if (!isoString) return 'Sin registro';
  const normalized = isoString.endsWith('Z') ? isoString : `${isoString}Z`;
  const date = new Date(normalized);
  if (isNaN(date.getTime())) return isoString;
  return new Intl.DateTimeFormat('es-ES', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).format(date);
};

export default function CurrentStatsCards({ ultimaLectura, sensorId, loading, noDataMessage }) {
  if (!loading && noDataMessage) {
    return (
      <div className="bg-amber-50 border border-amber-200 rounded-xl p-5 flex items-center gap-3 text-amber-800">
        <AlertCircle className="w-6 h-6 shrink-0 text-amber-600" />
        <div>
          <p className="font-semibold">Sin lecturas disponibles para este dispositivo</p>
          <p className="text-sm">{noDataMessage}</p>
        </div>
      </div>
    );
  }

  const cards = [
    {
      title: 'Temperatura Actual',
      value: ultimaLectura ? `${Number(ultimaLectura.temperatura).toFixed(2)} °C` : '-- °C',
      subtitle: 'Sensor digital DHT22',
      icon: Thermometer,
      iconBg: 'bg-rose-100 text-rose-600',
      borderAccent: 'border-l-rose-500',
    },
    {
      title: 'Humedad Relativa Actual',
      value: ultimaLectura ? `${Number(ultimaLectura.humedad).toFixed(2)} %` : '-- %',
      subtitle: 'Humedad ambiental relativa',
      icon: Droplets,
      iconBg: 'bg-sky-100 text-sky-600',
      borderAccent: 'border-l-sky-500',
    },
    {
      title: 'Última Lectura Registrada',
      value: ultimaLectura ? formatDateTime(ultimaLectura.fecha_hora) : 'Esperando datos...',
      subtitle: 'Sincronización UTC / Local',
      icon: Clock,
      iconBg: 'bg-emerald-100 text-emerald-600',
      borderAccent: 'border-l-emerald-500',
      smallText: true,
    },
    {
      title: 'Dispositivo Monitoreado',
      value: ultimaLectura?.sensor_id || sensorId,
      subtitle: ultimaLectura ? 'Estado: En línea (Solo lectura)' : 'Estado: Sin datos recientes',
      icon: Cpu,
      iconBg: 'bg-indigo-100 text-indigo-600',
      borderAccent: 'border-l-indigo-500',
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      {cards.map((card, idx) => {
        const Icon = card.icon;
        return (
          <div
            key={idx}
            className={`bg-white rounded-xl shadow-sm border border-slate-200 border-l-4 ${card.borderAccent} p-5 transition-all hover:shadow-md`}
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{card.title}</p>
                <p className={`mt-2 font-bold text-slate-900 ${card.smallText ? 'text-base' : 'text-2xl'}`}>
                  {loading && !ultimaLectura ? 'Cargando...' : card.value}
                </p>
                <p className="mt-1 text-xs text-slate-400">{card.subtitle}</p>
              </div>
              <div className={`p-3 rounded-lg ${card.iconBg}`}>
                <Icon className="w-5 h-5" />
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
