/* 09/12/2026 (seguridad): Cloudflare Turnstile. Antes de enviar un pedido o una calificación, la página pide a Cloudflare
   un «pase» que demuestra que quien envía es una persona y no un programa. Casi siempre es invisible; solo si Cloudflare
   duda aparece una casilla pequeña abajo a la derecha. El servicio rocketfix-resenas comprueba el pase.
   Si no hay llave (CONFIG.resenas.turnstile vacío) o Cloudflare no responde, devuelve "" y el envío sigue: el servicio
   decide qué hacer (un pedido sin pase se guarda marcado, nunca se pierde). */
import { CONFIG } from "../data/catalogo";

const LLAVE = CONFIG.resenas?.turnstile ?? "";
const SCRIPT = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

interface Turnstile {
  render: (caja: HTMLElement, opciones: Record<string, unknown>) => string;
  remove: (id: string) => void;
}
declare global {
  interface Window { turnstile?: Turnstile }
}

let carga: Promise<void> | null = null;
function cargar(): Promise<void> {
  if (window.turnstile) return Promise.resolve();
  carga ??= new Promise<void>((listo, fallo) => {
    const s = document.createElement("script");
    s.src = SCRIPT;
    s.async = true;
    s.onload = () => listo();
    s.onerror = () => { carga = null; fallo(new Error("No cargó Turnstile")); };
    document.head.appendChild(s);
  });
  return carga;
}

/** Pase de un solo uso para el próximo envío ("" si no hay Turnstile o no se pudo obtener) */
export async function paseTurnstile(espera = 15000): Promise<string> {
  // En las pruebas automáticas (sin internet) no se usa
  if (!LLAVE || typeof document === "undefined" || import.meta.env.MODE === "test") return "";
  try {
    // Si el script de Cloudflare no carga a tiempo, se sigue sin pase
    const cargo = await Promise.race([cargar().then(() => true), new Promise<false>(r => window.setTimeout(() => r(false), espera))]);
    if (!cargo) return "";
    const t = window.turnstile;
    if (!t) return "";
    return await new Promise<string>(listo => {
      const caja = document.createElement("div");
      caja.style.cssText = "position:fixed;right:12px;bottom:12px;z-index:2147483647";
      document.body.appendChild(caja);
      let id = "", hecho = false;
      const fin = (pase: string) => {
        if (hecho) return;
        hecho = true;
        window.clearTimeout(reloj);
        try { if (id) t.remove(id); } catch { /* ya no está */ }
        caja.remove();
        listo(pase);
      };
      const reloj = window.setTimeout(() => fin(""), espera);
      id = t.render(caja, {
        sitekey: LLAVE, appearance: "interaction-only", language: "es", action: "envio",
        callback: (pase: string) => fin(pase), "error-callback": () => fin(""), "expired-callback": () => fin("")
      });
    });
  } catch { return ""; }
}
