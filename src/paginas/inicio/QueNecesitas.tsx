/* 09/12/2026: «¿Qué necesitas hoy?» — cuatro accesos para quien entra por primera vez y no sabe por dónde empezar:
   comprar, reparar, cámaras o compras de empresa. Cada uno lleva a una página que ya existe. */
import { hrefDe } from "../../lib/rutas";
import { IconoBolsa, IconoFlecha } from "../../components/Iconos";

const base = { fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true };
const Llave = () => (
  <svg viewBox="0 0 24 24" className="h-6 w-6" {...base}><path d="M14.5 6.5a4 4 0 0 0 5 5L12 19a2.1 2.1 0 0 1-3-3l7.5-7.5" /><path d="M14.5 6.5l3-3a4 4 0 0 1 3 3l-3 3" /></svg>
);
const Camara = () => (
  <svg viewBox="0 0 24 24" className="h-6 w-6" {...base}><path d="M3 7h13l4 3-4 3H3z" /><path d="M7 13v4M4 19h6" /><circle cx="9" cy="10" r="1" /></svg>
);
const Edificio = () => (
  <svg viewBox="0 0 24 24" className="h-6 w-6" {...base}><path d="M4 21V5l8-2v18M12 9h8v12M3 21h18" /><path d="M7.5 8h1M7.5 12h1M7.5 16h1M15.5 13h1M15.5 17h1" /></svg>
);

const OPCIONES = [
  { icono: <IconoBolsa className="h-6 w-6" />, titulo: "Comprar tecnología", texto: "Celulares, computadores, gaming, accesorios y más.", href: hrefDe("categorias"), accion: "Ver categorías" },
  { icono: <Llave />, titulo: "Reparar o mantener un equipo", texto: "Celulares y computadores, con valor aproximado antes de empezar.", href: hrefDe("servicios"), accion: "Solicitar servicio" },
  { icono: <Camara />, titulo: "Instalar cámaras de seguridad", texto: "Para tu casa o tu negocio, con visita técnica.", href: hrefDe("blog-camaras"), accion: "Ver cómo lo hacemos" },
  { icono: <Edificio />, titulo: "Tecnología para tu empresa", texto: "Varios equipos para tu oficina o colegio, con cotización.", href: hrefDe("empresas"), accion: "Pedir cotización" }
];

export function QueNecesitas() {
  return (
    <section aria-labelledby="que-necesitas" className="contenedor py-10">
      <h2 id="que-necesitas" className="font-display text-2xl font-extrabold sm:text-3xl">¿Qué necesitas hoy?</h2>
      <ul className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {OPCIONES.map(o => (
          <li key={o.titulo}>
            <a href={o.href} className="presionable group flex h-full flex-col rounded-xl border border-linea bg-superficie p-5 transition-colors hover:border-marca">
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-marca-suave text-marca">{o.icono}</span>
              <span className="mt-4 text-base font-bold leading-snug">{o.titulo}</span>
              <span className="mt-1 text-sm text-tinta-2">{o.texto}</span>
              <span className="mt-auto flex items-center gap-1 pt-4 text-sm font-semibold text-marca">
                {o.accion}<IconoFlecha className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5" />
              </span>
            </a>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-sm text-tinta-2">
        ¿Quieres saber quiénes somos? <a href={hrefDe("conoce-rocket-fix")} className="enlace">Conoce Rocket Fix</a>.
      </p>
    </section>
  );
}
