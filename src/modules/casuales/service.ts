/**
 * Servicio del módulo `casuales` (Alexis).
 *
 * Usa el repositorio compartido `ModuleRepository` (tabla `records`) y añade
 * reglas propias del calzado casual:
 *  - Solo acepta la categoría "Casuales" (si no se envía, la pone sola).
 *  - Campos opcionales: estilo, color (#RRGGBB) y material.
 *  - Ajuste rápido de existencias y un resumen con números del catálogo.
 */
import { ModuleRepository, type ShopRecord } from "../../core/ModuleRepository";
import {
  CATEGORIA,
  ESTILOS,
  type Estilo,
  type Producto,
  type ProductoInput,
  type ProductoUpdate,
  type ResumenCasuales,
} from "./types";

const MODULO = "casuales";

/** Campos que se pueden guardar; cualquier otro que llegue se descarta. */
const CAMPOS_PERMITIDOS: (keyof Producto)[] = [
  "nombre",
  "descripcion",
  "categoria",
  "precio",
  "talla",
  "existencia",
  "estilo",
  "color",
  "material",
];

/** Campos del JSON por los que se permite filtrar en /buscar/:campo/:valor. */
export const CAMPOS_FILTRABLES = ["nombre", "precio", "talla", "existencia", "estilo", "color", "material"];

export class CasualValidationError extends Error {
  readonly errores: string[];

  constructor(errores: string[]) {
    super(errores.join(" "));
    this.name = "CasualValidationError";
    this.errores = errores;
  }
}

/** Deja solo los campos conocidos del producto. */
function limpiar<T extends object>(datos: T): Partial<Producto> {
  const limpio: Partial<Producto> = {};
  for (const campo of CAMPOS_PERMITIDOS) {
    const valor = (datos as Record<string, unknown>)[campo];
    if (valor !== undefined) {
      (limpio as Record<string, unknown>)[campo] = typeof valor === "string" ? valor.trim() : valor;
    }
  }
  return limpio;
}

