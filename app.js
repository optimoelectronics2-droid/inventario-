// ==============================
// REFERENCIAS UI
// ==============================
const loginView = document.getElementById("loginView");
const appView = document.getElementById("appView");
const sessionActions = document.getElementById("sessionActions");
const userInfo = document.getElementById("userInfo");
const userEmailEl = document.getElementById("userEmail");

// Inventario / listado
const cardsContainer = document.getElementById("cardsContainer");
const searchInput = document.getElementById("searchInput");
const filterPrice = document.getElementById("filterPrice");
const filterDate = document.getElementById("filterDate");
const pageInfo = document.getElementById("pageInfo");
const totalProductosLabel = document.getElementById("totalProductosLabel");
const inventarioCountText = document.getElementById("inventarioCountText");

// Modal
const modalOverlay = document.getElementById("modalOverlay");
const modalTitle = document.getElementById("modalTitle");
const modalPid = document.getElementById("modalPid");
const modalNombre = document.getElementById("modalNombre");
const modalDescripcion = document.getElementById("modalDescripcion");
const modalPrecio = document.getElementById("modalPrecio");
const modalCodigo = document.getElementById("modalCodigo");

// Dashboard
let grafica = null;

// Datos en memoria
let productos = [];        // todos los productos desde Firebase
let listaFiltrada = [];    // luego de aplicar búsqueda/filtros
let paginaActual = 0;
const productosPorPagina = 12;


// ==============================
// OBSERVADOR DE SESIÓN
// ==============================
auth.onAuthStateChanged(user => {
  if (user) {
    loginView.classList.add("hidden");
    appView.classList.remove("hidden");

    userInfo.classList.remove("hidden");
    userEmailEl.textContent = user.email;

    sessionActions.innerHTML = `
      <button onclick="logout()" style="padding:8px 14px;border-radius:999px;border:none;background:#ef4444;color:#f9fafb;cursor:pointer;">
        Cerrar sesión
      </button>
    `;

    cargarProductosRealtime();
  } else {
    loginView.classList.remove("hidden");
    appView.classList.add("hidden");

    userInfo.classList.add("hidden");
    userEmailEl.textContent = "";
    sessionActions.textContent = "Cargando...";
  }
});


// ==============================
// LOGIN / LOGOUT
// ==============================
function login() {
  const email = document.getElementById("emailLogin").value.trim();
  const password = document.getElementById("passwordLogin").value;

  auth.signInWithEmailAndPassword(email, password)
    .catch(err => alert("Error: " + err.message));
}

function logout() {
  auth.signOut();
}


// ==============================
// SNAPSHOT EN TIEMPO REAL
// ==============================
function cargarProductosRealtime() {
  db.collection("products").onSnapshot(snapshot => {
    productos = [];
    snapshot.forEach(doc => {
      productos.push({
        id: doc.id,
        ...doc.data()
      });
    });

    aplicarBuscadorFiltros(true);
    actualizarDashboard();
  }, err => {
    alert("Error al cargar productos: " + err.message);
  });
}


// ==============================
// BUSCADOR + FILTROS + PAGINACIÓN
// ==============================
function aplicarBuscadorFiltros(resetPage = false) {
  let lista = [...productos];

  // Buscador
  const q = (searchInput.value || "").toLowerCase();
  if (q) {
    lista = lista.filter(p =>
      (p.name || "").toLowerCase().includes(q) ||
      (p.description || "").toLowerCase().includes(q)
    );
  }

  // Filtro precio
  if (filterPrice.value === "asc") {
    lista.sort((a, b) => (a.price || 0) - (b.price || 0));
  } else if (filterPrice.value === "desc") {
    lista.sort((a, b) => (b.price || 0) - (a.price || 0));
  }

  // Filtro fecha
  if (filterDate.value === "new") {
    lista.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
  } else if (filterDate.value === "old") {
    lista.sort((a, b) => new Date(a.createdAt || 0) - new Date(b.createdAt || 0));
  }

  listaFiltrada = lista;

  if (resetPage) paginaActual = 0;
  // evitar quedar fuera de rango
  const maxPage = Math.max(0, Math.ceil(listaFiltrada.length / productosPorPagina) - 1);
  if (paginaActual > maxPage) paginaActual = maxPage;

  renderPagina();
}

function buscarProductos() {
  aplicarBuscadorFiltros(true);
}

