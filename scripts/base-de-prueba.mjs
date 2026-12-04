// Crea un Postgres real en memoria (PGlite) con el esquema del sistema del petshop, que incluye
// la migración del catálogo (20261125120000_catalogo_web.sql). Lo usa el simulador local.
//
// Las migraciones se leen (solo lectura) del repositorio del sistema, para probar siempre contra
// el esquema vigente. Por defecto: ../librespetshop/supabase/migrations.
// Se puede cambiar con la variable INVENTARIO_MIGRACIONES.
import { PGlite } from "@electric-sql/pglite";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const raiz = fileURLToPath(new URL("..", import.meta.url));

export const carpetaInventario = path.resolve(
  process.env.INVENTARIO_MIGRACIONES ?? path.join(raiz, "..", "librespetshop", "supabase", "migrations"),
);

export function hayInventario() {
  return existsSync(carpetaInventario);
}

/** @param {{ seed?: boolean }} opciones */
export async function crearBase({ seed = true } = {}) {
  if (!hayInventario()) {
    throw new Error(
      `No encuentro las migraciones del inventario en ${carpetaInventario}. ` +
        "Definí INVENTARIO_MIGRACIONES con la ruta a librespetshop/supabase/migrations.",
    );
  }
  const db = new PGlite();
  // Roles que Supabase ya trae.
  await db.exec("create role anon; create role authenticated;");
  for (const f of readdirSync(carpetaInventario).filter((f) => f.endsWith(".sql")).sort()) {
    await db.exec(readFileSync(path.join(carpetaInventario, f), "utf8"));
  }
  if (seed) {
    const archivoSeed = path.join(carpetaInventario, "..", "seed.sql");
    if (existsSync(archivoSeed)) await db.exec(readFileSync(archivoSeed, "utf8"));
  }
  return db;
}
