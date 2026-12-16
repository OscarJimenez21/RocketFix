/* Envío y mensaje del pedido: mismas reglas y mismo texto que la tienda original */
import { CONFIG, nombreItem } from "../data/catalogo";
import type { LineaCarrito, ZonaEntrega } from "../types";
import { dinero } from "./formato";
import { PAGO_BOLD, calcularTotales, envioConCodigo, envioGratisPorCodigo } from "./descuentos";

export const envioDe = (zona: ZonaEntrega, subtotal: number) => {
  const e = CONFIG.envios[zona];
  return subtotal >= e.gratisDesde ? 0 : e.costo;
};

export const reglaEnvio = (zona: ZonaEntrega) => {
  const e = CONFIG.envios[zona];
  return `Envío de ${dinero(e.costo)}, gratis en compras desde ${dinero(e.gratisDesde)}.`;
};

export interface DatosPedido {
  nombre: string;
  /** 05/12/2026: celular del cliente (obligatorio solo para enviar el pedido desde la página, sin WhatsApp) */
  tel?: string;
  /** 05/12/2026: correo del cliente (opcional): le llega ahí la confirmación del pedido */
  correo?: string;
  entrega: ZonaEntrega;
  dir: string;
  pago: string;
  nota: string;
  /** Idea 34: franja de entrega preferida (Mañana, Tarde o vacío = sin preferencia) */
  franja?: string;
  /** 15/12/2026 (usuario): tipo y número de documento, obligatorios para hacer la factura sin volver a escribirle al cliente */
  tipoDoc?: string;
  doc?: string;
}

/** 15/12/2026: tipos de documento que se pueden elegir en el carrito (el primero es el que viene marcado) */
export const TIPOS_DOC = ["Cédula de ciudadanía", "Cédula de extranjería", "NIT", "Pasaporte", "PPT (Permiso por Protección Temporal)"];
/** El número sin puntos ni espacios (el guion del NIT se deja) y en mayúsculas */
export const docLimpio = (n: string) => n.replace(/[\s.]/g, "").toUpperCase();
/** Revisa que el número tenga la forma del tipo: cédula, NIT y PPT solo con números; pasaporte y cédula de extranjería pueden llevar letras */
export function docValido(tipo: string, n: string) {
  const x = docLimpio(n);
  if (tipo === "NIT") return /^\d{8,10}(-?\d)?$/.test(x);
  if (tipo === "Cédula de ciudadanía") return /^\d{5,10}$/.test(x);
  if (tipo.startsWith("PPT")) return /^\d{5,12}$/.test(x);
  return /^[A-Z0-9-]{4,20}$/.test(x);
}

/** Datos del pedido guardados en el navegador (para no volver a escribirlos al reabrir el carrito). Se leen campo por
    campo. Antes se usaban tal cual: si venían dañados o con otra forma (por ejemplo, de una versión anterior de la tienda),
    el carrito fallaba al dibujarse y la página quedaba en blanco */
const texto = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : "");
export function leerDatosPedido(guardado: string | null): DatosPedido {
  const vacio: DatosPedido = { nombre: "", entrega: "bogota", dir: "", pago: CONFIG.pagos.bogota[0] ?? "", nota: "" };
  try {
    const d: unknown = JSON.parse(guardado || "null");
    if (!d || typeof d !== "object") return vacio;
    const x = d as Record<string, unknown>;
    return { nombre: texto(x.nombre, 120), ...(texto(x.tel, 20) ? { tel: texto(x.tel, 20) } : {}), ...(texto(x.correo, 120) ? { correo: texto(x.correo, 120) } : {}), entrega: x.entrega === "nacional" ? "nacional" : "bogota", dir: texto(x.dir, 240), pago: texto(x.pago, 120) || vacio.pago, nota: texto(x.nota, 500), ...(FRANJAS.includes(texto(x.franja, 40)) ? { franja: texto(x.franja, 40) } : {}), ...(TIPOS_DOC.includes(texto(x.tipoDoc, 60)) ? { tipoDoc: texto(x.tipoDoc, 60) } : {}), ...(texto(x.doc, 24) ? { doc: texto(x.doc, 24) } : {}) };
  } catch {
    return vacio;
  }
}

/** Idea 34: franjas de entrega que puede pedir el cliente (la tienda las confirma por WhatsApp) */
export const FRANJAS = ["Mañana", "Tarde"];

/** Idea 35: número corto de pedido (RF- y 5 letras o números sin confusiones: sin 0/O ni 1/I) para buscarlo en WhatsApp */
export function nuevoNumeroPedido(azar: () => number = Math.random) {
  const letras = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
  let n = "RF-";
  for (let k = 0; k < 5; k++) n += letras[Math.floor(azar() * letras.length)] ?? "X";
  return n;
}

export const subtotalDe = (lineas: LineaCarrito[]) => lineas.reduce((s, l) => s + l.opcion.precio * l.cantidad, 0);

/** numero: el de idea 35 (va en el saludo). pagoEnLinea reemplaza el medio de pago cuando el cliente paga con Bold (incluye la referencia).
    codigo: el código de descuento que escribió (26/11/2026; solo vale sin tarjeta, igual que el 5 % por efectivo o transferencia) */
export function mensajePedido(lineas: LineaCarrito[], d: DatosPedido, pagoEnLinea?: string, numero?: string, codigo?: string) {
  const l = [`Hola ${CONFIG.nombre}, quiero hacer este pedido${numero ? ` (n.º ${numero})` : ""}:`, ""];
  for (const { producto, opcion, cantidad } of lineas) l.push(`• ${cantidad} × ${nombreItem(producto, opcion.nombre)}: ${dinero(opcion.precio * cantidad)}`);
  const s = subtotalDe(lineas);
  const envio = envioConCodigo(envioDe(d.entrega, s), codigo, s);
  const t = calcularTotales(s, envio, pagoEnLinea ? PAGO_BOLD : d.pago, codigo);
  l.push("", `Productos: ${dinero(s)}`);
  if (t.descuentoCodigo) l.push(`Código ${t.codigo}: -${dinero(t.descuentoCodigo)}`);
  if (envioGratisPorCodigo(codigo, s) && envioDe(d.entrega, s)) l.push(`Código ${codigo?.trim().toUpperCase()}: envío gratis`);
  if (t.descuentoPago) l.push(`Descuento 5% por pago en efectivo o transferencia: -${dinero(t.descuentoPago)}`);
  l.push(`Envío: ${envio ? dinero(envio) : "gratis"}`, `Total: ${dinero(t.total)}`, "", `Nombre: ${d.nombre || "(sin escribir)"}`);
  if (d.doc) l.push(`Documento: ${d.tipoDoc || TIPOS_DOC[0]} ${docLimpio(d.doc)}`);
  l.push(`Entrega: ${d.entrega === "bogota" ? "Domicilio en Bogotá y alrededores" : "Envío a otra ciudad"}`);
  l.push(`Dirección: ${d.dir || "(sin escribir)"}`);
  if (d.franja) l.push(`Prefiere recibirlo: en la ${d.franja.toLowerCase()}`);
  l.push(`Pago: ${pagoEnLinea || d.pago}`);
  if (d.nota) l.push(`Nota: ${d.nota}`);
  return l.join("\n");
}
