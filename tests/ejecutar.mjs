// Corre todas las pruebas y resume el resultado. Uso: npm test  (o npm run test:logica / test:sql)
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const raiz = fileURLToPath(new URL("..", import.meta.url));
const grupo = process.argv[2]; // "logica" | "sql" | undefined = todo
const tsx = path.join(raiz, "node_modules", "tsx", "dist", "cli.mjs");

const suites = [];
for (const carpeta of ["logica", "sql"]) {
  if (grupo && grupo !== carpeta) continue;
  if (!existsSync(path.join(raiz, "tests", carpeta))) continue;
  for (const archivo of readdirSync(path.join(raiz, "tests", carpeta)).sort()) {
    suites.push({ carpeta, archivo });
  }
}

let falladas = 0;
let comprobaciones = 0;
for (const { carpeta, archivo } of suites) {
  const ruta = path.join("tests", carpeta, archivo);
  const comando = carpeta === "logica" ? [process.execPath, tsx, ruta] : [process.execPath, ruta];
  const r = spawnSync(comando[0], comando.slice(1), { cwd: raiz, encoding: "utf8", timeout: 180_000 });
  const salida = `${r.stdout ?? ""}${r.stderr ?? ""}`;
  const ok = (salida.match(/^OK /gm) ?? []).length;
  const mal = (salida.match(/^FALLA/gm) ?? []).length;
  comprobaciones += ok + mal;
  const bien = r.status === 0 && mal === 0;
  if (!bien) falladas++;
  console.log(`${bien ? "OK   " : "FALLA"} ${ruta}  (${ok} comprobaciones${mal ? `, ${mal} con fallo` : ""})`);
  if (!bien) console.log(salida.split("\n").filter((l) => /^FALLA|Error|error/.test(l)).slice(0, 10).join("\n"));
}

console.log(`\n${suites.length} suites, ${comprobaciones} comprobaciones: ${falladas === 0 ? "TODO OK" : `${falladas} suite(s) con fallos`}`);
process.exit(falladas === 0 ? 0 : 1);
