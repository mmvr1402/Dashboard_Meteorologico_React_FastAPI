import os
import math
from datetime import datetime, timedelta, timezone
from typing import Optional, List
import jwt
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Depends, Query, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel, Field
from sqlalchemy import create_engine, Column, Integer, String, Float, DateTime, func
from sqlalchemy.orm import declarative_base, sessionmaker, Session

load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL", "").strip()
if not DATABASE_URL:
    DATABASE_URL = "sqlite:///./estacion_iot_local.db"

JWT_SECRET_KEY = os.getenv("JWT_SECRET_KEY", "clave_secreta_desarrollo_sem7")
JWT_ALGORITHM = os.getenv("JWT_ALGORITHM", "HS256")
DEVICE_API_KEY = os.getenv("DEVICE_API_KEY", "wokwi_secret_2026")
CORS_ORIGINS = [o.strip() for o in os.getenv("CORS_ORIGINS", "http://localhost:5173,http://localhost:3000").split(",") if o.strip()]

connect_args = {"check_same_thread": False} if DATABASE_URL.startswith("sqlite") else {}
engine = create_engine(DATABASE_URL, connect_args=connect_args)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

class LecturaDB(Base):
    __tablename__ = "lecturas"
    id = Column(Integer, primary_key=True, index=True)
    sensor_id = Column(String(50), index=True, nullable=False)
    temperatura = Column(Float, nullable=False)
    humedad = Column(Float, nullable=False)
    fecha_hora = Column(DateTime, default=lambda: datetime.now(timezone.utc).replace(tzinfo=None), index=True)

Base.metadata.create_all(bind=engine)

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

# Precarga inicial de datos históricos si la tabla está vacía (para validación inmediata)
def seed_initial_data():
    db = SessionLocal()
    try:
        if db.query(LecturaDB).count() == 0:
            now = datetime.now(timezone.utc).replace(tzinfo=None)
            muestras = []
            for d in range(4, -1, -1):
                for h in [8, 12, 16, 20]:
                    ts = now - timedelta(days=d)
                    ts = ts.replace(hour=h, minute=15, second=0, microsecond=0)
                    temp = round(23.5 + (h - 8) * 0.65 - d * 0.3, 2)
                    hum = round(78.0 - (h - 8) * 1.4 + d * 0.8, 2)
                    muestras.append(LecturaDB(sensor_id="estacion_01", temperatura=temp, humedad=hum, fecha_hora=ts))
            db.add_all(muestras)
            db.commit()
    finally:
        db.close()

seed_initial_data()

app = FastAPI(
    title="API Estación Meteorológica IoT (FastAPI - MySQL)",
    description="Endpoints públicos de solo lectura para Dashboard React y endpoints protegidos con JWT para ingesta IoT.",
    version="2.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "OPTIONS"],
    allow_headers=["*"],
)

# Schemas Públicos (NO exponen claves, hashes ni credenciales)
class LecturaPublica(BaseModel):
    id: int
    sensor_id: str
    temperatura: float
    humedad: float
    fecha_hora: datetime

    class Config:
        from_attributes = True

class PaginacionLecturas(BaseModel):
    sensor_id: str
    page: int
    limit: int
    total_registros: int
    total_paginas: int
    datos: List[LecturaPublica]

class PromedioDiario(BaseModel):
    fecha: str
    temperatura_promedio: float
    humedad_promedio: float
    cantidad_lecturas: int

# Schemas Protegidos (Escritura con JWT)
class TokenRequest(BaseModel):
    sensor_id: str
    api_key: str

class LecturaCreate(BaseModel):
    sensor_id: str = Field(..., example="estacion_01")
    temperatura: float = Field(..., example=25.6)
    humedad: float = Field(..., example=80.5)
    fecha_hora: Optional[datetime] = None

security = HTTPBearer()

def verificar_jwt(credentials: HTTPAuthorizationCredentials = Depends(security)):
    token = credentials.credentials
    try:
        payload = jwt.decode(token, JWT_SECRET_KEY, algorithms=[JWT_ALGORITHM])
        return payload
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Token JWT expirado")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Token JWT inválido")

def parse_fecha(fecha_str: Optional[str], end_of_day: bool = False) -> Optional[datetime]:
    if not fecha_str:
        return None
    try:
        if len(fecha_str) == 10:
            dt = datetime.strptime(fecha_str, "%Y-%m-%d")
            return dt.replace(hour=23, minute=59, second=59) if end_of_day else dt.replace(hour=0, minute=0, second=0)
        return datetime.fromisoformat(fecha_str.replace("Z", ""))
    except ValueError:
        raise HTTPException(status_code=400, detail=f"Formato de fecha inválido: {fecha_str}. Use YYYY-MM-DD o ISO-8601.")

# ==========================================================
# 1. ENDPOINTS PÚBLICOS DE SOLO LECTURA (SIN JWT)
# ==========================================================

@app.get("/api/lecturas/ultima", response_model=Optional[LecturaPublica], tags=["Lecturas Públicas"])
def obtener_ultima_lectura(
    sensor_id: str = Query(..., description="Identificador del dispositivo (ej. estacion_01)"),
    db: Session = Depends(get_db)
):
    lectura = (
        db.query(LecturaDB)
        .filter(LecturaDB.sensor_id == sensor_id)
        .order_by(LecturaDB.fecha_hora.desc(), LecturaDB.id.desc())
        .first()
    )
    if not lectura:
        raise HTTPException(status_code=404, detail=f"No existen lecturas registradas para el dispositivo '{sensor_id}'")
    return lectura

