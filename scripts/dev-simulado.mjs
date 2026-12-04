// Levanta el simulador de Supabase y el catálogo apuntando a él (sin tocar la base real).
// Uso: npm run dev:simulado   ->  http://localhost:3010
import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const raiz = fileURLToPath(new URL("..", import.meta.url));
const env = {
  ...process.env,
  NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:54329",
  NEXT_PUBLIC_SUPABASE_ANON_KEY: "simulado",
};

const simulador = spawn(process.execPath, [path.join(raiz, "scripts", "supabase-simulado.mjs")], { cwd: raiz, stdio: "inherit", env });
const next = spawn(process.execPath, [path.join(raiz, "node_modules", "next", "dist", "bin", "next"), "dev", "-p", "3010"], {
  cwd: raiz,
  stdio: "inherit",
  env,
});

const cerrar = () => {
  simulador.kill();
  next.kill();
  process.exit(0);
};
process.on("SIGINT", cerrar);
process.on("SIGTERM", cerrar);
next.on("exit", cerrar);
simulador.on("exit", (code) => {
  if (code) {
    console.error("El simulador terminó con error.");
    cerrar();
  }
});