export function validarProducto(datos: Partial<Producto>, parcial = false): string[] {
  const errores: string[] = [];

  if (!parcial || datos.nombre !== undefined) {
    if (typeof datos.nombre !== "string" || datos.nombre.trim().length < 3) {
      errores.push("El campo 'nombre' es obligatorio y debe tener al menos 3 caracteres.");
    }
  }
  if (!parcial || datos.descripcion !== undefined) {
    if (typeof datos.descripcion !== "string" || datos.descripcion.trim().length < 5) {
      errores.push("El campo 'descripcion' es obligatorio y debe tener al menos 5 caracteres.");
    }
  }
  if (datos.categoria !== undefined && datos.categoria !== CATEGORIA) {
    errores.push(`Este módulo solo guarda calzado de la categoría '${CATEGORIA}'.`);
  }
  if (!parcial || datos.precio !== undefined) {
    if (typeof datos.precio !== "number" || !Number.isFinite(datos.precio) || datos.precio <= 0) {
      errores.push("El campo 'precio' debe ser un número mayor a 0.");
    }
  }
  if (!parcial || datos.talla !== undefined) {
    if (typeof datos.talla !== "number" || !Number.isFinite(datos.talla) || datos.talla < 18 || datos.talla > 45) {
      errores.push("El campo 'talla' debe ser un número entre 18 y 45 (MX).");
    }
  }
  if (!parcial || datos.existencia !== undefined) {
    if (typeof datos.existencia !== "number" || !Number.isInteger(datos.existencia) || datos.existencia < 0) {
      errores.push("El campo 'existencia' debe ser un número entero mayor o igual a 0.");
    }
  }
  if (datos.estilo !== undefined && !ESTILOS.includes(datos.estilo as Estilo)) {
    errores.push(`El campo 'estilo' debe ser uno de: ${ESTILOS.join(", ")}.`);
  }
  if (datos.color !== undefined && (typeof datos.color !== "string" || !/^#[0-9a-fA-F]{6}$/.test(datos.color))) {
    errores.push("El campo 'color' debe ser un color hexadecimal, por ejemplo #C8553D.");
  }
  if (datos.material !== undefined && (typeof datos.material !== "string" || datos.material.trim().length > 40)) {
    errores.push("El campo 'material' debe ser un texto de máximo 40 caracteres.");
  }

  return errores;
}

export class CasualService {
  private readonly repo: ModuleRepository<Producto>;

  constructor(autor: string = process.env.AUTOR_CASUALES?.trim() || "Alexis") {
    this.repo = new ModuleRepository<Producto>(MODULO, autor);
  }

  get autor(): string {
    return this.repo.nombreAutor;
  }

  async registrar(datos: ProductoInput): Promise<ShopRecord<Producto>> {
    const producto = { ...limpiar(datos ?? {}), categoria: datos?.categoria ?? CATEGORIA };
    const errores = validarProducto(producto);
    if (errores.length > 0) {
      throw new CasualValidationError(errores);
    }
    return this.repo.create(producto as Producto);
  }

  async obtenerTodos(): Promise<ShopRecord<Producto>[]> {
    return this.repo.findAll();
  }

  async obtenerPorId(id: string): Promise<ShopRecord<Producto> | null> {
    return this.repo.findById(id);
  }

  async filtrarPor(campo: string, valor: string | number | boolean): Promise<ShopRecord<Producto>[]> {
    if (!CAMPOS_FILTRABLES.includes(campo)) {
      throw new CasualValidationError([`Solo se puede filtrar por: ${CAMPOS_FILTRABLES.join(", ")}.`]);
    }
    return this.repo.findByField(campo, valor);
  }

  async actualizar(id: string, cambios: ProductoUpdate): Promise<ShopRecord<Producto> | null> {
    const limpio = limpiar(cambios ?? {});
    if (Object.keys(limpio).length === 0) {
      throw new CasualValidationError(["El cuerpo de la petición está vacío: envía al menos un campo."]);
    }
    const errores = validarProducto(limpio, true);
    if (errores.length > 0) {
      throw new CasualValidationError(errores);
    }
    return this.repo.update(id, limpio);
  }

  /**
   * Suma o resta pares a la existencia (por ejemplo +1 al recibir mercancía,
   * -1 al vender). Nunca deja la existencia por debajo de 0.
   */
  async ajustarExistencia(id: string, delta: number): Promise<ShopRecord<Producto> | null> {
    if (typeof delta !== "number" || !Number.isInteger(delta) || delta === 0) {
      throw new CasualValidationError(["El campo 'delta' debe ser un número entero distinto de 0."]);
    }
    const actual = await this.repo.findById(id);
    if (!actual) {
      return null;
    }
    const nueva = Number(actual.content.existencia ?? 0) + delta;
    if (nueva < 0) {
      throw new CasualValidationError([`Solo quedan ${actual.content.existencia} pares: no se pueden restar ${-delta}.`]);
    }
    return this.repo.update(id, { existencia: nueva });
  }

  /** Números generales del catálogo casual. */
  async resumen(): Promise<ResumenCasuales> {
    const productos = (await this.repo.findAll()).map((r) => r.content);
    const precios = productos.map((p) => Number(p.precio) || 0);
    const estilos: Record<string, number> = {};
    for (const p of productos) {
      const estilo = p.estilo ?? "Sin estilo";
      estilos[estilo] = (estilos[estilo] ?? 0) + 1;
    }
    const redondear = (n: number): number => Math.round(n * 100) / 100;

    return {
      modelos: productos.length,
      pares: productos.reduce((suma, p) => suma + (Number(p.existencia) || 0), 0),
      agotados: productos.filter((p) => !p.existencia).length,
      valorInventario: redondear(productos.reduce((s, p) => s + (Number(p.precio) || 0) * (Number(p.existencia) || 0), 0)),
      precioPromedio: precios.length ? redondear(precios.reduce((a, b) => a + b, 0) / precios.length) : 0,
      precioMin: precios.length ? Math.min(...precios) : 0,
      precioMax: precios.length ? Math.max(...precios) : 0,
      tallas: [...new Set(productos.map((p) => Number(p.talla)).filter(Number.isFinite))].sort((a, b) => a - b),
      estilos,
    };
  }

  async eliminar(id: string): Promise<boolean> {
    return this.repo.delete(id);
  }
}
