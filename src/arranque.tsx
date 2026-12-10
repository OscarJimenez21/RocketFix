/* Arranque de la tienda. Lo carga src/main.tsx cuando ya llegó la lista de productos (datos/productos.json). */
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import { Limite } from "./components/Limite";
import { BASE, direccionDe, leerRuta } from "./lib/rutas";
import { aplicarTema } from "./lib/tema";
import { registrarTrabajador } from "./lib/instalar";

// Enlaces viejos con # (/RocketFix/#p/sa07, /RocketFix/#celulares): la dirección pasa a la limpia (/RocketFix/p/sa07/).
// Las secciones de la portada (/RocketFix/#servicios) se quedan como están
if (location.hash && (location.pathname === BASE || location.pathname === `${BASE}index.html`)) {
  const r = leerRuta(location.hash);
  if (r.tipo !== "inicio") {
    const destino = new URL(direccionDe(r), location.href);
    history.replaceState(null, "", destino.pathname + location.search + destino.hash);
  }
}
// El contenido estático (para quien no ejecuta JavaScript) ya no hace falta
document.getElementById("estatico")?.remove();

// Al recargar, la página empieza arriba (en la portada, en un producto o en cualquier sección) en vez de que el navegador
// la devuelva al punto donde estaba. Volver con «atrás» dentro de la tienda sigue regresando al mismo punto: eso lo
// maneja la tienda misma (lib/rutas.ts). Las anclas como #categorias también, al montar la portada
if ("scrollRestoration" in history) history.scrollRestoration = "manual";
window.scrollTo(0, 0);
// 10/12/2026: al RECARGAR siempre arriba. Antes, si la dirección tenía una sección de la portada (/#calificaciones, que
// queda al tocar «Calificaciones» en la barra de secciones), la página volvía a bajar hasta ella; y algunos navegadores
// (Safari en iPhone) devolvían la página al punto donde estaba cuando terminaba de cargar. Ahora, en una recarga, se quita
// la sección de la dirección y se sube arriba otra vez al terminar de cargar, salvo que la persona ya se haya movido.
const recarga = (performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined)?.type === "reload";
if (recarga) {
  if (location.hash && (location.pathname === BASE || location.pathname === `${BASE}index.html`) && leerRuta(location.hash).tipo === "inicio")
    history.replaceState(null, "", location.pathname + location.search);
  let movio = false;
  const marcar = () => { movio = true; };
  for (const ev of ["wheel", "touchstart", "keydown"]) window.addEventListener(ev, marcar, { once: true, passive: true });
  const arriba = () => { if (!movio) window.scrollTo(0, 0); };
  const repetir = () => { arriba(); requestAnimationFrame(arriba); window.setTimeout(arriba, 250); window.setTimeout(arriba, 700); };
  if (document.readyState === "complete") repetir(); else window.addEventListener("load", repetir, { once: true });
  window.addEventListener("pageshow", e => { if (e.persisted) repetir(); });
}

// Solo al trabajar en local: las animaciones en prueba que se apagaron en el panel de revisión siguen apagadas al recargar
if (import.meta.env.DEV) {
  try {
    for (const n of JSON.parse(localStorage.getItem("rf-animaciones-apagadas") || "[]") as number[]) document.documentElement.classList.add(`sin-a${n}`);
  } catch { /* sin almacenamiento */ }
}

// 25/11/2026: siempre colores de día (se retiró el modo noche); borra lo que alguien hubiera elegido antes
aplicarTema();

const raiz = document.getElementById("root");
if (!raiz) throw new Error("Falta #root en index.html");
createRoot(raiz).render(
  <StrictMode>
    {/* Último recurso: si falla algo fuera de la página (cabecera, carrito), al menos queda el aviso con WhatsApp */}
    <Limite>
      <App />
    </Limite>
  </StrictMode>
);

// Mejora 3: visitas siguientes más rápidas y la tienda abre aunque no haya señal (ver public/sw.js)
registrarTrabajador();
