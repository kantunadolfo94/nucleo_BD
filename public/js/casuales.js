/* ============================================================
   SneakShop — Vista Casuales (Alexis)
   - Catálogo con búsqueda, filtro por estilo, orden y "solo con existencia"
   - Resumen con los números del módulo (/api/casuales/resumen)
   - Registrar y editar modelos en un panel lateral con vista previa
   - Sumar o restar pares (/api/casuales/:id/existencia)
   - Eliminar con confirmación dentro de la tarjeta
   - Zapatos dibujados en SVG con el color y el estilo de cada modelo
   ============================================================ */

(function () {
  "use strict";

  const API = "/api/casuales";
  const ESTILOS = ["Sneaker", "Mocasín", "Slip-on", "Lona", "Náutico", "Sandalia"];
  const COLORES = [
    "#C8553D", "#D9A441", "#5B6B3A", "#3D5A80", "#2F3A4A",
    "#B5713E", "#8E9AAF", "#E8DCC8", "#7A3E48", "#1F1B16",
  ];

  const $ = (sel) => document.querySelector(sel);

  const el = {
    rejilla: $("#cs-rejilla"),
    contador: $("#cs-contador"),
    buscar: $("#cs-buscar"),
    estilos: $("#cs-estilos"),
    orden: $("#cs-orden"),
    conStock: $("#cs-con-stock"),
    panel: $("#cs-panel"),
    velo: $("#cs-velo"),
    panelTitulo: $("#cs-panel-titulo"),
    form: $("#cs-form"),
    alerta: $("#cs-alerta"),
    guardar: $("#cs-guardar"),
    colores: $("#cs-colores"),
    vistaPrevia: $("#cs-vista-previa"),
    avisos: $("#cs-avisos"),
    nav: $("#cs-nav"),
    navBoton: $("#cs-nav-boton"),
  };

  const estado = {
    productos: [],
    estilo: "Todos",
    editando: null, // id del producto que se edita, o null al registrar
  };

  /* ------------------------- Utilidades ------------------------- */
  const moneda = (n, compacto = false) =>
    Number(n || 0).toLocaleString("es-MX", {
      style: "currency",
      currency: "MXN",
      maximumFractionDigits: compacto ? 0 : 2,
    });

  function escapar(texto) {
    return String(texto ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  /** Mezcla dos colores hex (t = 0 → a, t = 1 → b). */
  function mezclar(a, b, t) {
    const pa = parseInt(a.slice(1), 16);
    const pb = parseInt(b.slice(1), 16);
    const canal = (p, s) => (p >> s) & 255;
    const r = Math.round(canal(pa, 16) + (canal(pb, 16) - canal(pa, 16)) * t);
    const g = Math.round(canal(pa, 8) + (canal(pb, 8) - canal(pa, 8)) * t);
    const bl = Math.round(canal(pa, 0) + (canal(pb, 0) - canal(pa, 0)) * t);
    return `#${((1 << 24) | (r << 16) | (g << 8) | bl).toString(16).slice(1)}`;
  }

  const colorValido = (c) => (typeof c === "string" && /^#[0-9a-f]{6}$/i.test(c) ? c : "#C8553D");

  function aviso(mensaje, tipo = "ok") {
    const nodo = document.createElement("div");
    nodo.className = `cs-aviso${tipo === "error" ? " cs-aviso--error" : ""}`;
    nodo.textContent = mensaje;
    el.avisos.appendChild(nodo);
    setTimeout(() => {
      nodo.style.transition = "opacity .3s";
      nodo.style.opacity = "0";
      setTimeout(() => nodo.remove(), 300);
    }, 3200);
  }

  async function pedir(url, opciones = {}) {
    const res = await fetch(url, {
      headers: { "Content-Type": "application/json" },
      ...opciones,
    });
    const cuerpo = await res.json().catch(() => ({}));
    if (!res.ok) {
      const mensaje = cuerpo.errores ? cuerpo.errores.join(" ") : cuerpo.mensaje || `Error HTTP ${res.status}`;
      throw new Error(mensaje);
    }
    return cuerpo;
  }

  /* ------------------------- Zapatos en SVG ------------------------- */
  const TINTA = "#231d17";
  const SUELA = "#f6f1e7";

  function zapato(estilo, colorBase) {
    const c = colorValido(colorBase);
    const claro = mezclar(c, "#ffffff", 0.35);
    const oscuro = mezclar(c, "#000000", 0.25);
    const trazo = `stroke="${TINTA}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"`;
    let cuerpo = "";

    switch (estilo) {
      case "Mocasín":
      case "Náutico": {
        const nautico = estilo === "Náutico";
        cuerpo = `
          <path d="M18 116 L304 116 L304 124 Q304 134 292 134 L32 134 Q18 134 18 124 Z" fill="${nautico ? SUELA : oscuro}" ${trazo}/>
          <path d="M22 116 C18 86 32 64 62 62 C110 58 150 64 192 58 C246 52 294 80 304 116 Z" fill="${c}" ${trazo}/>
          <path d="M150 64 C176 52 230 54 262 76" fill="none" ${trazo}/>
          <path d="M168 80 C190 72 214 72 236 82" fill="none" stroke="${TINTA}" stroke-width="2.4" stroke-dasharray="5 5"/>
          ${nautico
            ? `<path d="M40 72 C90 62 140 66 190 60" fill="none" stroke="${SUELA}" stroke-width="4"/>
               <circle cx="150" cy="64" r="4" fill="${SUELA}" ${trazo}/>
               <path d="M150 64 C142 80 130 88 120 90 M150 64 C156 82 168 88 178 90" fill="none" stroke="${SUELA}" stroke-width="3.5" stroke-linecap="round"/>`
            : `<rect x="186" y="66" width="34" height="10" rx="4" fill="${claro}" ${trazo}/>`}
          <path d="M30 124 L296 124" stroke="${TINTA}" stroke-width="1.6" stroke-dasharray="3 6" opacity=".5"/>`;
        break;
      }

      case "Sandalia":
        cuerpo = `
          <path d="M16 112 Q16 100 34 100 L288 100 Q308 100 308 114 L308 120 Q308 132 292 132 L34 132 Q16 132 16 120 Z" fill="${mezclar(c, "#b88a5a", 0.6)}" ${trazo}/>
          <path d="M22 104 L302 104" stroke="${TINTA}" stroke-width="1.6" opacity=".4"/>
          <path d="M60 102 C64 62 110 54 130 102" fill="none" stroke="${c}" stroke-width="16" stroke-linecap="round"/>
          <path d="M60 102 C64 62 110 54 130 102" fill="none" stroke="${TINTA}" stroke-width="2" opacity=".5"/>
          <path d="M180 102 C190 56 252 50 272 102" fill="none" stroke="${c}" stroke-width="18" stroke-linecap="round"/>
          <path d="M180 102 C190 56 252 50 272 102" fill="none" stroke="${TINTA}" stroke-width="2" opacity=".5"/>
          <rect x="88" y="62" width="16" height="12" rx="2" fill="${SUELA}" ${trazo}/>`;
        break;

      default: {
        // Sneaker, Slip-on y Lona comparten silueta
        const lona = estilo === "Lona";
        const slip = estilo === "Slip-on";
        const alturaSuela = lona ? 104 : 110;
        cuerpo = `
          <path d="M18 ${alturaSuela} L306 ${alturaSuela} L306 124 Q306 140 288 140 L36 140 Q18 140 18 124 Z" fill="${SUELA}" ${trazo}/>
          ${lona ? `<path d="M20 122 L304 122" stroke="${c}" stroke-width="5"/>` : `<path d="M22 126 L302 126" stroke="${TINTA}" stroke-width="1.6" opacity=".35"/>`}
          <path d="M24 ${alturaSuela} C20 78 28 56 54 52 L92 48 C110 46 120 32 142 30 L170 30 C184 30 188 42 198 50 C218 64 254 68 282 78 C300 84 308 96 306 ${alturaSuela} Z" fill="${c}" ${trazo}/>
          <path d="M250 74 C276 78 302 90 306 ${alturaSuela} L238 ${alturaSuela} C236 94 240 82 250 74 Z" fill="${lona ? SUELA : claro}" ${trazo}/>
          <path d="M24 70 L44 64 L46 ${alturaSuela - 4}" fill="none" ${trazo}/>
          ${slip
            ? `<path d="M150 34 L162 62 L176 36" fill="${oscuro}" ${trazo}/>
               <path d="M60 58 C110 56 150 46 196 52" fill="none" stroke="${TINTA}" stroke-width="2" stroke-dasharray="5 5"/>`
            : `<path d="M148 40 L210 58 M140 50 L202 70 M134 62 L190 80" stroke="${SUELA}" stroke-width="5" stroke-linecap="round"/>
               <circle cx="146" cy="40" r="3.5" fill="${TINTA}"/><circle cx="138" cy="50" r="3.5" fill="${TINTA}"/><circle cx="132" cy="62" r="3.5" fill="${TINTA}"/>`}
          ${lona ? "" : `<path d="M70 96 C110 70 160 76 214 92" fill="none" stroke="${claro}" stroke-width="7" stroke-linecap="round"/>`}`;
      }
    }

    return `<svg viewBox="0 0 324 160" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${escapar(estilo || "Sneaker")}">${cuerpo}</svg>`;
  }

  /* ------------------------- Resumen ------------------------- */
  async function cargarResumen() {
    try {
      const { data } = await pedir(`${API}/resumen`);
      $("#cs-n-modelos").textContent = data.modelos;
      $("#cs-n-pares").textContent = data.pares;
      $("#cs-n-promedio").textContent = moneda(data.precioPromedio, true);
      $("#cs-n-valor").textContent = moneda(data.valorInventario, true);
      $("#cs-n-agotados").textContent = data.agotados;
    } catch (err) {
      console.warn("[casuales] No se pudo cargar el resumen:", err);
    }
  }

  /* ------------------------- Filtros ------------------------- */
  function pintarChips() {
    const conteo = { Todos: estado.productos.length };
    for (const p of estado.productos) {
      const e = p.content.estilo || "Sin estilo";
      conteo[e] = (conteo[e] || 0) + 1;
    }
    const lista = ["Todos", ...ESTILOS.filter((e) => conteo[e]), ...(conteo["Sin estilo"] ? ["Sin estilo"] : [])];
    if (!lista.includes(estado.estilo)) estado.estilo = "Todos";

    el.estilos.innerHTML = lista
      .map(
        (e) => `<button type="button" class="cs-chip" data-estilo="${escapar(e)}" aria-pressed="${e === estado.estilo}">
          ${escapar(e)}<small>${conteo[e]}</small></button>`,
      )
      .join("");
  }

  function productosVisibles() {
    const termino = el.buscar.value.trim().toLowerCase();
    let lista = estado.productos.filter((p) => {
      const c = p.content;
      if (estado.estilo !== "Todos" && (c.estilo || "Sin estilo") !== estado.estilo) return false;
      if (el.conStock.checked && !(Number(c.existencia) > 0)) return false;
      if (!termino) return true;
      return [c.nombre, c.descripcion, c.material, c.estilo].some((t) => String(t || "").toLowerCase().includes(termino));
    });

    const porNumero = (campo, dir) => (a, b) => dir * ((Number(a.content[campo]) || 0) - (Number(b.content[campo]) || 0));
    switch (el.orden.value) {
      case "precio-asc": lista.sort(porNumero("precio", 1)); break;
      case "precio-desc": lista.sort(porNumero("precio", -1)); break;
      case "existencia": lista.sort(porNumero("existencia", 1)); break;
      case "nombre": lista.sort((a, b) => String(a.content.nombre).localeCompare(String(b.content.nombre), "es")); break;
      default: break; // la API ya los entrega del más reciente al más antiguo
    }
    return lista;
  }

  /* ------------------------- Catálogo ------------------------- */
  const ICONO_EDITAR = '<svg viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/></svg>';
  const ICONO_BORRAR = '<svg viewBox="0 0 24 24"><path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/></svg>';

  function tarjeta(item, indice) {
    const c = item.content || {};
    const color = colorValido(c.color);
    const stock = Number(c.existencia) || 0;
    return `
      <article class="cs-tarjeta" data-id="${escapar(item.id)}" style="animation-delay:${Math.min(indice, 12) * 40}ms">
        <div class="cs-tarjeta__foto" style="--fondo-foto:${mezclar(color, "#f3ede3", 0.82)}">
          <span class="cs-etiqueta">${escapar(c.estilo || "Casual")}</span>
          ${stock === 0 ? '<span class="cs-agotado">agotado</span>' : ""}
          ${zapato(c.estilo, color)}
        </div>
        <div class="cs-tarjeta__cuerpo">
          <div class="cs-tarjeta__fila">
            <h3>${escapar(c.nombre || "Sin nombre")}</h3>
            <span class="cs-precio">${moneda(c.precio)}</span>
          </div>
          <p class="cs-tarjeta__desc">${escapar(c.descripcion || "")}</p>
          <div class="cs-datos">
            <span>Talla ${escapar(c.talla ?? "—")} MX</span>
            ${c.material ? `<span>${escapar(c.material)}</span>` : ""}
            <span><i class="cs-punto" style="background:${color}"></i>${escapar(color.toUpperCase())}</span>
          </div>
          <div class="cs-tarjeta__pie">
            <div class="cs-stock" aria-label="Existencia">
              <button type="button" data-accion="restar" ${stock === 0 ? "disabled" : ""} aria-label="Restar un par">−</button>
              <output>${stock} ${stock === 1 ? "par" : "pares"}</output>
              <button type="button" data-accion="sumar" aria-label="Sumar un par">+</button>
            </div>
            <div class="cs-acciones">
              <button type="button" class="cs-icono" data-accion="editar" title="Editar" aria-label="Editar ${escapar(c.nombre)}">${ICONO_EDITAR}</button>
              <button type="button" class="cs-icono cs-icono--borrar" data-accion="borrar" title="Eliminar" aria-label="Eliminar ${escapar(c.nombre)}">${ICONO_BORRAR}</button>
            </div>
          </div>
        </div>
      </article>`;
  }

  function pintarCatalogo() {
    const lista = productosVisibles();
    const total = estado.productos.length;
    el.contador.textContent =
      lista.length === total
        ? `${total} ${total === 1 ? "modelo" : "modelos"}`
        : `${lista.length} de ${total} modelos`;

    if (total === 0) {
      el.rejilla.innerHTML = `
        <div class="cs-estado">
          <h3>Todavía no hay zapatos casuales</h3>
          <p>Registra el primer modelo o carga unos ejemplos para ver cómo se ve el catálogo.</p>
          <div class="cs-estado__acciones">
            <button type="button" class="cs-boton cs-boton--tinta" data-accion="nuevo">Registrar un modelo</button>
            <button type="button" class="cs-boton cs-boton--linea" data-accion="ejemplos">Cargar 6 ejemplos</button>
          </div>
        </div>`;
      return;
    }

    if (lista.length === 0) {
      el.rejilla.innerHTML = `
        <div class="cs-estado">
          <h3>Nada por aquí</h3>
          <p>Ningún modelo coincide con los filtros.</p>
          <div class="cs-estado__acciones">
            <button type="button" class="cs-boton cs-boton--linea" data-accion="limpiar">Quitar filtros</button>
          </div>
        </div>`;
      return;
    }

    el.rejilla.innerHTML = lista.map(tarjeta).join("");
  }

  async function cargarCatalogo() {
    el.rejilla.innerHTML = '<div class="cs-esqueleto"></div>'.repeat(3);
    try {
      const { data } = await pedir(API);
      estado.productos = Array.isArray(data) ? data : [];
      pintarChips();
      pintarCatalogo();
    } catch (err) {
      console.error("[casuales] Error al cargar el catálogo:", err);
      el.contador.textContent = "Sin conexión";
      el.rejilla.innerHTML = `
        <div class="cs-estado">
          <h3>No se pudo leer el catálogo</h3>
          <p>La API <code>${API}</code> no respondió. Revisa que el servidor y la base de datos estén listos.</p>
          <div class="cs-estado__acciones">
            <button type="button" class="cs-boton cs-boton--tinta" data-accion="reintentar">Reintentar</button>
          </div>
        </div>`;
    }
  }

  /* ------------------------- Acciones de las tarjetas ------------------------- */
  function buscarProducto(id) {
    return estado.productos.find((p) => p.id === id);
  }

  function reemplazarProducto(actualizado) {
    estado.productos = estado.productos.map((p) => (p.id === actualizado.id ? actualizado : p));
  }

  async function ajustar(id, delta) {
    try {
      const { data } = await pedir(`${API}/${encodeURIComponent(id)}/existencia`, {
        method: "PATCH",
        body: JSON.stringify({ delta }),
      });
      reemplazarProducto(data);
      pintarChips();
      pintarCatalogo();
      cargarResumen();
    } catch (err) {
      aviso(err.message, "error");
    }
  }

  function pedirConfirmacion(articulo) {
    if (articulo.querySelector(".cs-confirmar")) return;
    const producto = buscarProducto(articulo.dataset.id);
    const capa = document.createElement("div");
    capa.className = "cs-confirmar";
    capa.innerHTML = `
      <p>¿Eliminar «${escapar(producto?.content.nombre)}»?</p>
      <div>
        <button type="button" class="cs-boton cs-boton--linea" data-accion="no-borrar">No</button>
        <button type="button" class="cs-boton cs-boton--tinta" data-accion="si-borrar">Sí, eliminar</button>
      </div>`;
    articulo.appendChild(capa);
    capa.querySelector("[data-accion='no-borrar']").focus();
  }

  async function borrar(id) {
    const producto = buscarProducto(id);
    try {
      await pedir(`${API}/${encodeURIComponent(id)}`, { method: "DELETE" });
      estado.productos = estado.productos.filter((p) => p.id !== id);
      pintarChips();
      pintarCatalogo();
      cargarResumen();
      aviso(`«${producto?.content.nombre ?? "Modelo"}» eliminado`);
    } catch (err) {
      aviso(err.message, "error");
    }
  }

  const EJEMPLOS = [
    { nombre: "Domingo Loafer", descripcion: "Mocasín de gamuza suave para el fin de semana.", estilo: "Mocasín", material: "Gamuza", color: "#B5713E", precio: 1299, talla: 26, existencia: 5 },
    { nombre: "Midnight Court", descripcion: "Sneaker de piel con suela de goma natural.", estilo: "Sneaker", material: "Piel", color: "#2F3A4A", precio: 1749.5, talla: 27, existencia: 6 },
    { nombre: "Malecón", descripcion: "Náutico de piel con agujetas de cuero, ideal con calor.", estilo: "Náutico", material: "Piel", color: "#3D5A80", precio: 1399, talla: 26.5, existencia: 3 },
    { nombre: "Tianguis Canvas", descripcion: "Tenis de lona con puntera de goma, para todos los días.", estilo: "Lona", material: "Lona", color: "#C8553D", precio: 699, talla: 25, existencia: 12 },
    { nombre: "Sin Prisa", descripcion: "Slip-on sin agujetas con elástico a los lados.", estilo: "Slip-on", material: "Lona", color: "#5B6B3A", precio: 849, talla: 24, existencia: 0 },
    { nombre: "Playa Norte", descripcion: "Sandalia de tiras con plantilla acolchada.", estilo: "Sandalia", material: "Cuero", color: "#D9A441", precio: 599, talla: 25.5, existencia: 8 },
  ];

  async function cargarEjemplos(boton) {
    boton.disabled = true;
    boton.textContent = "Cargando…";
    try {
      for (const ejemplo of EJEMPLOS) {
        await pedir(API, { method: "POST", body: JSON.stringify(ejemplo) });
      }
      aviso("Se registraron 6 modelos de ejemplo");
      await Promise.all([cargarCatalogo(), cargarResumen()]);
    } catch (err) {
      aviso(err.message, "error");
      boton.disabled = false;
      boton.textContent = "Cargar 6 ejemplos";
    }
  }

  function limpiarFiltros() {
    el.buscar.value = "";
    el.conStock.checked = false;
    estado.estilo = "Todos";
    pintarChips();
    pintarCatalogo();
  }

  el.rejilla.addEventListener("click", (e) => {
    const boton = e.target.closest("[data-accion]");
    if (!boton) return;
    const articulo = boton.closest(".cs-tarjeta");
    const id = articulo?.dataset.id;

    switch (boton.dataset.accion) {
      case "sumar": ajustar(id, 1); break;
      case "restar": ajustar(id, -1); break;
      case "editar": abrirPanel(buscarProducto(id)); break;
      case "borrar": pedirConfirmacion(articulo); break;
      case "no-borrar": boton.closest(".cs-confirmar").remove(); break;
      case "si-borrar": borrar(id); break;
      case "nuevo": abrirPanel(null); break;
      case "ejemplos": cargarEjemplos(boton); break;
      case "limpiar": limpiarFiltros(); break;
      case "reintentar": cargarCatalogo(); cargarResumen(); break;
      default: break;
    }
  });

  el.estilos.addEventListener("click", (e) => {
    const chip = e.target.closest(".cs-chip");
    if (!chip) return;
    estado.estilo = chip.dataset.estilo;
    pintarChips();
    pintarCatalogo();
  });

  el.buscar.addEventListener("input", pintarCatalogo);
  el.orden.addEventListener("change", pintarCatalogo);
  el.conStock.addEventListener("change", pintarCatalogo);

  /* ------------------------- Panel: registrar / editar ------------------------- */
  const campo = (nombre) => el.form.elements.namedItem(nombre);

  function pintarColores() {
    const actual = campo("color").value.toUpperCase();
    el.colores.innerHTML = COLORES.map(
      (c) => `<button type="button" class="cs-color" role="radio" style="background:${c}"
                data-color="${c}" aria-label="Color ${c}" aria-checked="${c === actual}"></button>`,
    ).join("");
  }

  function actualizarVistaPrevia() {
    el.vistaPrevia.style.background = mezclar(colorValido(campo("color").value), "#f3ede3", 0.82);
    el.vistaPrevia.innerHTML = zapato(campo("estilo").value, campo("color").value);
  }

  function mostrarAlerta(mensaje) {
    el.alerta.textContent = mensaje;
    el.alerta.hidden = !mensaje;
  }

  function abrirPanel(producto) {
    estado.editando = producto ? producto.id : null;
    el.form.reset();
    mostrarAlerta("");

    const c = producto?.content || {};
    el.panelTitulo.textContent = producto ? "Editar modelo" : "Registrar un modelo";
    el.guardar.textContent = producto ? "Guardar cambios" : "Guardar modelo";
    campo("nombre").value = c.nombre ?? "";
    campo("descripcion").value = c.descripcion ?? "";
    campo("estilo").value = c.estilo ?? "Sneaker";
    campo("material").value = c.material ?? "";
    campo("precio").value = c.precio ?? "";
    campo("talla").value = c.talla ?? "";
    campo("existencia").value = c.existencia ?? "";
    campo("color").value = colorValido(c.color ?? COLORES[0]).toUpperCase();

    pintarColores();
    actualizarVistaPrevia();

    el.velo.hidden = false;
    el.panel.classList.add("abierto");
    el.panel.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    setTimeout(() => campo("nombre").focus(), 200);
  }

  function cerrarPanel() {
    el.panel.classList.remove("abierto");
    el.panel.setAttribute("aria-hidden", "true");
    el.velo.hidden = true;
    document.body.style.overflow = "";
    estado.editando = null;
  }

  function leerFormulario() {
    const datos = {
      nombre: campo("nombre").value.trim(),
      descripcion: campo("descripcion").value.trim(),
      estilo: campo("estilo").value,
      color: campo("color").value,
      precio: Number(campo("precio").value),
      talla: Number(campo("talla").value),
      existencia: Number(campo("existencia").value),
    };
    const material = campo("material").value.trim();
    if (material || estado.editando) datos.material = material;
    return datos;
  }

  function validar(d) {
    if (d.nombre.length < 3) return "El nombre debe tener al menos 3 caracteres.";
    if (d.descripcion.length < 5) return "La descripción debe tener al menos 5 caracteres.";
    if (!Number.isFinite(d.precio) || d.precio <= 0) return "El precio debe ser mayor a 0.";
    if (!Number.isFinite(d.talla) || d.talla < 18 || d.talla > 45) return "La talla debe estar entre 18 y 45 MX.";
    if (campo("existencia").value === "" || !Number.isInteger(d.existencia) || d.existencia < 0)
      return "Los pares deben ser un número entero de 0 en adelante.";
    return "";
  }

  el.form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const datos = leerFormulario();
    const error = validar(datos);
    if (error) {
      mostrarAlerta(error);
      return;
    }

    const editando = estado.editando;
    el.guardar.disabled = true;
    el.guardar.textContent = "Guardando…";
    try {
      if (editando) {
        const { data } = await pedir(`${API}/${encodeURIComponent(editando)}`, { method: "PUT", body: JSON.stringify(datos) });
        reemplazarProducto(data);
        aviso(`«${datos.nombre}» actualizado`);
      } else {
        const { data } = await pedir(API, { method: "POST", body: JSON.stringify(datos) });
        estado.productos.unshift(data);
        aviso(`«${datos.nombre}» registrado`);
      }
      cerrarPanel();
      pintarChips();
      pintarCatalogo();
      cargarResumen();
    } catch (err) {
      mostrarAlerta(err.message);
    } finally {
      el.guardar.disabled = false;
      el.guardar.textContent = editando ? "Guardar cambios" : "Guardar modelo";
    }
  });

  el.colores.addEventListener("click", (e) => {
    const boton = e.target.closest(".cs-color");
    if (!boton) return;
    campo("color").value = boton.dataset.color;
    pintarColores();
    actualizarVistaPrevia();
  });
  campo("estilo").addEventListener("change", actualizarVistaPrevia);

  $("#cs-nuevo").addEventListener("click", () => abrirPanel(null));
  $("#cs-cerrar").addEventListener("click", cerrarPanel);
  $("#cs-cancelar").addEventListener("click", cerrarPanel);
  el.velo.addEventListener("click", cerrarPanel);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && el.panel.classList.contains("abierto")) cerrarPanel();
  });

  /* ------------------------- Menú móvil ------------------------- */
  el.navBoton.addEventListener("click", () => {
    const abierto = el.nav.classList.toggle("abierto");
    el.navBoton.setAttribute("aria-expanded", String(abierto));
    el.navBoton.textContent = abierto ? "Cerrar" : "Menú";
  });

  /* ------------------------- Inicio ------------------------- */
  $("#cs-zapato-portada").innerHTML = zapato("Sneaker", "#C8553D");
  cargarCatalogo();
  cargarResumen();
})();
