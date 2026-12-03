/**
 * DEMOSTRACIÓN del módulo `casuales` — comando: `npm run demo:casuales`.
 * Recorre el CRUD completo y las funciones propias del módulo
 * (ajuste de existencias y resumen del catálogo).
 */
import "dotenv/config";
import { ensureSchema } from "../../db/init";
import { CasualService, CasualValidationError } from "./service";
import type { ProductoInput } from "./types";

function paso(titulo: string): void {
  console.log(`\n── ${titulo} ${"─".repeat(Math.max(0, 50 - titulo.length))}`);
}
function imprimir(etiqueta: string, registro: unknown): void {
  console.log(`${etiqueta}:`);
  console.log(JSON.stringify(registro, null, 2));
}

async function main(): Promise<void> {
  if (!process.env.TURSO_DATABASE_URL?.trim()) {
    console.error("❌ Falta TURSO_DATABASE_URL en .env");
    process.exit(1);
  }

  const service = new CasualService();
  console.log(`🥿 SneakShop — demo del módulo 'casuales' (autor: ${service.autor})`);

  paso("0. Preparar base de datos");
  await ensureSchema();
  console.log("Tabla 'records' lista.");

  paso("1. Registrar (create)");
  const p1: ProductoInput = {
    nombre: "Midnight Court",
    descripcion: "Sneaker casual de piel, edición nocturna.",
    precio: 1749.5,
    talla: 26,
    existencia: 6,
    estilo: "Sneaker",
    color: "#2F3A4A",
    material: "Piel",
  };
  const p2: ProductoInput = {
    nombre: "Domingo Loafer",
    descripcion: "Mocasín de gamuza para el fin de semana.",
    precio: 1299,
    talla: 27,
    existencia: 4,
    estilo: "Mocasín",
    color: "#B5713E",
    material: "Gamuza",
  };
  const r1 = await service.registrar(p1);
  const r2 = await service.registrar(p2);
  imprimir("Producto 1", r1);
  imprimir("Producto 2", r2);

  paso("2. La categoría es solo 'Casuales'");
  try {
    await service.registrar({ ...p1, categoria: "Botas" as never });
  } catch (error) {
    if (error instanceof CasualValidationError) console.log("Rechazado como se esperaba:", error.errores.join(" "));
    else throw error;
  }

  paso("3. Consultar todos (findAll)");
  const todos = await service.obtenerTodos();
  console.log(`Total: ${todos.length}`);
  todos.forEach((p) => console.log(`  • ${p.content.nombre} (${p.content.estilo ?? "sin estilo"})`));

  paso("4. Buscar por ID (findById)");
  imprimir("Encontrado", await service.obtenerPorId(r1.id));

  paso("5. Filtrar por propiedad JSON (findByField)");
  const sneakers = await service.filtrarPor("estilo", "Sneaker");
  console.log(`Sneakers encontrados: ${sneakers.length}`);

  paso("6. Actualizar (update)");
  imprimir("Actualizado", await service.actualizar(r1.id, { precio: 1599 }));

  paso("7. Vender un par (existencia -1)");
  const vendido = await service.ajustarExistencia(r1.id, -1);
  console.log(`Existencia de ${vendido?.content.nombre}: ${vendido?.content.existencia}`);

  paso("8. Resumen del catálogo");
  imprimir("Resumen", await service.resumen());

  paso("9. Eliminar (delete)");
  console.log((await service.eliminar(r2.id)) ? "Eliminado correctamente." : "No encontrado.");

  console.log("\n✅ Demo completada.");
}

main().catch((error) => {
  console.error("\n❌ La demo falló:", error instanceof Error ? error.message : error);
  process.exit(1);
});
