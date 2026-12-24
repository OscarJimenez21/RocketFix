/* 09/12/2026: «¿Qué necesitas hoy?» — cuatro accesos para quien entra por primera vez: comprar, reparar, cámaras o
   compras de empresa. Cada uno lleva a una página que ya existe.
   10/12/2026 (pedido del usuario: «que sea lo primero que vea el cliente para que nos conozca»): va justo debajo de la
   portada, dentro de la presentación de la empresa, en la franja verde noche. Solo texto e íconos de línea: no pesa. */
import { lazy, Suspense } from "react";
import { hrefDe } from "../../lib/rutas";
import { CieloContinuo } from "../../components/Despegue";
import { DECORAR } from "../../lib/temporada";
import { Horizonte } from "./Portada";

// La decoración de la temporada (en Navidad: nieve y esferas colgando), la misma que usan las franjas de la portada
const Decoracion = DECORAR ? lazy(() => import("../../components/temporada/Decoracion")) : null;
import { IconoBolsa, IconoCheck, IconoFlecha } from "../../components/Iconos";

const base = { fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true };
export const IconoLlave = ({ className = "h-6 w-6" }: { className?: string }) => (
  <svg viewBox="0 0 24 24" className={className} {...base}><path d="M14.5 6.5a4 4 0 0 0 5 5L12 19a2.1 2.1 0 0 1-3-3l7.5-7.5" /><path d="M14.5 6.5l3-3a4 4 0 0 1 3 3l-3 3" /></svg>
);
export const IconoCamaraSeguridad = ({ className = "h-6 w-6" }: { className?: string }) => (
  <svg viewBox="0 0 24 24" className={className} {...base}><path d="M3 7h13l4 3-4 3H3z" /><path d="M7 13v4M4 19h6" /><circle cx="9" cy="10" r="1" /></svg>
);
export const IconoEdificio = ({ className = "h-6 w-6" }: { className?: string }) => (
  <svg viewBox="0 0 24 24" className={className} {...base}><path d="M4 21V5l8-2v18M12 9h8v12M3 21h18" /><path d="M7.5 8h1M7.5 12h1M7.5 16h1M15.5 13h1M15.5 17h1" /></svg>
);

export const OPCIONES = [
  { icono: IconoBolsa, titulo: "Comprar tecnología", texto: "Celulares, computadores, gaming, accesorios y más.", href: hrefDe("categorias"), accion: "Ver categorías" },
  { icono: IconoLlave, titulo: "Reparar un equipo", texto: "Celulares y computadores, con valor aproximado antes de empezar.", href: hrefDe("servicios"), accion: "Solicitar servicio" },
  { icono: IconoCamaraSeguridad, titulo: "Instalar cámaras", texto: "Para tu casa o tu negocio, con visita técnica.", href: hrefDe("blog-camaras"), accion: "Ver cómo lo hacemos" },
  { icono: IconoEdificio, titulo: "Equipos para tu empresa", texto: "Varios equipos para tu oficina o colegio, con cotización.", href: hrefDe("empresas"), accion: "Pedir cotización" }
];

const DATOS = ["Cerca de mil productos con precio a la vista", "Servicio técnico propio", "Envíos a todo Colombia", "Garantía por escrito"];

/** Presentación de la empresa debajo de la portada: quiénes somos en dos líneas y qué puede hacer aquí el cliente */
export function Presentacion() {
  return (
    <section aria-labelledby="presentacion" className="relative isolate overflow-hidden bg-marca-oscuro text-white">
      {/* 10/12/2026: sigue el mismo cielo de la portada (estrellas, fugaces y la decoración de la temporada) y cierra con
          el horizonte que antes tenía la portada: las dos se ven como una sola introducción a la empresa */}
      <CieloContinuo />
      {Decoracion && <Suspense fallback={null}><Decoracion donde="seccion" /></Suspense>}
      <Horizonte />
      <div className="contenedor grid gap-10 pb-16 pt-4 sm:pb-20 lg:grid-cols-[1fr_1.05fr] lg:items-center lg:gap-14 lg:pb-24 lg:pt-6">
        <div>
          <h2 id="presentacion" className="font-display text-[28px] font-extrabold leading-[1.12] tracking-tight text-white sm:text-4xl">
            Tecnología, servicio técnico y asesoría en un solo lugar
          </h2>
          <p className="mt-4 max-w-xl leading-relaxed text-white/80">
            Somos Rocket Fix, una tienda de tecnología de Bogotá que también repara. Vendemos celulares, computadores y todo
            para tu setup, arreglamos tus equipos, instalamos cámaras de seguridad y enviamos a todo Colombia.
          </p>
          <ul className="mt-6 grid gap-2.5 sm:grid-cols-2">
            {DATOS.map(d => (
              <li key={d} className="flex items-start gap-2.5 text-sm text-white/90">
                <IconoCheck className="mt-0.5 h-4 w-4 shrink-0 text-marca-menta" />{d}
              </li>
            ))}
          </ul>
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
            <a href={hrefDe("conoce-rocket-fix")} className="btn btn-primario">Conoce Rocket Fix</a>
            <a href={hrefDe("como-comprar")} className="text-sm font-semibold text-marca-menta-clara underline-offset-4 hover:underline">Cómo comprar en 3 pasos</a>
          </div>
        </div>
        <div>
          <p className="font-display text-lg font-bold">¿Qué necesitas hoy?</p>
          <ul className="mt-4 grid grid-cols-2 gap-3">
            {OPCIONES.map(({ icono: Icono, ...o }) => (
              <li key={o.titulo}>
                <a href={o.href} className="presionable group flex h-full flex-col rounded-xl border border-white/10 bg-white/[0.04] p-4 transition-colors hover:border-marca-menta/60 hover:bg-white/[0.08] sm:p-5">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-marca-menta/15 text-marca-menta"><Icono className="h-5 w-5" /></span>
                  <span className="mt-3 font-semibold leading-snug">{o.titulo}</span>
                  <span className="mt-1 hidden text-sm text-white/70 sm:block">{o.texto}</span>
                  <span className="mt-auto flex items-center gap-1 pt-3 text-[13px] font-semibold text-marca-menta-clara">
                    {o.accion}<IconoFlecha className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5" />
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