function renderPagina() {
  cardsContainer.innerHTML = "";

  const total = productos.length;
  const totalFiltrado = listaFiltrada.length;

  // Actualizar contadores
  totalProductosLabel.textContent = `Total de productos: ${total} (mostrando ${totalFiltrado})`;
  inventarioCountText.textContent = `${total} productos`;

  const inicio = paginaActual * productosPorPagina;
  const fin = inicio + productosPorPagina;
  const pagina = listaFiltrada.slice(inicio, fin);

  pagina.forEach(p => {
    const card = document.createElement("div");
    card.className = "product-card";

    const fecha = p.createdAt ? new Date(p.createdAt).toLocaleDateString() : "";

    card.innerHTML = `
      <div>
        <div class="product-name">${p.name || "(Sin nombre)"}</div>
        <div class="product-description">${p.description || ""}</div>
      </div>
      <div class="product-meta">
        <div>
          <div class="price-pill">${(p.price || 0).toLocaleString("es-DO", { style: "currency", currency: "DOP" })}</div>
          <div class="code-text">Código: ${p.code || "-"}</div>
        </div>
        <div class="date-text">${fecha}</div>
      </div>
      <div class="product-actions">
        <button class="secondary" onclick="abrirModalEditar('${p.id}')">Editar</button>
        <button class="danger" onclick="eliminarProducto('${p.id}')">Eliminar</button>
      </div>
    `;

    cardsContainer.appendChild(card);
  });

  const totalPaginas = Math.max(1, Math.ceil(totalFiltrado / productosPorPagina));
  pageInfo.textContent = `Página ${totalFiltrado === 0 ? 0 : paginaActual + 1} de ${totalFilinas = totalPaginas}`;
}

function siguientePagina() {
  const totalFiltrado = listaFiltrada.length;
  const totalPaginas = Math.max(1, Math.ceil(totalFiltrado / productosPorPagina));
  if (paginaActual < totalPaginas - 1) {
    paginaActual++;
    renderPagina();
  }
}

function anteriorPagina() {
  if (paginaActual > 0) {
    paginaActual--;
    renderPagina();
  }
}


// ==============================
// MODAL NUEVO / EDITAR
// ==============================
function abrirModalNuevo() {
  modalTitle.textContent = "Nuevo producto";
  modalPid.value = "";
  modalNombre.value = "";
  modalDescripcion.value = "";
  modalPrecio.value = "";
  modalCodigo.value = "";
  modalOverlay.classList.remove("hidden");
}

function abrirModalEditar(id) {
  const p = productos.find(x => x.id === id);
  if (!p) return;

  modalTitle.textContent = "Editar producto";
  modalPid.value = id;
  modalNombre.value = p.name || "";
  modalDescripcion.value = p.description || "";
  modalPrecio.value = p.price || "";
  modalCodigo.value = p.code || "";

  modalOverlay.classList.remove("hidden");
}

function cerrarModal() {
  modalOverlay.classList.add("hidden");
}


// ==============================
// GUARDAR DESDE MODAL
// ==============================
async function guardarProductoDesdeModal() {
  const id = modalPid.value || db.collection("products").doc().id;

  const existente = productos.find(p => p.id === id);
  const createdAt = existente?.createdAt || new Date().toISOString();

  const data = {
    name: modalNombre.value.trim(),
    description: modalDescripcion.value.trim(),
    price: Number(modalPrecio.value) || 0,
    code: modalCodigo.value.trim(),
    createdAt
  };

  if (!data.name) {
    alert("El nombre es obligatorio.");
    return;
  }

  await db.collection("products").doc(id).set(data, { merge: true });

  cerrarModal();
  alert("Producto guardado correctamente.");
}


// ==============================
// ELIMINAR PRODUCTO
// ==============================
async function eliminarProducto(id) {
  if (!confirm("¿Seguro que deseas eliminar este producto?")) return;
  await db.collection("products").doc(id).delete();
}


// ==============================
// DASHBOARD
// ==============================
function actualizarDashboard() {
  if (grafica) grafica.destroy();

  const total = productos.length;
  const precios = productos.map(p => p.price || 0);
  const promedio = precios.length ? precios.reduce((a, b) => a + b, 0) / precios.length : 0;
  const maximo = precios.length ? Math.max(...precios) : 0;

  const conteoDias = {};
  productos.forEach(p => {
    if (!p.createdAt) return;
    const dia = p.createdAt.split("T")[0];
    conteoDias[dia] = (conteoDias[dia] || 0) + 1;
  });

  const dias = Object.keys(conteoDias).sort();
  const cantidades = dias.map(d => conteoDias[d]);

  const ctx = document.getElementById("chartProductos").getContext("2d");

  grafica = new Chart(ctx, {
    type: "bar",
    data: {
      labels: dias,
      datasets: [{
        label: "Productos añadidos por día",
        data: cantidades,
        backgroundColor: "#3b82f6"
      }]
    },
    options: {
      plugins: {
        title: {
          display: true,
          text: `Total: ${total} | Promedio: ${promedio.toFixed(2)} | Más caro: ${maximo.toFixed(2)}`
        },
        legend: {
          labels: {
            color: "#e5e7eb"
          }
        }
      },
      scales: {
        x: {
          ticks: { color: "#9ca3af" },
          grid: { color: "#1f2937" }
        },
        y: {
          beginAtZero: true,
          ticks: { color: "#9ca3af" },
          grid: { color: "#1f2937" }
        }
      }
    }
  });
}
