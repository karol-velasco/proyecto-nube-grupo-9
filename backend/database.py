from motor.motor_asyncio import AsyncIOMotorClient
from decouple import config

MONGODB_URL = config("MONGODB_URL", default="mongodb://localhost:27017")
DATABASE_NAME = config("DATABASE_NAME", default="adso_db")

client = AsyncIOMotorClient(MONGODB_URL)
coleccion_paquetes = client[DATABASE_NAME]["paquetes"]

#Referencia de la segunda colección
coleccion_reservas = client[DATABASE_NAME]["reservas_viaje"]


async def verificar_conexion():
    await client.admin.command("ping")
    print(f"[OK] Conectado a MongoDB: {DATABASE_NAME} (paquetes y reservas_viaje)")