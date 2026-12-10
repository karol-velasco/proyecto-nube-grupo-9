// ANTES (Local):
// const API_URL = "http://127.0.0.1:8000/paquetes";
// =========================================================================
// CONFIGURACIÓN DE ENDPOINTS EN PRODUCCIÓN (CERO LOCALHOST)
// =========================================================================
const API_BASE = "https://proyecto-nube-grupo-9.onrender.com";
const API_URL = `${API_BASE}/paquetes`;
const API_RESERVAS_URL = `${API_BASE}/reservas_viaje`;
const API_ESTADISTICAS_URL = `${API_BASE}/estadisticas`;

// URL pública del servidor Backend del Equipo Aliado (Grupo 11 - Hotel El Mirador)
const API_ALIADO_URL = "https://hotel-el-mirador.onrender.com/habitaciones/disponibles";

const CLAVE_ADMIN = "admin2026";
const IMAGEN_FALLBACK = "img/logo-ruta-azul.jpg";

// =========================================================================
// ESTADO DE LA APLICACIÓN
// =========================================================================
let paquetes = [];
let reservas = [];
let filtroActual = "todos";
let modoGestion = false;

// Referencias al DOM
const seccionDashboard = document.getElementById("seccion-dashboard");
const seccionFormulario = document.getElementById("seccion-formulario");
const seccionCatalogo = document.getElementById("seccion-catalogo");
const seccionReservas = document.getElementById("seccion-reservas");

const formPaquete = document.getElementById("form-paquete");
const tituloFormPaquete = document.getElementById("titulo-form-paquete");
const inputPaqueteId = document.getElementById("paquete-id");
const contenedor = document.getElementById("contenedor-paquetes");
const contador = document.getElementById("contador");
const inputImagenUrl = document.getElementById("imagen-url");
const previewBox = document.getElementById("preview-box");
const imagenPreview = document.getElementById("imagen-preview");

// Botones Navbar / Admin
const btnCrear = document.getElementById("btn-crear");
const btnModoAdmin = document.getElementById("btn-modo-admin");
const btnCerrarAdmin = document.getElementById("btn-cerrar-admin");
const btnRefrescarStats = document.getElementById("btn-refrescar-stats");

// Modal Admin
const modalAdmin = document.getElementById("modal-admin");
const formClaveAdmin = document.getElementById("form-clave-admin");
const inputClaveAdmin = document.getElementById("input-clave-admin");
const errorClave = document.getElementById("error-clave");
const btnCancelarModal = document.getElementById("btn-cancelar-modal");

// Formulario Colección 2 (Reservas de Viaje)
const formReserva = document.getElementById("form-reserva");
const selectReservaTour = document.getElementById("reserva-tour-id");
const inputReservaPasajero = document.getElementById("reserva-pasajero");
const inputReservaCupos = document.getElementById("reserva-cupos");
const inputReservaTotal = document.getElementById("reserva-total");
const listaReservas = document.getElementById("lista-reservas");

// =========================================================================
// INICIALIZACIÓN (ARRANCA SIEMPRE EN MODO PÚBLICO)
// =========================================================================
document.addEventListener("DOMContentLoaded", () => {
    desactivarModoGestion();
    obtenerPaquetes();
    cargarServiciosAliados();

    const btnRecargarAliados = document.getElementById("btn-recargar-aliados");
    if (btnRecargarAliados) {
        btnRecargarAliados.addEventListener("click", cargarServiciosAliados);
    }
});

// Eventos formularios y navegación
formPaquete.addEventListener("submit", guardarPaquete);
formReserva.addEventListener("submit", crearReserva);
btnCrear.addEventListener("click", () => abrirFormulario());
document.getElementById("btn-cancelar").addEventListener("click", ocultarFormulario);
document.getElementById("btn-cancelar-top").addEventListener("click", ocultarFormulario);
btnRefrescarStats.addEventListener("click", cargarEstadisticas);

// Eventos Modo Gestión / Modal
btnModoAdmin.addEventListener("click", abrirModalAdmin);
btnCerrarAdmin.addEventListener("click", desactivarModoGestion);
btnCancelarModal.addEventListener("click", cerrarModalAdmin);
formClaveAdmin.addEventListener("submit", validarClaveAdmin);

// Auto-cálculo sugerido del total de reserva (precio_persona * cupos)
selectReservaTour.addEventListener("change", calcularTotalSugerido);
inputReservaCupos.addEventListener("input", calcularTotalSugerido);

