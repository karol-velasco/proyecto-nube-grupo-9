from datetime import datetime
from typing import List
from bson import ObjectId
from fastapi import FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware

from database import coleccion_paquetes, verificar_conexion
from models import Tour, TourCreate, TourUpdate

app = FastAPI(title='API Agencia de Viajes "Ruta Azul"')

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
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


@app.get("/paquetes", response_model=List[Tour])
async def listar_paquetes():
    cursor = coleccion_paquetes.find().sort("fecha_creacion", -1)
    return [doc async for doc in cursor]


@app.post("/paquetes", response_model=Tour, status_code=status.HTTP_201_CREATED)
async def crear_paquete(tour: TourCreate):
    datos = tour.model_dump()
    datos["destino"] = datos["destino"].strip()
    datos["fecha_creacion"] = datetime.now()
    res = await coleccion_paquetes.insert_one(datos)
    return await coleccion_paquetes.find_one({"_id": res.inserted_id})


@app.put("/paquetes/{id}", response_model=Tour)
async def actualizar_paquete(id: str, cambios: TourUpdate):
    oid = a_object_id(id)
    datos = cambios.model_dump(exclude_unset=True)
    if datos:
        await coleccion_paquetes.update_one({"_id": oid}, {"$set": datos})
    paquete = await coleccion_paquetes.find_one({"_id": oid})
    if not paquete:
        raise HTTPException(status_code=404, detail="Paquete no encontrado.")
    return paquete


@app.delete("/paquetes/{id}")
async def eliminar_paquete(id: str):
    res = await coleccion_paquetes.delete_one({"_id": a_object_id(id)})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Paquete no encontrado.")
    return {"mensaje": "Paquete eliminado correctamente."}
