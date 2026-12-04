/**
 * Las fotos de los productos son las mismas del inventario (Cloudinary). Cloudinary entrega
 * cada tamaño recortado y comprimido (formato y calidad automáticos), así que no hace falta
 * una segunda optimización.
 */
export function imagenOptimizada(url: string | null | undefined, ancho: number, alto = ancho): string | null {
  if (!url) return null;
  if (!/^https:\/\//.test(url)) return null;
  if (!url.includes("res.cloudinary.com") || !url.includes("/upload/")) return url;
  return url.replace("/upload/", `/upload/c_limit,w_${ancho},h_${alto},f_auto,q_auto/`);
}

/** Dos letras para un producto sin foto: "Balanceado perro" => "BP". */
export function iniciales(nombre: string): string {
  const palabras = nombre.trim().split(/\s+/).filter(Boolean);
  if (palabras.length === 0) return "?";
  const letras = palabras.length === 1 ? palabras[0].slice(0, 2) : palabras[0][0] + palabras[1][0];
  return letras.toUpperCase();
}
