# Agencia de Viajes "Ruta Azul" — Capstone Full-Stack en Producción

Proyecto integrador de cierre de Trimestre IV (**SENA — Centro de Biotecnología Agropecuaria, Ficha 3409609 — Grupo 9**).

## Integrantes
* **Cristian Tunaroza**
* **Karol Velasco**

## Descripción del Proyecto
Aplicación web empresarial Full-Stack en producción (cero `localhost`) para la gestión del catálogo de paquetes turísticos de la **Agencia de Viajes "Ruta Azul"** (`paquetes`) y el registro de operaciones de reserva (`reservas_viaje`), con control de acceso visual (**Modo Público** vs. **Modo Gestión**), métricas en tiempo real e interoperabilidad cruzada con la API del equipo aliado (**Grupo 11 — Hotel Boutique "El Mirador"**).

## Enlaces en Producción

**Frontend (Vercel)** 
https://proyecto-nube-grupo-9-frontend.vercel.app/

**Backend API (Render)** https://proyecto-nube-grupo-9.onrender.com 

**Documentación Swagger (`/docs`)** https://proyecto-nube-grupo-9.onrender.com/docs 

**API Equipo Aliado (G11 — Hotel El Mirador)** https://hotel-el-mirador.onrender.com/reservas 

**Repositorio GitHub** https://github.com/karol-velasco/proyecto-nube-grupo-9 

## Arquitectura del Sistema
* **Base de Datos (MongoDB Atlas):** Base de datos dedicada con dos colecciones relacionadas lógicamente:
  * `paquetes` *(Catálogo Maestro)*: `destino`, `duracion_dias`, `precio_persona`, `cupos_abiertos`, `descripcion`, `imagen_url` (solo enlaces `https://...`).
  * `reservas_viaje` *(Operaciones / Movimientos)*: `tour_id` (validado contra `paquetes`, HTTP `404` si no existe), `pasajero`, `cupos_reservados`, `total`.
* **Backend (FastAPI + Motor + Pydantic en Render):**
  * CRUD completo en `/paquetes` (`GET`, `POST`, `PUT`, `DELETE`).
  * Gestión de operaciones en `/reservas_viaje` (`GET`, `POST`).
  * Analítica en tiempo real en `GET /estadisticas`.
  * Validaciones estrictas con Pydantic (`Field`, HTTP `422`), CORS configurado y credenciales mediante variables de entorno (`MONGODB_URL`, `DATABASE_NAME`).
* **Frontend (HTML5 + CSS3 + JavaScript Vanilla en Vercel):**
  * Diseño 100% responsive (`375px`, `768px`, `1366px`).
  * **Modo Público:** catálogo con filtros dinámicos (`Destinos`, `Con Cupo`, `Agotados`) y sección **Servicios Aliados** (`fetch` con `try / catch`).
  * **Modo Gestión:** protegido por clave administrativa (`admin2026`), desbloquea el Panel de Estadísticas, formularios de creación/edición de paquetes, registro de reservas y botones editar/eliminar.

## Instrucciones de Ejecución Local

### 1. Backend (FastAPI)
```bash
cd backend
pip install -r requirements.txt
```
Crea un archivo `backend/.env` con tus variables:
```env
MONGODB_URL=mongodb+srv://<usuario>:<clave>@<cluster>.mongodb.net/?retryWrites=true&w=majority
DATABASE_NAME=adso_db
```
Inicia el servidor:
```bash
uvicorn main:app --reload
```
La documentación interactiva quedará en `http://127.0.0.1:8000/docs`.

### 2. Frontend
Abre `frontend/index.html` con **Live Server** (VS Code) o cualquier servidor estático. En producción consume directamente el backend desplegado en Render.