/**
 * Límite simple de pedidos por IP para las rutas públicas (evita que un script golpee la
 * base sin parar). Es en memoria: alcanza para un comercio; en un hosting con varias
 * instancias cada una cuenta por separado.
 */
const ventanas = new Map<string, number[]>();

export function permitido(clave: string, maximo: number, ventanaMs = 60_000): boolean {
  const ahora = Date.now();
  const recientes = (ventanas.get(clave) ?? []).filter((t) => ahora - t < ventanaMs);
  if (recientes.length >= maximo) {
    ventanas.set(clave, recientes);
    return false;
  }
  recientes.push(ahora);
  ventanas.set(clave, recientes);
  // Limpieza ocasional para que el mapa no crezca sin fin.
  if (ventanas.size > 5000) {
    for (const [k, v] of ventanas) if (v.every((t) => ahora - t >= ventanaMs)) ventanas.delete(k);
  }
  return true;
}

export function ipDe(request: Request): string {
  const reenviada = request.headers.get("x-forwarded-for");
  return (reenviada?.split(",")[0] ?? request.headers.get("x-real-ip") ?? "local").trim();
}

/** Lee el cuerpo JSON con un tope de tamaño. Devuelve undefined si no es JSON válido. */
export async function leerJson(request: Request, maxBytes = 20_000): Promise<unknown> {
  const largo = Number(request.headers.get("content-length") ?? "0");
  if (largo > maxBytes) return undefined;
  const texto = await request.text();
  if (texto.length > maxBytes) return undefined;
  try {
    return JSON.parse(texto);
  } catch {
    return undefined;
  }
}
