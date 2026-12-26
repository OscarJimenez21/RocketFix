/* 26/11/2026 (idea 6, como «Comparar» de Samsung y Best Buy): hasta 3 productos elegidos para comparar. Se guardan en
   este navegador mientras la persona sigue mirando la tienda; la bandeja de abajo y las tarjetas se enteran al cambiar. */
import { useEffect, useState } from "react";

export const TOPE_COMPARAR = 3;
const CLAVE = "rf-comparar";
const EVENTO = "rf:comparar";

function leer(): string[] {
  try {
    const v = JSON.parse(sessionStorage.getItem(CLAVE) ?? "[]") as unknown;
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string").slice(0, TOPE_COMPARAR) : [];
  } catch {
    return [];
  }
}
function guardar(ids: string[]) {
  try { sessionStorage.setItem(CLAVE, JSON.stringify(ids)); } catch { /* sin almacenamiento: dura mientras la página siga abierta */ }
  memoria = ids;
  window.dispatchEvent(new Event(EVENTO));
}
let memoria: string[] = typeof window === "undefined" ? [] : leer();

/** Quita o pone un producto. Devuelve false si ya había 3 y no cupo */
export function alternarComparar(id: string): boolean {
  if (memoria.includes(id)) { guardar(memoria.filter(x => x !== id)); return true; }
  if (memoria.length >= TOPE_COMPARAR) return false;
  guardar([...memoria, id]);
  return true;
}
export const limpiarComparar = () => guardar([]);

/* 25/12/2026: la comparación se comparte con un enlace (/?comparar=id1,id2,id3), como el carrito compartido.
   El enlace lleva solo qué productos; al abrirlo se muestran lado a lado. */
const ID_RE = /^[\w-]{1,60}$/;

export function enlaceComparar(ids: string[], origen = location.origin, base = import.meta.env.BASE_URL) {
  return `${origen}${base}?comparar=${ids.slice(0, TOPE_COMPARAR).map(encodeURIComponent).join(",")}`;
}

/** Lee ?comparar= de la dirección: solo id con buena forma que existan en la tienda, sin repetir y máximo 3 */
export function leerCompararCompartido(busqueda: string, existe: (id: string) => boolean): string[] {
  const crudo = new URLSearchParams(busqueda).get("comparar");
  if (!crudo) return [];
  const out: string[] = [];
  for (const parte of crudo.split(",")) {
    const id = parte.trim();
    if (ID_RE.test(id) && existe(id) && !out.includes(id)) out.push(id);
    if (out.length >= TOPE_COMPARAR) break;
  }
  return out;
}

export const fijarComparar = (ids: string[]) => guardar(ids.slice(0, TOPE_COMPARAR));

/** Normaliza un valor de la ficha para saber si dos productos dicen lo mismo («8 GB» = «8gb») */
const normal = (v: string) => v.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, "").replace(/[.,;:]+$/, "");

/** true si todos los productos traen ese dato y dicen lo mismo */
export function filaIgual(valores: string[]): boolean {
  if (valores.some(v => !v.trim())) return false;
  const primero = normal(valores[0] ?? "");
  return valores.every(v => normal(v) === primero);
}

export function useComparar(): string[] {
  const [ids, setIds] = useState(memoria);
  useEffect(() => {
    const oir = () => setIds(memoria);
    window.addEventListener(EVENTO, oir);
    return () => window.removeEventListener(EVENTO, oir);
  }, []);
  return ids;
}
