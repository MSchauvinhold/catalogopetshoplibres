/**
 * Plata en centavos enteros: nunca se suman decimales de JavaScript (0,1 + 0,2 ≠ 0,3).
 * Los importes llegan de la base como numeric(12,2); se pasan a centavos al entrar y se
 * vuelven a pesos solo para mostrar.
 */

export function aCentavos(pesos: number): number {
  return Math.round(Number(pesos) * 100);
}

export function aPesos(centavos: number): number {
  return centavos / 100;
}

/** Precio unitario x cantidad, en centavos. */
export function subtotalCentavos(precio: number, cantidad: number): number {
  return aCentavos(precio) * cantidad;
}

const enteros = new Intl.NumberFormat("es-AR", { maximumFractionDigits: 0 });
const conCentavos = new Intl.NumberFormat("es-AR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** $25.000 — o $4.500,50 si tiene centavos. */
export function formatPesos(pesos: number): string {
  const c = aCentavos(pesos);
  const signo = c < 0 ? "-" : "";
  const abs = Math.abs(c);
  return `${signo}$${abs % 100 === 0 ? enteros.format(abs / 100) : conCentavos.format(abs / 100)}`;
}

/** Igual que formatPesos pero recibe centavos. */
export function formatCentavos(centavos: number): string {
  return formatPesos(aPesos(centavos));
}

/** Porcentaje de descuento redondeado hacia abajo: 60.000 -> 52.000 = 13 %. */
export function porcentajeDescuento(precio: number, anterior: number | null): number | null {
  if (anterior == null || anterior <= precio || anterior <= 0) return null;
  const p = Math.floor(((aCentavos(anterior) - aCentavos(precio)) * 100) / aCentavos(anterior));
  return p >= 1 ? p : null;
}
