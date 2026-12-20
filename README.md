# Dashboard Meteorológico IoT (React + FastAPI + MySQL)

Aplicación web responsiva para el monitoreo de una estación meteorológica IoT, desarrollada mediante la adaptación de una plantilla administrativa en **React** (basada en **TailAdmin React**, licencia MIT) conectada a una API REST en **FastAPI–MySQL**.

## Arquitectura y Seguridad
- **Lectura Pública (Dashboard React):** Consume `GET /api/lecturas/ultima`, `GET /api/lecturas` y `GET /api/lecturas/promedios` **sin autenticación JWT** y sin exponer credenciales, hashes ni claves en las respuestas JSON.
- **Escritura Protegida (Dispositivo Wokwi / ESP32 / Postman):** Los endpoints `POST /api/lecturas` y `PUT /api/lecturas/{id}` mantienen protección mediante token **Bearer JWT** (`POST /api/auth/token`).

## Estructura del Proyecto
- `backend/`: API FastAPI con SQLAlchemy (MySQL / SQLite fallback), CORS configurado y documentación OpenAPI en `/docs`.
- `frontend/`: Aplicación React (Vite + Tailwind CSS + Recharts + Lucide Icons) organizada en componentes reutilizables (`CurrentStatsCards`, `WeatherCharts`, `HistoricalTable`).

## Instalación y Ejecución

### 1. Backend (FastAPI)
```bash
cd backend
cp .env.example .env
# Editar .env con tu cadena de conexión MySQL y clave JWT
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

### 2. Frontend (React)
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

## Parámetros de Consulta Documentados
- `GET /api/lecturas/ultima?sensor_id=estacion_01`
- `GET /api/lecturas?sensor_id=estacion_01&fecha_inicio=2026-12-01&fecha_fin=2026-12-31&page=1&limit=10`
- `GET /api/lecturas/promedios?sensor_id=estacion_01&fecha_inicio=2026-12-01&fecha_fin=2026-12-31`
- **Intervalo de actualización automática:** Configurable mediante `VITE_REFRESH_INTERVAL_MS` (por defecto `15000` ms = 15 segundos).
