import { useCallback, useSyncExternalStore } from "react";
import { parsearGuardado } from "@/lib/carrito";
import type { ItemCarrito } from "@/lib/tipos";

/**
 * Carrito guardado en localStorage: sobrevive a recargas y a navegar por el catálogo.
 * Solo guarda id + cantidad (los precios se leen siempre del catálogo vigente).
 * Se sincroniza entre pestañas con el evento "storage".
 */

const CLAVE = "libres-catalogo-carrito-v1";
const VACIO: ItemCarrito[] = [];
const oyentes = new Set<() => void>();

let rawCache: string | null | undefined;
let itemsCache: ItemCarrito[] = VACIO;
// Si el navegador no deja usar localStorage (modo privado estricto), el carrito vive en memoria.
let memoria: ItemCarrito[] | null = null;

function leer(): ItemCarrito[] {
  if (memoria) return memoria;
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(CLAVE);
  } catch {
    return itemsCache;
  }
  if (raw !== rawCache) {
    rawCache = raw;
    itemsCache = parsearGuardado(raw);
  }
  return itemsCache;
}

function suscribir(cb: () => void) {
  oyentes.add(cb);
  const alCambiarOtraPestana = (e: StorageEvent) => {
    if (e.key === CLAVE) cb();
  };
  window.addEventListener("storage", alCambiarOtraPestana);
  return () => {
    oyentes.delete(cb);
    window.removeEventListener("storage", alCambiarOtraPestana);
  };
}

export function guardarCarrito(items: ItemCarrito[]) {
  const raw = JSON.stringify(items);
  try {
    window.localStorage.setItem(CLAVE, raw);
    rawCache = raw;
    itemsCache = items;
    memoria = null;
  } catch {
    memoria = items;
  }
  oyentes.forEach((f) => f());
}

const enServidor = () => VACIO;

export function useCarrito() {
  const items = useSyncExternalStore(suscribir, leer, enServidor);
  const actualizar = useCallback((cambiar: (actual: ItemCarrito[]) => ItemCarrito[]) => {
    guardarCarrito(cambiar(leer()));
  }, []);
  return { items, actualizar };
}

/** El carrito tal como está guardado ahora (fuera de React). */
export function carritoActual(): ItemCarrito[] {
  return leer();
}
