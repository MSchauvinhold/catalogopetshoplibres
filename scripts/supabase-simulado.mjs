// Simulador LOCAL de Supabase para probar el catálogo sin tocar la base real.
//
// Levanta un Postgres en memoria (PGlite) con las migraciones REALES del inventario + la del
// catálogo y datos de ejemplo, y responde las llamadas RPC como lo hace la API de Supabase
// (POST /rest/v1/rpc/<funcion>), ejecutándolas con el rol "anon" (mismos permisos que un
// visitante real).
//
// Uso:
//   npm run simulador                     (escucha en http://127.0.0.1:54329)
//   NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54329 NEXT_PUBLIC_SUPABASE_ANON_KEY=simulado npm run dev
//
// Solo para desarrollo: /__prueba/sql ejecuta SQL arbitrario para simular cambios del inventario.
import http from "node:http";
import { crearBase } from "./base-de-prueba.mjs";

const PUERTO = Number(process.env.PUERTO_SIMULADOR ?? 54329);
const FUNCIONES = {
  catalogo_publico: [],
  catalogo_cotizar: ["p_items", "p_zona"],
};

const db = await crearBase();

// Datos de ejemplo para el catálogo (además del seed del inventario).
await db.exec(`
  insert into productos (nombre, categoria, costo_bolsa, precio_venta_bolsa, stock_bolsas) values
    ('Rascador torre para gato 80 cm', 'Accesorios', 21000, 34900, 3),
    ('Shampoo neutro para perros 500 ml', 'Higiene', 3100, 5600, 25),
    ('Pelota de goma maciza', 'Accesorios', 1200, 2500, 0),
    ('Pipeta antipulgas perro 10-20 kg', 'Salud', 4200, 7800, 9),
    ('Alimento húmedo gato pouch 85 g', 'Alimento', 650, 1200, 2);
  update catalogo_ajustes set
    activo = true,
    whatsapp = '5493794000000',
    direccion = 'San Martín 1234 (local de prueba)',
    horarios = 'Lunes a sábado de 9 a 13 y de 17 a 21',
    informacion = 'Datos de PRUEBA del simulador local.';
  insert into catalogo_productos (producto_id, publicado, mas_vendido, destacado, orden, descripcion, precio_anterior)
  select id, true,
         sku in ('ALI-001', 'HIG-001', 'SNA-001'),
         sku in ('ALI-002', 'SAL-001', 'ACC-002'),
         case sku when 'ALI-001' then 1 else null end,
         case sku
           when 'ALI-001' then 'Alimento completo para perros adultos de todas las razas. Con proteínas de calidad y omega 3 para un pelaje sano.'
           when 'ALI-002' then 'Fórmula especial para gatos castrados: controla el peso y cuida las vías urinarias.'
           when 'HIG-001' then 'Arena aglomerante de alta absorción, con control de olores.'
           when 'SAL-001' then 'Protección contra pulgas y garrapatas por 30 días.'
           else null
         end,
         case sku when 'ALI-002' then 42000 when 'SAL-001' then 9500 else null end
    from productos
   where sku <> 'ACC-001';  -- la correa queda SIN publicar
`);

async function rpc(nombre, args) {
  const parametros = FUNCIONES[nombre];
  const valores = parametros.map((p) => (p === "p_items" ? JSON.stringify(args?.[p] ?? null) : (args?.[p] ?? null)));
  const lista = parametros.map((p, i) => `${p} => $${i + 1}${p === "p_items" ? "::jsonb" : ""}`).join(", ");
  await db.exec("set role anon");
  try {
    const r = await db.query(`select public.${nombre}(${lista}) as r`, valores);
    return r.rows[0].r;
  } finally {
    await db.exec("reset role");
  }
}

function leerCuerpo(req) {
  return new Promise((ok) => {
    let datos = "";
    req.on("data", (c) => (datos += c));
    req.on("end", () => ok(datos));
  });
}

const servidor = http.createServer(async (req, res) => {
  const responder = (status, cuerpo) => {
    res.writeHead(status, { "Content-Type": "application/json" });
    res.end(JSON.stringify(cuerpo));
  };
  try {
    const url = new URL(req.url, `http://${req.headers.host}`);
    const m = url.pathname.match(/^\/rest\/v1\/rpc\/([a-z_]+)$/);
    if ((req.method === "POST" || req.method === "GET") && m) {
      if (!(m[1] in FUNCIONES)) return responder(404, { code: "PGRST202", message: `Función ${m[1]} no disponible para anon` });
      const cuerpo = req.method === "POST" ? await leerCuerpo(req) : "";
      const args = cuerpo ? JSON.parse(cuerpo) : Object.fromEntries(url.searchParams);
      return responder(200, await rpc(m[1], args));
    }
    if (req.method === "POST" && url.pathname === "/__prueba/sql") {
      const { sql } = JSON.parse(await leerCuerpo(req));
      const r = await db.query(sql);
      return responder(200, r.rows ?? []);
    }
    return responder(404, { message: "No encontrado (simulador)" });
  } catch (e) {
    return responder(400, { message: String(e?.message ?? e) });
  }
});

servidor.listen(PUERTO, "127.0.0.1", () => {
  console.log(`Supabase simulado listo en http://127.0.0.1:${PUERTO}`);
});
