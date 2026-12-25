/* Estado de atención (abierto / cerrado) según el horario de la configuración.
   Idea 100: los festivos de Colombia (lib/festivos.ts) cuentan como cerrados, igual que el domingo («Domingo y festivos»). */
import { CONFIG } from "../data/catalogo";
import { festivo } from "./festivos";

export const DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
const minutos = (hhmm: string) => {
  const [h = 0, m = 0] = hhmm.split(":").map(Number);
  return h * 60 + m;
};
export const hora = (hhmm: string) => {
  const [h = 0, m = 0] = hhmm.split(":").map(Number);
  return new Date(2000, 0, 1, h, m).toLocaleTimeString(CONFIG.idioma, { hour: "numeric", minute: "2-digit" });
};
/** Turno de un día (null los festivos) */
const turno = (fecha: Date) => (festivo(fecha) ? undefined : CONFIG.horario.find(t => t.dias.includes(fecha.getDay()) && t.abre));

export function estadoAtencion(ahora = new Date()): { abierto: boolean; texto: string } {
  const m = ahora.getHours() * 60 + ahora.getMinutes();
  const hoy = turno(ahora);
  if (hoy?.abre && hoy.cierra && m >= minutos(hoy.abre) && m < minutos(hoy.cierra)) return { abierto: true, texto: `Abierto ahora · hasta ${hora(hoy.cierra)}` };
  if (hoy?.abre && m < minutos(hoy.abre)) return { abierto: false, texto: `Cerrado · abre hoy ${hora(hoy.abre)}` };
  const motivo = festivo(ahora) ? "Hoy es festivo" : "Cerrado";
  for (let i = 1; i <= 14; i++) {
    const dia = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate() + i);
    const t = turno(dia);
    if (t?.abre) return { abierto: false, texto: `${motivo} · abre ${i === 1 ? "mañana" : i < 7 ? "el " + DIAS[dia.getDay()] : `el ${dia.getDate()}/${dia.getMonth() + 1}`} ${hora(t.abre)}` };
  }
  return { abierto: false, texto: "Sin atención" };
}

/** La hora de Bogotá (UTC−5, sin horario de verano), aunque el equipo de la persona esté en otra zona horaria. Las
    fechas que devuelve tienen en sus campos locales (getHours, getDay…) la hora de Bogotá */
export function ahoraEnBogota(ahora = new Date()): Date {
  return new Date(ahora.getTime() + (ahora.getTimezoneOffset() - 300) * 60_000);
}

/** «3:00 p. m.» → minutos desde la medianoche (900) */
export function minutosDeTexto(texto: string): number | null {
  const m = /(\d{1,2}):(\d{2})\s*([ap])/i.exec(texto);
  if (!m) return null;
  const h = Number(m[1]) % 12 + (m[3]?.toLowerCase() === "p" ? 12 : 0);
  return h * 60 + Number(m[2]);
}

/** 25/12/2026: cuándo llega un pedido en Bogotá según la regla publicada (CONFIG.domicilio): el mismo día en pedidos
    hechos antes de CONFIG.corteMismoDia, en días de atención (lunes a sábado que no sean festivo).
    · `hoy` con los minutos que faltan para el corte, si todavía se alcanza.
    · Si no, el próximo día de atención (para decir «pídelo antes de las 3:00 p. m. del lunes»). No promete nada más. */
export function entregaMismoDia(ahora = ahoraEnBogota()): { hoy: true; faltan: number } | { hoy: false; dia: string } | null {
  const corte = minutosDeTexto(CONFIG.corteMismoDia);
  if (corte == null) return null;
  const m = ahora.getHours() * 60 + ahora.getMinutes();
  if (turno(ahora) && m < corte) return { hoy: true, faltan: corte - m };
  for (let i = 1; i <= 14; i++) {
    const dia = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate() + i);
    if (turno(dia)) return { hoy: false, dia: i === 1 ? "de mañana" : i < 7 ? `del ${DIAS[dia.getDay()]}` : `del ${dia.getDate()}/${dia.getMonth() + 1}` };
  }
  return null;
}

/** «2 h 15 min», «45 min» */
export function duracion(min: number): string {
  const h = Math.floor(min / 60), m = min % 60;
  return h ? `${h} h${m ? ` ${m} min` : ""}` : `${m} min`;
}

/** Filas del horario para mostrar: [días, horas] */
export const filasHorario = () =>
  CONFIG.horario.map(t => [t.etiqueta, t.abre && t.cierra ? `${hora(t.abre)} – ${hora(t.cierra)}` : "Cerrado"] as const);

/** Próximo festivo desde hoy (para avisarlo en el horario), dentro de los próximos `dias` */
export function proximoFestivo(ahora = new Date(), dias = 10): { nombre: string; fecha: Date } | null {
  for (let i = 0; i <= dias; i++) {
    const f = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate() + i);
    const n = festivo(f);
    if (n && f.getDay() !== 0) return { nombre: n, fecha: f };
  }
  return null;
}