@app.get("/api/lecturas", response_model=PaginacionLecturas, tags=["Lecturas Públicas"])
def listar_lecturas_historicas(
    sensor_id: str = Query(..., description="Identificador del dispositivo"),
    fecha_inicio: Optional[str] = Query(None, description="Fecha inicial (YYYY-MM-DD)"),
    fecha_fin: Optional[str] = Query(None, description="Fecha final (YYYY-MM-DD)"),
    page: int = Query(1, ge=1, description="Número de página (inicia en 1)"),
    limit: int = Query(10, ge=1, le=100, description="Cantidad de registros por página"),
    db: Session = Depends(get_db)
):
    query = db.query(LecturaDB).filter(LecturaDB.sensor_id == sensor_id)
    dt_inicio = parse_fecha(fecha_inicio, end_of_day=False)
    dt_fin = parse_fecha(fecha_fin, end_of_day=True)

    if dt_inicio:
        query = query.filter(LecturaDB.fecha_hora >= dt_inicio)
    if dt_fin:
        query = query.filter(LecturaDB.fecha_hora <= dt_fin)

    total = query.count()
    total_paginas = max(1, math.ceil(total / limit))
    offset = (page - 1) * limit

    registros = (
        query.order_by(LecturaDB.fecha_hora.desc(), LecturaDB.id.desc())
        .offset(offset)
        .limit(limit)
        .all()
    )

    return PaginacionLecturas(
        sensor_id=sensor_id,
        page=page,
        limit=limit,
        total_registros=total,
        total_paginas=total_paginas,
        datos=registros
    )

@app.get("/api/lecturas/promedios", response_model=List[PromedioDiario], tags=["Lecturas Públicas"])
def obtener_promedios_diarios(
    sensor_id: str = Query(..., description="Identificador del dispositivo"),
    fecha_inicio: Optional[str] = Query(None, description="Fecha inicial (YYYY-MM-DD)"),
    fecha_fin: Optional[str] = Query(None, description="Fecha final (YYYY-MM-DD)"),
    db: Session = Depends(get_db)
):
    query = db.query(
        func.date(LecturaDB.fecha_hora).label("dia"),
        func.avg(LecturaDB.temperatura).label("temp_prom"),
        func.avg(LecturaDB.humedad).label("hum_prom"),
        func.count(LecturaDB.id).label("total")
    ).filter(LecturaDB.sensor_id == sensor_id)

    dt_inicio = parse_fecha(fecha_inicio, end_of_day=False)
    dt_fin = parse_fecha(fecha_fin, end_of_day=True)

    if dt_inicio:
        query = query.filter(LecturaDB.fecha_hora >= dt_inicio)
    if dt_fin:
        query = query.filter(LecturaDB.fecha_hora <= dt_fin)

    filas = query.group_by(func.date(LecturaDB.fecha_hora)).order_by(func.date(LecturaDB.fecha_hora).asc()).all()

    return [
        PromedioDiario(
            fecha=str(fila.dia),
            temperatura_promedio=round(float(fila.temp_prom), 2),
            humedad_promedio=round(float(fila.hum_prom), 2),
            cantidad_lecturas=int(fila.total)
        )
        for fila in filas
    ]

# ==========================================================
# 2. ENDPOINTS PROTEGIDOS CON JWT (ESCRITURA / DISPOSITIVO)
# ==========================================================

@app.post("/api/auth/token", tags=["Autenticación IoT"])
def generar_token_dispositivo(req: TokenRequest):
    if req.api_key != DEVICE_API_KEY:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Credenciales de dispositivo inválidas")
    exp = datetime.now(timezone.utc) + timedelta(hours=12)
    token = jwt.encode({"sub": req.sensor_id, "exp": exp}, JWT_SECRET_KEY, algorithm=JWT_ALGORITHM)
    return {"access_token": token, "token_type": "bearer"}

@app.post("/api/lecturas", response_model=LecturaPublica, status_code=201, tags=["Escritura Protegida (JWT)"])
def registrar_lectura(
    payload: LecturaCreate,
    db: Session = Depends(get_db),
    _user: dict = Depends(verificar_jwt)
):
    nueva = LecturaDB(
        sensor_id=payload.sensor_id,
        temperatura=payload.temperatura,
        humedad=payload.humedad,
        fecha_hora=payload.fecha_hora.replace(tzinfo=None) if payload.fecha_hora else datetime.now(timezone.utc).replace(tzinfo=None)
    )
    db.add(nueva)
    db.commit()
    db.refresh(nueva)
    return nueva

@app.put("/api/lecturas/{lectura_id}", response_model=LecturaPublica, tags=["Escritura Protegida (JWT)"])
def actualizar_lectura(
    lectura_id: int,
    payload: LecturaCreate,
    db: Session = Depends(get_db),
    _user: dict = Depends(verificar_jwt)
):
    registro = db.query(LecturaDB).filter(LecturaDB.id == lectura_id).first()
    if not registro:
        raise HTTPException(status_code=404, detail="Lectura no encontrada")
    registro.sensor_id = payload.sensor_id
    registro.temperatura = payload.temperatura
    registro.humedad = payload.humedad
    if payload.fecha_hora:
        registro.fecha_hora = payload.fecha_hora.replace(tzinfo=None)
    db.commit()
    db.refresh(registro)
    return registro