document.getElementById("brand-home").addEventListener("click", (e) => {
    e.preventDefault();
    ocultarFormulario();
    cambiarFiltro("todos");
});

document.querySelectorAll(".nav-link").forEach((link) => {
    link.addEventListener("click", (e) => {
        e.preventDefault();
        ocultarFormulario();
        cambiarFiltro(link.dataset.filtro);
    });
});

// Vista previa en vivo de la URL de imagen
inputImagenUrl.addEventListener("input", () => {
    const url = inputImagenUrl.value.trim();
    if (/^https?:\/\/.+/i.test(url)) {
        imagenPreview.src = url;
        previewBox.classList.remove("oculto");
    } else {
        previewBox.classList.add("oculto");
        imagenPreview.src = "";
    }
});

imagenPreview.addEventListener("error", () => {
    imagenPreview.src = IMAGEN_FALLBACK;
});

// =========================================================================
// CONTROL DE ACCESO VISUAL (MODO PÚBLICO VS. MODO GESTIÓN)
// =========================================================================
function abrirModalAdmin() {
    inputClaveAdmin.value = "";
    errorClave.classList.add("oculto");
    modalAdmin.classList.remove("oculto");
    modalAdmin.setAttribute("aria-hidden", "false");
    inputClaveAdmin.focus();
}

function cerrarModalAdmin() {
    modalAdmin.classList.add("oculto");
    modalAdmin.setAttribute("aria-hidden", "true");
    inputClaveAdmin.value = "";
    errorClave.classList.add("oculto");
}

function validarClaveAdmin(e) {
    e.preventDefault();
    if (inputClaveAdmin.value.trim() === CLAVE_ADMIN) {
        cerrarModalAdmin();
        activarModoGestion();
    } else {
        errorClave.classList.remove("oculto");
        inputClaveAdmin.select();
    }
}

function establecerCamposContenedor(formulario, deshabilitado) {
    formulario.querySelectorAll("input, textarea, select, button").forEach((el) => {
        el.disabled = deshabilitado;
    });
}

function activarModoGestion() {
    modoGestion = true;

    btnModoAdmin.classList.add("oculto");
    btnCerrarAdmin.classList.remove("oculto");
    btnCrear.classList.remove("oculto");
    btnCrear.disabled = false;

    seccionDashboard.classList.remove("oculto");
    seccionDashboard.setAttribute("aria-hidden", "false");

    seccionReservas.classList.remove("oculto");
    seccionReservas.setAttribute("aria-hidden", "false");
    establecerCamposContenedor(formReserva, false);

    poblarSelectPaquetes();
    renderizar();
    cargarEstadisticas();
    obtenerReservas();
}

function desactivarModoGestion() {
    modoGestion = false;

    btnModoAdmin.classList.remove("oculto");
    btnCerrarAdmin.classList.add("oculto");
    btnCrear.classList.add("oculto");
    btnCrear.disabled = true;

    seccionDashboard.classList.add("oculto");
    seccionDashboard.setAttribute("aria-hidden", "true");

    seccionReservas.classList.add("oculto");
    seccionReservas.setAttribute("aria-hidden", "true");
    formReserva.reset();
    establecerCamposContenedor(formReserva, true);

    ocultarFormulario();
    renderizar();
}

// =========================================================================
// FORMULARIO DE PAQUETES (CREAR Y EDITAR)
// =========================================================================
function abrirFormulario(paqueteEditar = null) {
    if (!modoGestion) return;

    establecerCamposContenedor(formPaquete, false);

    if (paqueteEditar) {
        tituloFormPaquete.innerHTML = '<i class="fa-solid fa-pen-to-square"></i> Editar Paquete Turístico';
        inputPaqueteId.value = paqueteEditar._id;
        document.getElementById("destino").value = paqueteEditar.destino;
        document.getElementById("duracion_dias").value = paqueteEditar.duracion_dias;
        document.getElementById("precio_persona").value = paqueteEditar.precio_persona;
        inputImagenUrl.value = paqueteEditar.imagen_url || "";
        document.getElementById("descripcion").value = paqueteEditar.descripcion || "";
        document.getElementById("cupos_abiertos").checked = Boolean(paqueteEditar.cupos_abiertos);

        if (/^https?:\/\/.+/i.test(inputImagenUrl.value.trim())) {
            imagenPreview.src = inputImagenUrl.value.trim();
            previewBox.classList.remove("oculto");
        }
    } else {
        tituloFormPaquete.innerHTML = '<i class="fa-solid fa-suitcase-rolling"></i> Crear Paquete Turístico';
        formPaquete.reset();
        inputPaqueteId.value = "";
        document.getElementById("cupos_abiertos").checked = true;
        previewBox.classList.add("oculto");
        imagenPreview.src = "";
    }

    seccionFormulario.classList.remove("oculto");
    seccionFormulario.setAttribute("aria-hidden", "false");
    seccionCatalogo.classList.add("oculto");
    document.getElementById("destino").focus();
}

