/* 05/12/2026: pedido enviado desde la página, sin WhatsApp. Va al servicio de Cloudflare del panel de Rocket Fix
   (el mismo de las calificaciones, CONFIG.resenas.url + "pedido"), que vuelve a calcular los precios con los publicados
   y lo guarda para verlo en el panel privado (<url>admin, pestaña Pedidos). */
import { CONFIG } from "../data/catalogo";
import type { LineaCarrito } from "../types";
import { docLimpio, TIPOS_DOC, type DatosPedido } from "./pedido";
import { paseTurnstile } from "./turnstile";

const URL_PANEL = CONFIG.resenas?.url ?? "";
/** Hay servicio configurado para recibir pedidos en la página */
export const pedidoWebActivo = () => Boolean(URL_PANEL);

/** Solo los números del celular; vale con 10 dígitos (celular colombiano) o con indicativo (57 + 10) */
export const telefonoLimpio = (t: string) => t.replace(/\D/g, "");
export const telefonoValido = (t: string) => { const n = telefonoLimpio(t); return /^(57)?3\d{9}$/.test(n) || (n.length >= 10 && n.length <= 15); };
/** 05/12/2026: el correo es opcional; si lo escriben, debe parecer un correo (el servicio ignora los que no) */
export const correoValido = (t: string) => /^[^\s@<>()",;:]+@[^\s@<>()",;:]+\.[a-z]{2,}$/i.test(t.trim());

/** Lo que se envía: productos por id, versión (índice) y cantidad; el servicio los vuelve a calcular */
export function cuerpoPedido(lineas: LineaCarrito[], d: DatosPedido, numero: string, subtotal: number, total: number, codigo?: string, boldRef?: string) {
  return {
    numero, nombre: d.nombre.trim(), tel: telefonoLimpio(d.tel ?? ""), correo: (d.correo ?? "").trim(),
    // 15/12/2026: documento para la factura
    tipoDoc: d.tipoDoc || TIPOS_DOC[0], doc: docLimpio(d.doc ?? ""), zona: d.entrega, dir: d.dir.trim(), franja: d.franja ?? "", pago: d.pago, nota: d.nota.trim(),
    codigo: codigo ?? "", items: lineas.map(l => ({ id: l.producto.id, opcion: l.indice, cantidad: l.cantidad })), subtotal, total,
    // 06/12/2026: con la referencia de Bold, el panel revisa el pago con Bold y marca el pedido como «Pagado» solo
    ...(boldRef ? { boldRef } : {})
  };
}

export class PreciosDesactualizados extends Error {}

/** 06/12/2026: «Sigue tu pedido». Con el número y el celular, el panel devuelve en qué va (sin datos personales) */
export interface Seguimiento {
  numero: string; estado: string; recibido: string; entrega: string; total: number; envio: number;
  lineas: { nombre: string; cantidad: number }[]; historial: { estado: string; fecha: string }[];
  transportadora?: string; guia?: string; pagoBold?: string;
}
export class SinPedido extends Error {}
/** c: la clave del enlace «Seguir mi pedido» de los correos (reemplaza al celular; el celular nunca va en el enlace) */
export async function consultarSeguimiento(numero: string, tel: string, c?: string): Promise<Seguimiento> {
  const r = await fetch(`${URL_PANEL}seguimiento`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(c ? { numero: numero.trim(), c } : { numero: numero.trim(), tel: telefonoLimpio(tel) }) });
  const j = (await r.json().catch(() => ({}))) as Partial<Seguimiento> & { error?: string };
  if (r.status === 404) throw new SinPedido(j.error || "No encontramos un pedido con ese número y ese celular.");
  if (!r.ok || !j.estado) throw new Error(j.error || `Error ${r.status}`);
  return j as Seguimiento;
}

/* 24/12/2026 (usuario): «Mis pedidos». El cliente escribe su correo, le llega un código de 6 números y ve todos los
   pedidos que hizo con ese correo, sin crear cuenta ni contraseña. La sesión (una llave al azar que da el panel) se guarda
   en este navegador 30 días; «Salir» la borra aquí y en el panel. */
export interface PedidoCliente extends Seguimiento {
  lineas: { id?: string; nombre: string; cantidad: number; total?: number }[];
  /** Clave del enlace «Seguir mi pedido» (abre el seguimiento sin escribir el celular) */
  clave?: string;
}
const SESION = "rf-mis-pedidos";
export function sesionGuardada(): { token: string; correo: string } | null {
  try { const s = JSON.parse(localStorage.getItem(SESION) || "null") as { token?: string; correo?: string } | null; return s?.token && s.correo ? { token: s.token, correo: s.correo } : null; } catch { return null; }
}
const guardarSesion = (token: string, correo: string) => { try { localStorage.setItem(SESION, JSON.stringify({ token, correo })); } catch { /* sin almacenamiento */ } };
const olvidarSesion = () => { try { localStorage.removeItem(SESION); } catch { /* sin almacenamiento */ } };
export class SesionVencida extends Error {}
async function llamarCuenta<T>(ruta: string, cuerpo: object): Promise<T> {
  const r = await fetch(`${URL_PANEL}cuenta/${ruta}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(cuerpo) });
  const j = (await r.json().catch(() => ({}))) as T & { error?: string };
  if (r.status === 401 && ruta === "pedidos") { olvidarSesion(); throw new SesionVencida(j.error || "Tu sesión terminó. Vuelve a entrar con tu correo."); }
  if (!r.ok) throw new SinPedido(j.error || `Error ${r.status}`);
  return j;
}
/** Pide el código. El panel responde igual si el correo tiene pedidos o no (no se puede averiguar quién compró) */
export async function pedirCodigo(correo: string) {
  const turnstile = await paseTurnstile();
  await llamarCuenta("pin", { correo: correo.trim(), ...(turnstile ? { turnstile } : {}) });
}
export async function entrarConCodigo(correo: string, pin: string) {
  const j = await llamarCuenta<{ token: string; correo: string; pedidos: PedidoCliente[] }>("entrar", { correo: correo.trim(), pin: pin.replace(/\D/g, "") });
  guardarSesion(j.token, j.correo);
  return j;
}
export const misPedidos = (token: string) => llamarCuenta<{ correo: string; pedidos: PedidoCliente[] }>("pedidos", { token });
export async function salirDeMisPedidos() {
  const s = sesionGuardada();
  olvidarSesion();
  if (s) await llamarCuenta("salir", { token: s.token }).catch(() => {});
}

/** Envía el pedido. Devuelve el número con que quedó guardado */
export async function enviarPedidoWeb(cuerpo: ReturnType<typeof cuerpoPedido>): Promise<string> {
  // 09/12/2026 (seguridad): pase de Cloudflare Turnstile (persona, no programa); vacío si no hay Turnstile
  const turnstile = await paseTurnstile();
  const r = await fetch(`${URL_PANEL}pedido`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(turnstile ? { ...cuerpo, turnstile } : cuerpo) });
  if (r.status === 409) throw new PreciosDesactualizados();
  const j = (await r.json().catch(() => ({}))) as { ok?: boolean; numero?: string; error?: string };
  if (!r.ok || !j.ok) throw new Error(j.error || `Error ${r.status}`);
  return j.numero || cuerpo.numero;
}
