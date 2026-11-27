// ANTES (Local):
// const API_URL = "http://127.0.0.1:8000/paquetes";

// AHORA (En la nube - Render):
const API_URL = "https://proyecto-nube-grupo-9.onrender.com/paquetes";

let paquetes = [];
let filtroActual = "todos";

const form = document.getElementById("form-paquete");
const contenedor = document.getElementById("contenedor-paquetes");
const contador = document.getElementById("contador");

document.addEventListener("DOMContentLoaded", obtenerPaquetes);
form.addEventListener("submit", crearPaquete);

document.getElementById("btn-crear").addEventListener("click", () => {
    document.getElementById("destino").focus();
});

document.getElementById("brand-home").addEventListener("click", (e) => {
    e.preventDefault();
    cambiarFiltro("todos");
});

document.querySelectorAll(".nav-link").forEach((link) => {
    link.addEventListener("click", (e) => {
        e.preventDefault();
        cambiarFiltro(link.dataset.filtro);
    });
});

// 1. GET — Listar paquetes desde MongoDB
async function obtenerPaquetes() {
    try {
        const res = await fetch(API_URL);
        paquetes = await res.json();
        renderizar();
    } catch {
        contenedor.innerHTML = "<p>No se pudo conectar con la API en https://proyecto-nube-grupo-9.onrender.com</p>";
    }
}

// 2. POST — Crear nuevo paquete con imagen opcional
async function crearPaquete(e) {
    e.preventDefault();
    const archivo = document.getElementById("imagen").files[0];
    const imagen_url = archivo ? await leerImagen(archivo) : null;

    const nuevoPaquete = {
        destino: document.getElementById("destino").value.trim(),
        duracion_dias: parseInt(document.getElementById("duracion_dias").value, 10),
        precio_persona: parseFloat(document.getElementById("precio_persona").value),
        descripcion: document.getElementById("descripcion").value.trim() || null,
        cupos_abiertos: document.getElementById("cupos_abiertos").checked,
        imagen_url,
    };

    const res = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(nuevoPaquete),
    });

    if (!res.ok) return alert("Error al guardar el paquete.");
    form.reset();
    document.getElementById("cupos_abiertos").checked = true;
    cambiarFiltro("todos");
    obtenerPaquetes();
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

// 4. DELETE — Eliminar paquete de MongoDB
async function eliminarPaquete(id) {
    if (!confirm("¿Deseas eliminar este paquete turístico?")) return;
    await fetch(`${API_URL}/${id}`, { method: "DELETE" });
    obtenerPaquetes();
}

// Filtrar y dibujar tarjetas en el DOM
function cambiarFiltro(nuevo) {
    filtroActual = nuevo;
    document.querySelectorAll(".nav-link").forEach((l) => {
        l.classList.toggle("active", l.dataset.filtro === filtroActual);
    });
    renderizar();
}

function renderizar() {
    contador.textContent = `${paquetes.length} Paquetes`;
    const lista = paquetes.filter((p) =>
        filtroActual === "con_cupo" ? p.cupos_abiertos : filtroActual === "agotados" ? !p.cupos_abiertos : true
    );

    if (lista.length === 0) {
        contenedor.innerHTML = "<p>No hay paquetes turísticos en esta vista.</p>";
        return;
    }

    contenedor.innerHTML = lista.map((p) => {
        const img = p.imagen_url || imagenPorDefecto(p.destino);
        const precio = new Intl.NumberFormat("es-CO").format(p.precio_persona);
        return `
            <article class="tour-card">
                <img src="${img}" alt="${p.destino}" class="tour-img" onerror="this.src='img/logo-ruta-azul.jpg'">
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

function imagenPorDefecto(destino) {
    if (/cartagena/i.test(destino)) return "img/cartagena_indias.jpg";
    if (/san andr/i.test(destino)) return "img/san_andres_isla.jpg";
    if (/tayrona|santa marta/i.test(destino)) return "img/parque_tyrona.jpg";
    if (/canc/i.test(destino)) return "img/cancun.jpg";
    if (/villa|boyac/i.test(destino)) return "img/villa_leyva.jpg";
    if (/salento|cafetero|medell|guatap|monta/i.test(destino)) return "img/salento.webp";
    if (/cristales|amazon|selva|guajira|ecotur/i.test(destino)) return "img/cano_cristales.jpg";
    if (/playa|isla/i.test(destino)) return "img/cartagena_indias.jpg";
    return "img/logo-ruta-azul.jpg";
}

// Convierte y comprime la imagen subida en el formulario a Base64
function leerImagen(archivo) {
    return new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = (ev) => {
            const img = new Image();
            img.onload = () => {
                const esc = img.width > 700 ? 700 / img.width : 1;
                const c = document.createElement("canvas");
                c.width = img.width * esc;
                c.height = img.height * esc;
                c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
                resolve(c.toDataURL("image/jpeg", 0.8));
            };
            img.src = ev.target.result;
        };
        reader.readAsDataURL(archivo);
    });
}
