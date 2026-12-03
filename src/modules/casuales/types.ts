/**
 * Tipos del módulo `casuales` (Alexis).
 *
 * A diferencia de la plantilla original, este módulo solo guarda calzado
 * de su propia categoría: "Casuales". Además cada producto puede llevar
 * un estilo (sneaker, mocasín, slip-on…), un color y un material.
 */

/** Única categoría que acepta este módulo. */
export const CATEGORIA = "Casuales" as const;
export type Categoria = typeof CATEGORIA;

/** Estilos de calzado casual que maneja la tienda. */
export const ESTILOS = ["Sneaker", "Mocasín", "Slip-on", "Lona", "Náutico", "Sandalia"] as const;
export type Estilo = (typeof ESTILOS)[number];

export type Producto = {
  nombre: string;
  descripcion: string;
  categoria: Categoria;
  precio: number;
  talla: number;
  existencia: number;
  /** Opcional: tipo de calzado casual. */
  estilo?: Estilo;
  /** Opcional: color principal en formato hexadecimal (#RRGGBB). */
  color?: string;
  /** Opcional: material principal (piel, lona, gamuza…). */
  material?: string;
};

/** Al registrar, la categoría es opcional: el servicio pone "Casuales". */
export type ProductoInput = Omit<Producto, "categoria"> & { categoria?: Categoria };
export type ProductoUpdate = Partial<Producto>;

/** Números generales del catálogo casual (endpoint /resumen). */
export type ResumenCasuales = {
  modelos: number;
  pares: number;
  agotados: number;
  valorInventario: number;
  precioPromedio: number;
  precioMin: number;
  precioMax: number;
  tallas: number[];
  estilos: Record<string, number>;
};
