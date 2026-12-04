import { createHash, timingSafeEqual } from "node:crypto";
import { revalidatePath, revalidateTag } from "next/cache";
import { ETIQUETA_CATALOGO } from "@/lib/supabase/publico";

/**
 * El sistema del petshop llama acá cuando cambia algo del catálogo (publicación, ajustes, precios
 * de envío) para que la portada lo muestre al instante. Requiere la clave compartida
 * CATALOGO_REVALIDAR_SECRETO (la misma en los dos proyectos, solo de servidor).
 */
export async function POST(request: Request) {
  const secreto = process.env.CATALOGO_REVALIDAR_SECRETO;
  if (!secreto) return Response.json({ error: "no_configurado" }, { status: 503 });

  const recibido = (request.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  // Comparación en tiempo constante (sobre el hash, para que el largo no importe).
  const a = createHash("sha256").update(recibido).digest();
  const b = createHash("sha256").update(secreto).digest();
  if (!recibido || !timingSafeEqual(a, b)) return Response.json({ error: "no_autorizado" }, { status: 401 });

  // expire 0: el próximo visitante ya ve los datos nuevos.
  revalidateTag(ETIQUETA_CATALOGO, { expire: 0 });
  revalidatePath("/");
  return Response.json({ ok: true });
}
