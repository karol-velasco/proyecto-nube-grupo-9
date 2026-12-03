// ANTES (Local):
// const API_URL = "http://127.0.0.1:8000/paquetes";

// AHORA (En la nube - Render):
const API_URL = "https://proyecto-nube-grupo-9.onrender.com/paquetes";

// 2. URL pública del servidor Backend del Equipo Aliado (según la Matriz) 
const API_ALIADO_URL = "https://hotel-el-mirador.onrender.com/reservas"; 

const IMAGEN_FALLBACK = "img/logo-ruta-azul.jpg";

let paquetes = [];
let filtroActual = "todos";

const seccionFormulario = document.getElementById("seccion-formulario");
const seccionCatalogo = document.getElementById("seccion-catalogo");
const form = document.getElementById("form-paquete");
const contenedor = document.getElementById("contenedor-paquetes");
const contador = document.getElementById("contador");
const inputImagenUrl = document.getElementById("imagen-url");
const previewBox = document.getElementById("preview-box");
const imagenPreview = document.getElementById("imagen-preview");

// Al cargar: ocultar y bloquear formulario, luego consultar API
document.addEventListener("DOMContentLoaded", () => {
    ocultarFormulario();
    obtenerPaquetes();
    cargarServiciosAliados();
    setInterval(cargarServiciosAliados, 15000);

    const btnRecargarAliados = document.getElementById("btn-recargar-aliados");
    if (btnRecargarAliados) {
        btnRecargarAliados.addEventListener("click", cargarServiciosAliados);
    }

});

form.addEventListener("submit", crearPaquete);

document.getElementById("btn-crear").addEventListener("click", abrirFormulario);
document.getElementById("btn-cancelar").addEventListener("click", ocultarFormulario);
document.getElementById("btn-cancelar-top").addEventListener("click", ocultarFormulario);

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

// Control de vistas (Requerimiento 3): habilitar/mostrar y bloquear/ocultar formulario
function establecerCamposFormulario(deshabilitado) {
    form.querySelectorAll("input, textarea, button").forEach((el) => {
        el.disabled = deshabilitado;
    });
}

function abrirFormulario() {
    establecerCamposFormulario(false);
    seccionFormulario.classList.remove("oculto");
    seccionFormulario.setAttribute("aria-hidden", "false");
    seccionCatalogo.classList.add("oculto");
    document.getElementById("destino").focus();
}

function ocultarFormulario() {
    form.reset();
    document.getElementById("cupos_abiertos").checked = true;
    previewBox.classList.add("oculto");
    imagenPreview.src = "";
    establecerCamposFormulario(true);
    seccionFormulario.classList.add("oculto");
    seccionFormulario.setAttribute("aria-hidden", "true");
    seccionCatalogo.classList.remove("oculto");
}

// 1. GET — Listar paquetes desde MongoDB Atlas
async function obtenerPaquetes() {
    contenedor.innerHTML = '<p class="empty-state">Cargando paquetes turísticos...</p>';
    try {
        const res = await fetch(API_URL);
        if (!res.ok) throw new Error("Error HTTP " + res.status);
        paquetes = await res.json();
        renderizar();
    } catch {
        contenedor.innerHTML = '<p class="empty-state">No se pudo conectar con la API en https://proyecto-nube-grupo-9.onrender.com</p>';
    }
}

// 2. POST — Crear nuevo paquete con imagen_url (sin Base64)
async function crearPaquete(e) {
    e.preventDefault();

    const nuevoPaquete = {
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
        const res = await fetch(API_URL, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(nuevoPaquete),
        });

        if (!res.ok) {
            alert("Error al guardar el paquete. Verifica los datos e intenta nuevamente.");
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

// 3. PUT — Cambiar estado (Con Cupo / Agotado)
async function cambiarEstado(id, estadoActual) {
    await fetch(`${API_URL}/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cupos_abiertos: !estadoActual }),
    });
    obtenerPaquetes();
}

// 4. DELETE — Eliminar paquete de MongoDB Atlas
async function eliminarPaquete(id) {
    if (!confirm("¿Deseas eliminar este paquete turístico?")) return;
    await fetch(`${API_URL}/${id}`, { method: "DELETE" });
    obtenerPaquetes();
}

// Filtros dinámicos en tiempo real (Requerimiento 2)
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
                <div class="tour-actions">
                    <button class="btn ${p.cupos_abiertos ? "btn-warning" : "btn-success"}"
                        onclick="cambiarEstado('${p._id}', ${p.cupos_abiertos})">
                        <i class="fa-solid ${p.cupos_abiertos ? "fa-lock" : "fa-check"}"></i>
                        ${p.cupos_abiertos ? "Agotado" : "Abrir Cupo"}
                    </button>
                    <button class="btn btn-danger" onclick="eliminarPaquete('${p._id}')">
                        <i class="fa-solid fa-trash"></i> Eliminar
                    </button>
                </div>
            </article>`;
    }).join("");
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
    // Petición HTTP GET al servidor externo en Render
    const respuesta = await fetch(API_ALIADO_URL);

    // Validar que el servidor externo responda con código 200 OK
    if (!respuesta.ok) {
      throw new Error(`El servidor aliado respondió con estado HTTP ${respuesta.status}`);
    }

    const datosExternos = await respuesta.json();

    // Validar si el aliado aún no tiene registros cargados
    if (!Array.isArray(datosExternos) || datosExternos.length === 0) {
      estadoAliados.textContent = "El servicio aliado está en línea, pero aún no tiene registros publicados.";
      return;
    }

    // Ocultar mensaje de carga si la respuesta fue exitosa
    estadoAliados.style.display = "none";

    // Tomar máximo los primeros 4 registros del aliado para mostrar en vitrina
    const muestraAliados = [...datosExternos]
      .sort((a, b) => new Date(b.fecha_creacion || 0) - new Date(a.fecha_creacion || 0))
      .slice(0, 4);

    muestraAliados.forEach((item) => {
      // Llaves adaptadas al Swagger del equipo aliado
      const titulo = item.huesped || "Huésped Aliado";
      const detalle = item.numero_habitacion ? `Habitación ${item.numero_habitacion}` : "Habitación asignada";
      const noches = item.noches ? `${item.noches} noche(s)` : "";
      const estadoCheckIn = item.check_in_listo ? "Check-in listo" : "Check-in pendiente";
      const imagen = item.imagen_url || "https://placeholder.com";

      const tarjeta = document.createElement("article");
      tarjeta.className = "card tarjeta-aliada";
      tarjeta.innerHTML = `
        <span class="etiqueta-origen">Aliado Externo</span>
        <img src="${imagen}" alt="${titulo}" class="card-img"
             onerror="this.src='https://placeholder.com'">
        <div class="card-body">
          <h3>${titulo}</h3>
          <p>${detalle} • ${estadoCheckIn}</p>
          ${noches ? `<p class="precio"><strong>Estadía:</strong> ${noches}</p>` : ""}
        </div>
      `;
      contenedorAliados.appendChild(tarjeta);
    });

  } catch (error) {
    // Aislamiento de fallos: Si el servidor externo falla, la app propia NO se rompe
    console.error("Error de interoperabilidad con API aliada:", error);
    estadoAliados.style.display = "block";
    estadoAliados.innerHTML = `
      No fue posible cargar los servicios aliados en este momento
      (el servidor externo puede estar iniciando).
      <br><small>Detalle técnico: ${error.message}</small>
    `;
  }
}

