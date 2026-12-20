import React, { useState, useEffect, useCallback } from 'react';
import {
  CloudSun,
  LayoutDashboard,
  RefreshCw,
  FilterX,
  WifiOff,
  Menu,
  X,
  Activity,
  Table2,
  BarChart3,
} from 'lucide-react';
import {
  fetchUltimaLectura,
  fetchLecturasHistoricas,
  fetchPromediosDiarios,
} from './services/weatherApi';
import CurrentStatsCards from './components/CurrentStatsCards';
import WeatherCharts from './components/WeatherCharts';
import HistoricalTable from './components/HistoricalTable';

const DEFAULT_SENSOR = import.meta.env.VITE_DEFAULT_SENSOR_ID || 'estacion_01';
const REFRESH_INTERVAL = Number(import.meta.env.VITE_REFRESH_INTERVAL_MS || 15000);

export default function App() {
  const [sensorId, setSensorId] = useState(DEFAULT_SENSOR);
  const [customSensor, setCustomSensor] = useState('');
  const [fechaInicio, setFechaInicio] = useState('');
  const [fechaFin, setFechaFin] = useState('');
  const [page, setPage] = useState(1);
  const limit = 10;

  const [autoRefresh, setAutoRefresh] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [ultimaLectura, setUltimaLectura] = useState(null);
  const [noDataUltima, setNoDataUltima] = useState('');
  const [historial, setHistorial] = useState({
    datos: [],
    total_registros: 0,
    total_paginas: 1,
  });
  const [promedios, setPromedios] = useState([]);

  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState('');

  const cargarDatosDashboard = useCallback(async () => {
    setLoading(true);
    setApiError('');

    try {
      // 1. Última lectura
      try {
        const ultima = await fetchUltimaLectura(sensorId);
        setUltimaLectura(ultima);
        setNoDataUltima('');
      } catch (err) {
        if (err.response && err.response.status === 404) {
          setUltimaLectura(null);
          setNoDataUltima(`El dispositivo "${sensorId}" aún no tiene mediciones almacenadas.`);
        } else {
          throw err;
        }
      }

      // 2. Historial paginado y filtrado
      const histResp = await fetchLecturasHistoricas({
        sensorId,
        fechaInicio,
        fechaFin,
        page,
        limit,
      });
      setHistorial({
        datos: histResp.datos || [],
        total_registros: histResp.total_registros || 0,
        total_paginas: histResp.total_paginas || 1,
      });

      // 3. Promedios diarios
      const promResp = await fetchPromediosDiarios({
        sensorId,
        fechaInicio,
        fechaFin,
      });
      setPromedios(promResp || []);
    } catch (error) {
      setApiError(
        'No se pudo conectar con el backend FastAPI. Verifique que el servidor esté ejecutándose y que CORS permita este origen.'
      );
    } finally {
      setLoading(false);
    }
  }, [sensorId, fechaInicio, fechaFin, page]);

  useEffect(() => {
    cargarDatosDashboard();
  }, [cargarDatosDashboard]);

  // Actualización automática periódica documentada (15s por defecto)
  useEffect(() => {
    if (!autoRefresh) return;
    const timer = setInterval(() => {
      cargarDatosDashboard();
    }, REFRESH_INTERVAL);
    return () => clearInterval(timer);
  }, [autoRefresh, cargarDatosDashboard]);

  const handleLimpiarFiltros = () => {
    setFechaInicio('');
    setFechaFin('');
    setPage(1);
  };

  const handleSensorChange = (nuevoId) => {
    setSensorId(nuevoId);
    setPage(1);
  };

  return (
    <div className="min-h-screen flex bg-slate-100">
      {/* Sidebar adaptativo (basado en estructura TailAdmin React) */}
      <aside
        className={`fixed inset-y-0 left-0 z-30 w-64 bg-slate-900 text-slate-100 transform transition-transform duration-200 ease-in-out lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-6 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-teal-500/20 text-teal-400">
              <CloudSun className="w-6 h-6" />
            </div>
            <div>
              <span className="font-bold text-base tracking-tight block">MeteoAdmin IoT</span>
              <span className="text-[11px] text-slate-400">FastAPI + MySQL + React</span>
            </div>
          </div>
          <button onClick={() => setSidebarOpen(false)} className="lg:hidden text-slate-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="p-4 space-y-1.5 text-sm">
          <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-2">
            Monitoreo Ambiental
          </p>
          <a
            href="#indicadores"
            onClick={() => setSidebarOpen(false)}
            className="flex items-center gap-3 px-3 py-2.5 rounded-lg bg-teal-600/20 text-teal-300 font-medium"
          >
            <LayoutDashboard className="w-4 h-4" /> Panel General
          </a>
          <a
            href="#graficos"
            onClick={() => setSidebarOpen(false)}
            className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-slate-300 hover:bg-slate-800 transition-colors"
          >
            <BarChart3 className="w-4 h-4" /> Evolución y Promedios
          </a>
          <a
            href="#historial"
            onClick={() => setSidebarOpen(false)}
            className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-slate-300 hover:bg-slate-800 transition-colors"
          >
            <Table2 className="w-4 h-4" /> Registros Históricos
          </a>
        </nav>

        <div className="p-4 mt-auto border-t border-slate-800 text-xs text-slate-400 space-y-1">
          <p className="font-semibold text-slate-300">Modo de Acceso:</p>
          <p>Lectura pública sin JWT</p>
          <p className="text-[11px] text-slate-500 pt-2">
            Plantilla base adaptada de TailAdmin React (Licencia MIT).
          </p>
        </div>
      </aside>

      {/* Contenedor Principal */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Header superior */}
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between sticky top-0 z-20">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-base sm:text-lg font-bold text-slate-800">
                Dashboard Meteorológico IoT
              </h1>
              <p className="text-xs text-slate-500 hidden sm:block">
                Visualización en tiempo real e historial desde API REST pública
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <label className="inline-flex items-center gap-2 text-xs text-slate-600 cursor-pointer bg-slate-100 px-3 py-1.5 rounded-lg">
              <input
                type="checkbox"
                checked={autoRefresh}
                onChange={(e) => setAutoRefresh(e.target.checked)}
                className="rounded text-teal-600 focus:ring-teal-500"
              />
              <Activity className={`w-3.5 h-3.5 ${autoRefresh ? 'text-emerald-600 animate-pulse' : 'text-slate-400'}`} />
              <span className="hidden md:inline">Auto ({REFRESH_INTERVAL / 1000}s)</span>
            </label>

            <button
              onClick={cargarDatosDashboard}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold shadow-sm transition-colors disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Actualizar</span>
            </button>
          </div>
        </header>

        {/* Contenido */}
        <main className="p-4 sm:p-6 max-w-7xl w-full mx-auto space-y-6">
          {/* Mensaje de error de conexión con la API */}
          {apiError && (
            <div className="bg-red-50 border border-red-200 text-red-800 rounded-xl p-4 flex items-start gap-3">
              <WifiOff className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
              <div className="text-sm">
                <p className="font-bold">Error de conexión con el servidor</p>
                <p>{apiError}</p>
              </div>
            </div>
          )}

          {/* Panel de selección de dispositivo y filtros de consulta */}
          <section className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 sm:p-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 items-end">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Dispositivo / Estación</label>
                <select
                  value={['estacion_01', 'estacion_02', 'estacion_03'].includes(sensorId) ? sensorId : 'custom'}
                  onChange={(e) => {
                    if (e.target.value !== 'custom') handleSensorChange(e.target.value);
                  }}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-teal-500 focus:outline-none"
                >
                  <option value="estacion_01">estacion_01 (Principal)</option>
                  <option value="estacion_02">estacion_02 (Secundaria)</option>
                  <option value="estacion_03">estacion_03 (Pruebas)</option>
                  <option value="custom">Otro ID personalizado...</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Buscar ID Manual</label>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    placeholder="ej. estacion_01"
                    value={customSensor}
                    onChange={(e) => setCustomSensor(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => customSensor.trim() && handleSensorChange(customSensor.trim())}
                    className="px-3 py-2 rounded-lg bg-slate-800 text-white text-xs font-medium hover:bg-slate-700"
                  >
                    Ir
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Fecha Inicial</label>
                <input
                  type="date"
                  value={fechaInicio}
                  onChange={(e) => {
                    setFechaInicio(e.target.value);
                    setPage(1);
                  }}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-800 focus:border-teal-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Fecha Final</label>
                <input
                  type="date"
                  value={fechaFin}
                  onChange={(e) => {
                    setFechaFin(e.target.value);
                    setPage(1);
                  }}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-800 focus:border-teal-500 focus:outline-none"
                />
              </div>

              <div>
                <button
                  type="button"
                  onClick={handleLimpiarFiltros}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-700 text-sm font-medium transition-colors"
                >
                  <FilterX className="w-4 h-4 text-slate-500" />
                  Limpiar filtros
                </button>
              </div>
            </div>
          </section>

          {/* Tarjetas de valores actuales */}
          <section id="indicadores">
            <CurrentStatsCards
              ultimaLectura={ultimaLectura}
              sensorId={sensorId}
              loading={loading}
              noDataMessage={noDataUltima}
            />
          </section>

          {/* Gráficos de evolución temporal y promedios */}
          <section id="graficos">
            <WeatherCharts
              historialDatos={historial.datos}
              promediosDatos={promedios}
              loading={loading}
            />
          </section>

          {/* Tabla de mediciones históricas */}
          <section id="historial">
            <HistoricalTable
              datos={historial.datos}
              page={page}
              totalPaginas={historial.total_paginas}
              totalRegistros={historial.total_registros}
              onPageChange={(newPage) => setPage(newPage)}
              loading={loading}
            />
          </section>
        </main>

        <footer className="mt-auto py-4 px-6 border-t border-slate-200 bg-white text-xs text-slate-500 flex flex-col sm:flex-row justify-between items-center gap-2">
          <span>Estación Meteorológica IoT — Advanced Computer Structures (CSE6011)</span>
          <span>UI basada en TailAdmin React Dashboard Template (MIT License)</span>
        </footer>
      </div>
    </div>
  );
}
