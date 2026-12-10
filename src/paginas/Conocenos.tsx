/* Conoce Rocket Fix (10/12/2026): presentación de la empresa con diseño propio.
   Los textos son los de data/ayuda.json (secciones en este orden: quiénes somos, qué hacemos, por qué elegirnos, valores,
   hacia dónde vamos). Franja verde noche arriba, como la presentación de la portada. */
import { CONFIG } from "../data/catalogo";
import { IconoBolsa, IconoCheck, IconoWhatsApp } from "../components/Iconos";
import { Cohete } from "../components/Logo";
import type { PaginaAyuda } from "../lib/ayuda";
import { hrefDe } from "../lib/rutas";
import { waLink } from "../lib/whatsapp";
import { IconoCamaraSeguridad, IconoEdificio, IconoLlave } from "./inicio/QueNecesitas";
import { TextoConEnlaces } from "./Info";

const ICONOS_HACEMOS = [IconoBolsa, IconoLlave, IconoCamaraSeguridad, IconoEdificio];
const VALORES = ["Honestidad", "Rapidez", "Cercanía", "Cumplimiento", "Criterio técnico"];
const titulo2 = "font-display text-2xl font-extrabold sm:text-3xl";

export function Conocenos({ pagina }: { pagina: PaginaAyuda }) {
  const [quienes, hacemos, elegirnos, valores, vision] = pagina.secciones ?? [];
  const [origen, mision, nombre] = quienes?.parrafos ?? [];
  return (
    <>
      <section className="bg-marca-noche text-white">
        <div className="contenedor relative overflow-hidden py-10 lg:py-16">
          <nav aria-label="Estás en" className="text-sm text-white/60">
            <a href={hrefDe("inicio")} className="hover:text-white">Inicio</a> <span aria-hidden="true">›</span> {pagina.menu}
          </nav>
          <Cohete className="pointer-events-none absolute -right-6 top-6 hidden h-64 w-64 rotate-12 text-marca-menta/15 lg:block" />
          <h1 className="mt-6 max-w-3xl font-display text-4xl font-extrabold leading-[1.05] tracking-tight text-white sm:text-5xl">{pagina.titulo}</h1>
          <p className="mt-3 font-display text-xl font-bold text-marca-menta">Hacemos despegar tu tecnología</p>
          <p className="mt-4 max-w-2xl leading-relaxed text-white/80">{pagina.lead.replace(/^Hacemos despegar tu tecnología\.\s*/, "")}</p>
        </div>
      </section>

      <div className="contenedor py-12 lg:py-16">
        {quienes && (
          <section className="grid gap-8 lg:grid-cols-[1.2fr_1fr] lg:gap-14">
            <div>
              <h2 className={titulo2}>{quienes.titulo}</h2>
              {[origen, nombre].filter((t): t is string => Boolean(t)).map(t => <p key={t} className="mt-4 leading-relaxed text-tinta-2"><TextoConEnlaces texto={t} /></p>)}
            </div>
            {mision && (
              <div className="rounded-2xl border-l-4 border-marca bg-marca-suave p-6 sm:p-8">
                <p className="font-display text-lg font-bold">Nuestra misión</p>
                <p className="mt-3 leading-relaxed text-tinta-2">{mision.replace(/^Nuestra misión es /, "").replace(/^./, c => c.toUpperCase())}</p>
              </div>
            )}
          </section>
        )}

        {hacemos?.lista && (
          <section className="mt-14 lg:mt-20">
            <h2 className={titulo2}>{hacemos.titulo}</h2>
            <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {hacemos.lista.map((t, i) => {
                const Icono = ICONOS_HACEMOS[i] ?? IconoBolsa;
                return (
                  <li key={t} className="flex flex-col rounded-2xl border border-linea bg-superficie p-6">
                    <span className="flex h-11 w-11 items-center justify-center rounded-full bg-marca-suave text-marca"><Icono className="h-6 w-6" /></span>
                    <p className="mt-4 leading-relaxed text-tinta-2"><TextoConEnlaces texto={t} /></p>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        {elegirnos?.lista && (
          <section className="mt-14 lg:mt-20">
            <h2 className={titulo2}>{elegirnos.titulo}</h2>
            <ul className="mt-6 grid gap-x-10 gap-y-5 md:grid-cols-2">
              {elegirnos.lista.map(t => (
                <li key={t} className="flex gap-3 leading-relaxed text-tinta-2">
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-marca text-white"><IconoCheck className="h-3.5 w-3.5" /></span>
                  <span><TextoConEnlaces texto={t} /></span>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className="mt-14 grid gap-6 lg:mt-20 lg:grid-cols-2">
          {valores && (
            <div className="rounded-2xl border border-linea bg-superficie p-6 sm:p-8">
              <h2 className="font-display text-xl font-extrabold">{valores.titulo}</h2>
              <ul className="mt-4 flex flex-wrap gap-2">
                {VALORES.map(v => <li key={v} className="rounded-full bg-marca-suave px-3.5 py-1.5 text-sm font-semibold text-marca-texto">{v}</li>)}
              </ul>
              <p className="mt-4 leading-relaxed text-tinta-2">{(valores.parrafos?.[0] ?? "").replace(/^[^.]+\.\s*/, "")}</p>
            </div>
          )}
          {vision && (
            <div className="rounded-2xl bg-marca-noche p-6 text-white sm:p-8">
              <h2 className="font-display text-xl font-extrabold text-marca-menta">{vision.titulo}</h2>
              <p className="mt-4 text-lg leading-relaxed text-white/90">{vision.parrafos?.[0]}</p>
            </div>
          )}
        </section>

        <section className="mt-14 flex flex-col items-start gap-4 rounded-2xl border border-linea bg-fondo p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8 lg:mt-20">
          <div>
            <p className="font-display text-xl font-extrabold">¿Listo para despegar?</p>
            <p className="mt-1 text-tinta-2">Mira la tienda o escríbenos y te asesoramos.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <a href={hrefDe("categorias")} className="btn btn-marca">Ver la tienda</a>
            <a href={waLink(`Hola ${CONFIG.nombre}, `)} target="_blank" rel="noopener" className="btn btn-wa"><IconoWhatsApp className="h-5 w-5" />Escríbenos</a>
          </div>
        </section>
      </div>
    </>
  );
}
