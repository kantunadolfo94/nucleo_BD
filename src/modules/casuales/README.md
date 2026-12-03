# 🥿 Módulo `casuales` — Alexis

Rama de trabajo: `casuales`. Administra el calzado **casual** de SneakShop
(sneakers, mocasines, slip-on, lona, náuticos y sandalias) sobre la tabla
compartida `records`, a través de `ModuleRepository`.

## Archivos

| Archivo | Qué hace |
|---------|----------|
| `types.ts` | Tipo `Producto`, la categoría fija `Casuales` y la lista de estilos. |
| `service.ts` | `CasualService`: validaciones, CRUD, ajuste de existencias y resumen. |
| `routes.ts` | `casualesRouter`, montado en `/api/casuales`. |
| `demo.ts` | Demostración en consola: `npm run demo:casuales`. |

Vista web: `public/casuales.html` + `public/css/casuales.css` + `public/js/casuales.js`
(tema propio, no usa `styles.css` ni `modulo.js`).

## Contenido JSON

```json
{
  "nombre": "Domingo Loafer",
  "descripcion": "Mocasín de gamuza suave para el fin de semana.",
  "categoria": "Casuales",
  "precio": 1299,
  "talla": 26,
  "existencia": 5,
  "estilo": "Mocasín",
  "color": "#B5713E",
  "material": "Gamuza"
}
```

| Campo | Regla |
|-------|-------|
| `nombre` | Obligatorio, 3 caracteres o más. |
| `descripcion` | Obligatoria, 5 caracteres o más. |
| `categoria` | Solo `"Casuales"`. Si no se envía, el servicio la pone. |
| `precio` | Número mayor a 0. |
| `talla` | Número entre 18 y 45 (MX). |
| `existencia` | Entero de 0 en adelante. |
| `estilo` | Opcional: Sneaker, Mocasín, Slip-on, Lona, Náutico o Sandalia. |
| `color` | Opcional: hexadecimal `#RRGGBB`. |
| `material` | Opcional: hasta 40 caracteres. |

Los campos que no estén en esta lista se descartan antes de guardar.

## Endpoints

| Método | Ruta | Descripción |
|--------|------|-------------|
| GET | `/api/casuales` | Lista todo (admite `?estilo=Sneaker`). |
| GET | `/api/casuales/resumen` | Modelos, pares, agotados, valor del inventario, precios, tallas y estilos. |
| POST | `/api/casuales` | Registra un modelo. |
| GET | `/api/casuales/buscar/:campo/:valor` | Filtra por `nombre`, `precio`, `talla`, `existencia`, `estilo`, `color` o `material`. |
| GET | `/api/casuales/:id` | Consulta por id. |
| PUT | `/api/casuales/:id` | Actualiza (mezcla los campos enviados). |
| PATCH | `/api/casuales/:id/existencia` | Suma o resta pares: `{ "delta": -1 }`. No baja de 0. |
| DELETE | `/api/casuales/:id` | Elimina. |

## Probar

```bash
npm run demo:casuales   # CRUD completo en consola
npm run dev             # y abrir http://localhost:3000/casuales
```

Sin Turso, se puede probar con una base local poniendo
`TURSO_DATABASE_URL=file:local.db` en `.env`.
