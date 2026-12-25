/* 25/12/2026: «Avísame si baja de precio». El cliente deja su correo en un producto; el panel (servicio rocketfix-resenas,
   rutas /alerta/…) le envía un correo para confirmar. Confirmado, cada noche compara el precio con el catálogo publicado
   y, si bajó, le escribe una sola vez. Los enlaces de los correos abren /avisos-de-precio/?confirmar=… o ?quitar=… */
import { CONFIG } from "../data/catalogo";
import { paseTurnstile } from "./turnstile";

const URL_PANEL = CONFIG.resenas?.url ?? "";
export const alertasActivas = () => Boolean(URL_PANEL);

async function llamar<T>(ruta: string, cuerpo: object): Promise<T> {
  const r = await fetch(`${URL_PANEL}alerta/${ruta}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(cuerpo) });
  const j = (await r.json().catch(() => ({}))) as T & { error?: string };
  if (!r.ok) throw new Error(j.error || `Error ${r.status}`);
  return j;
}

/** Pide el aviso: al correo le llega un enlace para confirmarlo */
export async function pedirAviso(producto: string, correo: string) {
  const turnstile = await paseTurnstile();
  await llamar("crear", { producto, correo: correo.trim(), ...(turnstile ? { turnstile } : {}) });
}
export const confirmarAviso = (token: string) =>
  llamar<{ producto: string; nombre: string; precio: number | null; quitar: string }>("confirmar", { token });
export const quitarAviso = (token: string) => llamar<{ ok: true }>("quitar", { token });