function ocultarFormulario() {
    formPaquete.reset();
    inputPaqueteId.value = "";
    document.getElementById("cupos_abiertos").checked = true;
    previewBox.classList.add("oculto");
    imagenPreview.src = "";
    establecerCamposContenedor(formPaquete, true);
    seccionFormulario.classList.add("oculto");
    seccionFormulario.setAttribute("aria-hidden", "true");
    seccionCatalogo.classList.remove("oculto");
}

function editarPaquete(id) {
    if (!modoGestion) return;
    const paquete = paquetes.find((p) => p._id === id);
    if (!paquete) return;
    abrirFormulario(paquete);
}

// =========================================================================
// CRUD COLECCIÓN 1: PAQUETES
// =========================================================================
async function obtenerPaquetes() {
    contenedor.innerHTML = '<p class="empty-state">Cargando paquetes turísticos...</p>';
    try {
        const res = await fetch(API_URL);
        if (!res.ok) throw new Error("Error HTTP " + res.status);
        paquetes = await res.json();
        poblarSelectPaquetes();
        renderizar();
        if (modoGestion) {
            cargarEstadisticas();
        }
    } catch {
        contenedor.innerHTML = `<p class="empty-state">No se pudo conectar con la API en ${API_BASE}</p>`;
    }
}

async function guardarPaquete(e) {
    e.preventDefault();
    if (!modoGestion) return;

    const idEditar = inputPaqueteId.value.trim();
    const payload = {
        destino: document.getElementById("destino").value.trim(),
        duracion_dias: parseInt(document.getElementById("duracion_dias").value, 10),
        precio_persona: parseFloat(document.getElementById("precio_persona").value),
        descripcion: document.getElementById("descripcion").value.trim() || null,
        cupos_abiertos: document.getElementById("cupos_abiertos").checked,
        imagen_url: inputImagenUrl.value.trim(),
    };

    const btnGuardar = document.getElementById("btn-guardar");
    btnGuardar.disabled = true;

    try {
        const url = idEditar ? `${API_URL}/${idEditar}` : API_URL;
        const metodo = idEditar ? "PUT" : "POST";

        const res = await fetch(url, {
            method: metodo,
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
        });

        if (!res.ok) {
            alert("Error al guardar el paquete. Verifica que los datos y la URL https:// sean válidos.");
            btnGuardar.disabled = false;
            return;
        }

        ocultarFormulario();
        cambiarFiltro("todos");
        await obtenerPaquetes();
    } catch {
        alert("No se pudo conectar con la API para guardar el paquete.");
        btnGuardar.disabled = false;
    }
}

