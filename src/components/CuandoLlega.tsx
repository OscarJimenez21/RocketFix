/* 25/12/2026: cuándo llega en Bogotá, en vivo («Llega hoy si lo pides en las próximas 2 h 15 min»), según la regla
   publicada de entrega el mismo día (ver entregaMismoDia en lib/horario.ts). Se actualiza cada 30 segundos.
   Va en la página de producto y en el carrito (con entrega en Bogotá). */
import { useEffect, useState } from "react";
import { CONFIG } from "../data/catalogo";
import { duracion, entregaMismoDia } from "../lib/horario";

export function CuandoLlega({ className = "", verbo = "lo pides" }: { className?: string; verbo?: string }) {
  const [e, setE] = useState(() => entregaMismoDia());
  useEffect(() => {
    const t = window.setInterval(() => setE(entregaMismoDia()), 30_000);
    return () => window.clearInterval(t);
  }, []);
  if (!e) return null;
  return (
    <p className={`flex items-start gap-2.5 rounded-xl border border-marca/25 bg-marca-suave px-3.5 py-2.5 text-sm text-tinta ${className}`}>
      <span aria-hidden="true" className="relative mt-[5px] flex h-2.5 w-2.5 shrink-0">
        {e.hoy && <span className="absolute inline-flex h-full w-full rounded-full bg-marca opacity-60 motion-safe:animate-ping" />}
        <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-marca" />
      </span>
      {e.hoy
        ? <span><strong>Llega hoy</strong> en Bogotá y alrededores si {verbo} en las próximas <strong className="tabular-nums">{duracion(e.faltan)}</strong></span>
        : <span><strong>Entrega el mismo día</strong> en Bogotá y alrededores si {verbo} antes de las {CONFIG.corteMismoDia} {e.dia}</span>}
    </p>
  );
}
