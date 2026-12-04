/**
 * Limpieza de lo que escribe el cliente. Se aplica igual en el navegador (para mostrar
 * errores al toque) y en el servidor (que es el que manda).
 */

// Caracteres de control y de formato invisibles (incluye los de dirección de texto, que
// permiten "esconder" o dar vuelta texto en un mensaje).
const CONTROL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F­​-‏‪-‮⁠-⁤⁦-⁩﻿]/g;

/** Una línea: sin controles, espacios colapsados, recortada a `max` caracteres. */
export function limpiarLinea(valor: unknown, max: number): string {
  if (typeof valor !== "string") return "";
  return valor
    .normalize("NFC")
    .replace(/[\r\n\t]+/g, " ")
    .replace(CONTROL, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max)
    .trim();
}

/** Texto de varias líneas (observaciones): conserva saltos, máximo `maxLineas` líneas. */
export function limpiarParrafo(valor: unknown, max: number, maxLineas = 8): string {
  if (typeof valor !== "string") return "";
  const lineas = valor
    .normalize("NFC")
    .replace(/\r\n?/g, "\n")
    .replace(/\t/g, " ")
    .replace(CONTROL, "")
    .split("\n")
    .map((l) => l.replace(/\s+/g, " ").trim());
  // Sin líneas vacías repetidas ni al principio/final.
  const compactas: string[] = [];
  for (const l of lineas) {
    if (l === "" && (compactas.length === 0 || compactas[compactas.length - 1] === "")) continue;
    compactas.push(l);
  }
  while (compactas.length && compactas[compactas.length - 1] === "") compactas.pop();
  return compactas.slice(0, maxLineas).join("\n").slice(0, max).trim();
}

/** Solo los dígitos de un teléfono: "+54 9 (379) 412-3456" => "5493794123456". */
export function soloDigitos(valor: unknown): string {
  return typeof valor === "string" ? valor.replace(/\D+/g, "") : "";
}

/** Para buscar sin importar mayúsculas ni acentos: "Ñandú Cachorro" => "nandu cachorro". */
export function normalizarBusqueda(valor: string): string {
  return valor
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

/** "Alimento balanceado" => "alimento-balanceado" (para anclas y URLs). */
export function slug(valor: string): string {
  return normalizarBusqueda(valor).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "categoria";
}
