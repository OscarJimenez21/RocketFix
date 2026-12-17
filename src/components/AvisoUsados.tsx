import { conNombre, waLink } from "../lib/whatsapp";
import { IconoWhatsApp } from "./Iconos";

/** 16/12/2026 (regla del usuario): en la página solo se venden productos nuevos. Los celulares y computadores usados,
    CPO u open box se venden únicamente por WhatsApp, porque su disponibilidad cambia (no hay stock fijo).
    Va debajo de la introducción de Celulares y Computadores, también en celular */
export function AvisoUsados({ que }: { que: "celular" | "computador" }) {
  return (
    <div className="tarjeta mt-4 flex max-w-2xl flex-col gap-2 border-l-4 border-l-wa px-3.5 py-3 text-sm sm:flex-row sm:items-center sm:justify-between sm:gap-3 sm:p-4">
      <div className="min-w-0">
        <p className="font-semibold text-tinta">¿Buscas un {que} usado o de segunda?</p>
        {/* En celular, una sola frase para que los productos no bajen tanto */}
        <p className="mt-0.5 text-tinta-2 sm:hidden">Aquí todo es nuevo. Los usados, CPO y open box se venden solo por WhatsApp.</p>
        <p className="mt-1 hidden text-tinta-2 sm:block">
          Aquí todo es nuevo, en caja sellada. Los equipos usados, CPO y open box los vendemos solo por WhatsApp, porque lo
          que tenemos disponible cambia cada semana.
        </p>
      </div>
      <a href={waLink(conNombre(`Hola {nombre}, busco un ${que} usado. Me interesa: `))} target="_blank" rel="noopener"
        className="btn btn-wa shrink-0 self-start max-sm:min-h-[44px] max-sm:py-2 max-sm:text-sm sm:self-center">
        <IconoWhatsApp />Preguntar por WhatsApp
      </a>
    </div>
  );
}