async function cambiarEstado(id, estadoActual) {
    if (!modoGestion) return;
    try {
        await fetch(`${API_URL}/${id}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ cupos_abiertos: !estadoActual }),
        });
        await obtenerPaquetes();
    } catch {
        alert("No se pudo actualizar el estado del paquete.");
    }
}

async function eliminarPaquete(id) {
    if (!modoGestion) return;
    if (!confirm("¿Deseas eliminar este paquete turístico?")) return;
    try {
        await fetch(`${API_URL}/${id}`, { method: "DELETE" });
        await obtenerPaquetes();
    } catch {
        alert("No se pudo eliminar el paquete.");
    }
}

// =========================================================================
// FILTROS Y RENDERIZADO DE TARJETAS
// =========================================================================
function cambiarFiltro(nuevo) {
    filtroActual = nuevo;
    document.querySelectorAll(".nav-link").forEach((l) => {
        l.classList.toggle("active", l.dataset.filtro === filtroActual);
    });
    renderizar();
}

function renderizar() {
    const lista = paquetes.filter((p) =>
        filtroActual === "con_cupo"
            ? p.cupos_abiertos
            : filtroActual === "agotados"
            ? !p.cupos_abiertos
            : true
    );

    contador.textContent = `${lista.length} de ${paquetes.length} Paquetes`;

    if (lista.length === 0) {
        contenedor.innerHTML = '<p class="empty-state">No hay paquetes turísticos en esta vista.</p>';
        return;
    }

    contenedor.innerHTML = lista.map((p) => {
        const img = p.imagen_url || IMAGEN_FALLBACK;
        const precio = new Intl.NumberFormat("es-CO").format(p.precio_persona);

        const accionesAdmin = modoGestion
            ? `
                <div class="tour-actions">
                    <button class="btn btn-primary" onclick="editarPaquete('${p._id}')">
                        <i class="fa-solid fa-pen"></i> Editar
                    </button>
                    <button class="btn ${p.cupos_abiertos ? "btn-warning" : "btn-success"}"
                        onclick="cambiarEstado('${p._id}', ${p.cupos_abiertos})">
                        <i class="fa-solid ${p.cupos_abiertos ? "fa-lock" : "fa-check"}"></i>
                        ${p.cupos_abiertos ? "Agotado" : "Abrir Cupo"}
                    </button>
                    <button class="btn btn-danger" onclick="eliminarPaquete('${p._id}')">
                        <i class="fa-solid fa-trash"></i> Eliminar
                    </button>
                </div>`
            : "";

        return `
            <article class="tour-card">
                <img src="${img}" alt="${p.destino}" class="tour-img" onerror="this.src='${IMAGEN_FALLBACK}'">
                <div class="tour-body">
                    <div class="tour-top">
                        <h3>${p.destino}</h3>
                        <span class="badge ${p.cupos_abiertos ? "badge-open" : "badge-sold"}">
                            ${p.cupos_abiertos ? "Con Cupo" : "Agotado"}
                        </span>
                    </div>
                    <p class="tour-meta">${p.duracion_dias} días · $${precio} COP</p>
                    <p class="tour-desc">${p.descripcion || "Paquete turístico Ruta Azul."}</p>
                </div>
                ${accionesAdmin}
            </article>`;
    }).join("");
}

// =========================================================================
// COLECCIÓN 2: RESERVAS DE VIAJE (reservas_viaje)
// =========================================================================
function poblarSelectPaquetes() {
    const valorActual = selectReservaTour.value;
    selectReservaTour.innerHTML = '<option value="">Selecciona un paquete...</option>';

    paquetes.forEach((p) => {
        const option = document.createElement("option");
        option.value = p._id;
        const precio = new Intl.NumberFormat("es-CO").format(p.precio_persona);
        option.textContent = `${p.destino} ($${precio} COP)`;
        selectReservaTour.appendChild(option);
    });

    if (valorActual) {
        selectReservaTour.value = valorActual;
    }
}

function calcularTotalSugerido() {
    const paquete = paquetes.find((p) => p._id === selectReservaTour.value);
    const cupos = parseInt(inputReservaCupos.value, 10);
    if (paquete && cupos > 0) {
        inputReservaTotal.value = paquete.precio_persona * cupos;
    }
}

async function obtenerReservas() {
    if (!modoGestion) return;
    listaReservas.innerHTML = '<p class="mensaje-estado">Cargando reservas...</p>';
    try {
        const res = await fetch(API_RESERVAS_URL);
        if (!res.ok) throw new Error("Error HTTP " + res.status);
        reservas = await res.json();
        renderizarReservas();
    } catch {
        listaReservas.innerHTML = '<p class="mensaje-estado">No se pudieron cargar las reservas registradas.</p>';
    }
}

function renderizarReservas() {
    if (reservas.length === 0) {
        listaReservas.innerHTML = '<p class="mensaje-estado">Aún no hay reservas registradas.</p>';
        return;
    }

    listaReservas.innerHTML = reservas.map((r) => {
        const paquete = paquetes.find((p) => p._id === r.tour_id);
        const nombreDestino = paquete ? paquete.destino : `Tour ID: ${r.tour_id}`;
        const totalFormateado = new Intl.NumberFormat("es-CO").format(r.total);
        return `
            <article class="reserva-item">
                <strong>${r.pasajero}</strong>
                <span><i class="fa-solid fa-map-location-dot"></i> ${nombreDestino}</span>
                <span><i class="fa-solid fa-users"></i> ${r.cupos_reservados} cupo(s) · $${totalFormateado} COP</span>
            </article>`;
    }).join("");
}

async function crearReserva(e) {
    e.preventDefault();
    if (!modoGestion) return;

    const nuevaReserva = {
        tour_id: selectReservaTour.value,
        pasajero: inputReservaPasajero.value.trim(),
        cupos_reservados: parseInt(inputReservaCupos.value, 10),
        total: parseFloat(inputReservaTotal.value),
    };

    const btnReserva = document.getElementById("btn-guardar-reserva");
    btnReserva.disabled = true;

    try {
        const res = await fetch(API_RESERVAS_URL, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(nuevaReserva),
        });

        if (!res.ok) {
            alert("Error al registrar la reserva. Verifica que el paquete exista y los valores sean positivos.");
            btnReserva.disabled = false;
            return;
        }

        formReserva.reset();
        btnReserva.disabled = false;
        await obtenerReservas();
        await cargarEstadisticas();
    } catch {
        alert("No se pudo conectar con la API para registrar la reserva.");
        btnReserva.disabled = false;
    }
}

// =========================================================================
// PANEL DE INDICADORES (GET /estadisticas)
// =========================================================================
async function cargarEstadisticas() {
    if (!modoGestion) return;
    try {
        const res = await fetch(API_ESTADISTICAS_URL);
        if (!res.ok) throw new Error("Error HTTP " + res.status);
        const stats = await res.json();

        document.getElementById("stat-total-catalogo").textContent = stats.total_catalogo ?? 0;
        document.getElementById("stat-activos").textContent = stats.activos_disponibles ?? 0;
        document.getElementById("stat-inactivos").textContent = stats.inactivos_agotados ?? 0;
        document.getElementById("stat-operaciones").textContent = stats.total_operaciones ?? 0;
    } catch (error) {
        console.error("Error consultando estadísticas:", error);
    }
}

// =========================================================================
// CONSUMO DE API EXTERNA (INTEROPERABILIDAD ENTRE SERVICIOS)
// =========================================================================
async function cargarServiciosAliados() {
    const contenedorAliados = document.getElementById("contenedor-aliados");
    const estadoAliados = document.getElementById("estado-aliados");

    if (!contenedorAliados || !estadoAliados) return;

    estadoAliados.style.display = "block";
    estadoAliados.textContent = "Consultando catálogo en vivo del servidor aliado...";
    contenedorAliados.innerHTML = "";

    try {
        const respuesta = await fetch(API_ALIADO_URL);
        if (!respuesta.ok) {
            throw new Error(`El servidor aliado respondió con estado HTTP ${respuesta.status}`);
        }

        const datosExternos = await respuesta.json();
        if (!Array.isArray(datosExternos) || datosExternos.length === 0) {
            estadoAliados.textContent = "El servicio aliado está en línea, pero aún no tiene registros publicados.";
            return;
        }

        estadoAliados.style.display = "none";

        const muestraAliados = [...datosExternos]
            .sort((a, b) => new Date(b.fecha_creacion || 0) - new Date(a.fecha_creacion || 0))
            .slice(0, 4);

        muestraAliados.forEach((item) => {
            const titulo = item.huesped || "Huésped Aliado";
            const detalle = item.numero_habitacion ? `Habitación ${item.numero_habitacion}` : "Habitación asignada";
            const noches = item.noches ? `${item.noches} noche(s)` : "";
            const estadoCheckIn = item.check_in_listo ? "Check-in listo" : "Check-in pendiente";
            const imagen = item.imagen_url || IMAGEN_FALLBACK;

            const tarjeta = document.createElement("article");
            tarjeta.className = "card tarjeta-aliada";
            tarjeta.innerHTML = `
                <span class="etiqueta-origen">Aliado Externo</span>
                <img src="${imagen}" alt="${titulo}" class="card-img"
                     onerror="this.src='${IMAGEN_FALLBACK}'">
                <div class="card-body">
                    <h3>${titulo}</h3>
                    <p>${detalle} • ${estadoCheckIn}</p>
                    ${noches ? `<p class="precio"><strong>Estadía:</strong> ${noches}</p>` : ""}
                </div>
            `;
            contenedorAliados.appendChild(tarjeta);
        });
    } catch (error) {
        console.error("Error de interoperabilidad con API aliada:", error);
        estadoAliados.style.display = "block";
        estadoAliados.innerHTML = `
            No fue posible cargar los servicios aliados en este momento
            (el servidor externo puede estar iniciando).
            <br><small>Detalle técnico: ${error.message}</small>
        `;
    }
}