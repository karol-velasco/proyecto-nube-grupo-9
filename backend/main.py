from datetime import datetime
from typing import List
from bson import ObjectId
from fastapi import FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware

from database import coleccion_paquetes, verificar_conexion, coleccion_reservas
from models import Tour, TourCreate, TourUpdate, ReservaViaje, ReservaViajeCreate

app = FastAPI(title='API Agencia de Viajes "Ruta Azul"')

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
async def startup():
    await verificar_conexion()


def a_object_id(id: str) -> ObjectId:
    if not ObjectId.is_valid(id):
        raise HTTPException(status_code=400, detail="ID inválido.")
    return ObjectId(id)


@app.get("/")
async def root():
    return {"mensaje": 'API Agencia de Viajes "Ruta Azul"', "docs": "/docs"}


# =============================================================================
# Colección 1: Catálogo Maestro (paquetes)
# =============================================================================
@app.get("/paquetes", response_model=List[Tour], tags=["Paquetes (Catálogo)"])
async def listar_paquetes():
    """Lista todos los paquetes turísticos ordenados del más reciente al más antiguo."""
    cursor = coleccion_paquetes.find().sort("fecha_creacion", -1)
    return [doc async for doc in cursor]


@app.post("/paquetes", response_model=Tour, status_code=status.HTTP_201_CREATED, tags=["Paquetes (Catálogo)"])
async def crear_paquete(tour: TourCreate):
    """Registra un nuevo paquete turístico en la colección paquetes."""
    datos = tour.model_dump()
    datos["destino"] = datos["destino"].strip()
    datos["fecha_creacion"] = datetime.now()
    res = await coleccion_paquetes.insert_one(datos)
    return await coleccion_paquetes.find_one({"_id": res.inserted_id})


@app.put("/paquetes/{id}", response_model=Tour, tags=["Paquetes (Catálogo)"])
async def actualizar_paquete(id: str, cambios: TourUpdate):
    """Actualiza datos o cambia el estado de disponibilidad (cupos_abiertos) de un paquete."""
    oid = a_object_id(id)
    datos = cambios.model_dump(exclude_unset=True)
    if datos:
        await coleccion_paquetes.update_one({"_id": oid}, {"$set": datos})
    paquete = await coleccion_paquetes.find_one({"_id": oid})
    if not paquete:
        raise HTTPException(status_code=404, detail="Paquete no encontrado.")
    return paquete


@app.delete("/paquetes/{id}", tags=["Paquetes (Catálogo)"])
async def eliminar_paquete(id: str):
    """Elimina un paquete existente validando su ObjectId (retorna 404 si no existe)."""
    res = await coleccion_paquetes.delete_one({"_id": a_object_id(id)})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Paquete no encontrado.")
    return {"mensaje": "Paquete eliminado correctamente."}


# =============================================================================
# Colección 2: Operaciones / Movimientos (reservas_viaje)
# =============================================================================
@app.get("/reservas_viaje", response_model=List[ReservaViaje], tags=["Reservas de Viaje (Operaciones)"])
async def listar_reservas():
    """Lista todas las reservas registradas en la colección reservas_viaje."""
    cursor = coleccion_reservas.find().sort("fecha_reserva", -1)
    return [doc async for doc in cursor]


@app.post("/reservas_viaje", response_model=ReservaViaje, status_code=status.HTTP_201_CREATED, tags=["Reservas de Viaje (Operaciones)"])
async def crear_reserva(reserva: ReservaViajeCreate):
    """Registra una reserva validando previamente que el tour_id exista en paquetes."""
    tour_oid = a_object_id(reserva.tour_id)
    paquete_existe = await coleccion_paquetes.find_one({"_id": tour_oid})
    if not paquete_existe:
        raise HTTPException(
            status_code=404,
            detail="El paquete turístico (tour_id) no existe en el catálogo.",
        )

    datos = reserva.model_dump()
    datos["pasajero"] = datos["pasajero"].strip()
    datos["fecha_reserva"] = datetime.now()
    res = await coleccion_reservas.insert_one(datos)
    return await coleccion_reservas.find_one({"_id": res.inserted_id})


# =============================================================================
# Analítica en Tiempo Real (Dashboard)
# =============================================================================
@app.get("/estadisticas", tags=["Estadísticas"])
async def obtener_estadisticas():
    """Calcula en vivo las métricas clave del negocio desde MongoDB Atlas."""
    total_catalogo = await coleccion_paquetes.count_documents({})
    activos_disponibles = await coleccion_paquetes.count_documents({"cupos_abiertos": True})
    inactivos_agotados = await coleccion_paquetes.count_documents({"cupos_abiertos": False})
    total_operaciones = await coleccion_reservas.count_documents({})
    return {
        "total_catalogo": total_catalogo,
        "activos_disponibles": activos_disponibles,
        "inactivos_agotados": inactivos_agotados,
        "total_operaciones": total_operaciones,
    }