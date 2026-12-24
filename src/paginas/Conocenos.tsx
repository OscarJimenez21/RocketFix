/* Conoce Rocket Fix (10/12/2026; rediseño 24/12/2026 con el lenguaje de «Así entregamos»: verde oscuro con cielo de puntos,
   títulos grandes, tarjetas redondeadas y fotos reales).
   Los textos base son los de data/ayuda.json (secciones en este orden: quiénes somos, qué hacemos, por qué elegirnos,
   valores, hacia dónde vamos). Lo que se agregó aquí es información real de la empresa:
   - Valores: las descripciones aprobadas del manual de marca (04/11/2026).
   - Historia: fechas reales (tienda nueva 27/10, redes 14/11, dominio 15/11, S.A.S. 02/12, lanzamiento 05/12, entregas 23/12).
   - Cifras: se cuentan del catálogo (productos, marcas y categorías), así nunca quedan desactualizadas.
   - Empresa: razón social y NIT salen de politicas.json; matrícula mercantil de la Cámara de Comercio de Bogotá. */
import { useEffect, useRef, useState } from "react";
import { CATEGORIAS, CONFIG, marcasDe, PRODUCTOS } from "../data/catalogo";
import { activa, reducirMovimiento } from "../lib/animaciones";
import { useVisto } from "../lib/enPantalla";
import { IconoBolsa, IconoCamion, IconoCheck, IconoEscudo, IconoReloj, IconoWhatsApp } from "../components/Iconos";
import { Cohete } from "../components/Logo";
import { TextoLegal } from "../components/TextoLegal";
import type { PaginaAyuda } from "../lib/ayuda";
import { recurso } from "../lib/formato";
import { hrefDe } from "../lib/rutas";
import { waLink } from "../lib/whatsapp";
import { IconoCamaraSeguridad, IconoEdificio, IconoLlave } from "./inicio/QueNecesitas";
import { TextoConEnlaces } from "./Info";

const titulo2 = "font-display text-[30px] font-extrabold leading-[1.05] tracking-tight sm:text-[40px]";
const ICONOS_HACEMOS = [IconoBolsa, IconoLlave, IconoCamaraSeguridad, IconoEdificio];
const NOMBRES_HACEMOS = ["Tienda de tecnología", "Servicio técnico", "Cámaras de seguridad", "Empresas"];

/** Los cinco valores, con la descripción aprobada en el manual de marca */
const VALORES: [string, string][] = [
  ["Honestidad", "Decimos el precio, el estado y la disponibilidad de cada equipo tal como son."],
  ["Rapidez", "Respondemos pronto y entregamos rápido, porque el tiempo de cada cliente vale."],
  ["Cercanía", "Hablamos claro, de tú a tú, y acompañamos antes, durante y después de la compra."],
  ["Cumplimiento", "Cumplimos lo que acordamos con cada cliente: la fecha, el precio y las condiciones."],
  ["Criterio técnico", "Recomendamos el equipo que cada persona necesita, no el más caro."]
];

/** Cómo hemos despegado: hitos reales, del más antiguo al más nuevo */
const HISTORIA: { fecha: string; titulo: string; texto: string; ruta?: [string, string] }[] = [
  { fecha: "Octubre 2026", titulo: "Estrenamos la tienda en línea", texto: "Una tienda rápida, con el precio a la vista y la ficha técnica de cada producto.", ruta: ["categorias", "Ver la tienda"] },
  { fecha: "Noviembre 2026", titulo: "Llegamos a redes y a nuestro dominio", texto: "Abrimos Instagram y Facebook como @rocketfixco y la tienda pasó a rocketfix.com.co." },
  { fecha: "Diciembre 2026", titulo: "Nace ROCKET FIX S.A.S.", texto: "La empresa quedó registrada en la Cámara de Comercio de Bogotá y el 5 de diciembre hicimos el lanzamiento oficial." },
  { fecha: "Diciembre 2026", titulo: "Pedidos en la puerta de nuestros clientes", texto: "Mostramos entregas reales: productos nuevos y sellados, en moto por Bogotá y por envío al resto del país.", ruta: ["asi-entregamos", "Así entregamos"] }
];

/** Fotos reales de entregas (las mismas de «Así entregamos») */
const ENTREGAS = [
  { foto: "fotos/entregas/entrega-iphone.webp", pequena: "fotos/entregas/entrega-iphone-640.webp", texto: "iPhone listos para entregar", alt: "Cajas de iPhone nuevas y selladas sobre la mesa antes de una entrega" },
  { foto: "fotos/entregas/entrega-moto.webp", pequena: "fotos/entregas/entrega-moto-640.webp", texto: "En camino en Bogotá", alt: "Teclado Redragon Trundle en su caja sobre la moto de entrega" },
  { foto: "fotos/entregas/entrega-redragon.webp", texto: "Combo Redragon listo para salir", alt: "Combo de teclado y mouse Redragon, nuevo y sellado, listo para entregar" }
];

const enMiles = (n: number) => n.toLocaleString("es-CO");

/** Las cifras cuentan desde 0 la primera vez que se ven (la misma animación 30 del mosaico de categorías de la portada).
    Con «reducir movimiento» o la animación apagada, se muestran de una vez */
function Cuenta({ valor }: { valor: number }) {
  const caja = useRef<HTMLSpanElement>(null);
  const visto = useVisto(caja);
  const [cuenta] = useState(() => activa(30) && !reducirMovimiento());
  const [n, setN] = useState(cuenta ? 0 : valor);
  useEffect(() => {
    if (!cuenta || !visto) return;
    let cuadro = 0;
    const inicio = performance.now();
    const paso = (t: number) => {
      const p = Math.min(1, (t - inicio) / 1100);
      setN(Math.round(valor * (1 - (1 - p) ** 3)));
      if (p < 1) cuadro = requestAnimationFrame(paso);
    };
    cuadro = requestAnimationFrame(paso);
    // Seguro: si el navegador frena los cuadros (pestaña en segundo plano, ahorro de batería), al terminar el tiempo
    // queda siempre el número real, nunca uno a medio contar
    const fin = window.setTimeout(() => { cancelAnimationFrame(cuadro); setN(valor); }, 1300);
    return () => { cancelAnimationFrame(cuadro); window.clearTimeout(fin); };
  }, [cuenta, visto, valor]);
  return <span ref={caja}>{enMiles(n)}</span>;
}

export function Conocenos({ pagina }: { pagina: PaginaAyuda }) {
  const [quienes, hacemos, elegirnos, valores, vision] = pagina.secciones ?? [];
  const [origen, mision] = quienes?.parrafos ?? [];
  const cifras: { valor: React.ReactNode; texto: string }[] = [
    { valor: <Cuenta valor={PRODUCTOS.length} />, texto: "productos nuevos en la tienda" },
    { valor: <Cuenta valor={marcasDe(PRODUCTOS).length} />, texto: "marcas" },
    { valor: <Cuenta valor={Object.values(CATEGORIAS).flat().length} />, texto: "categorías" },
    { valor: <><Cuenta valor={100} /> %</>, texto: "nuevos y en caja sellada" }
  ];

  return (
    <>
      {/* Encabezado: verde oscuro con cielo de puntos y una foto real de la tienda */}
      <section className="relative overflow-hidden bg-marca-oscuro text-white">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-50"
          style={{ backgroundImage: "radial-gradient(circle, rgba(91,224,169,.55) 1.4px, transparent 1.6px)", backgroundSize: "26px 26px",
            WebkitMaskImage: "radial-gradient(700px at 85% 20%, #000, transparent 70%)", maskImage: "radial-gradient(700px at 85% 20%, #000, transparent 70%)" }} />
        <div className="contenedor relative grid items-center gap-11 py-10 md:grid-cols-[minmax(0,1.05fr)_minmax(0,.95fr)] md:gap-14 lg:py-16">
          <div>
            <nav aria-label="Estás en" className="text-sm text-marca-menta-clara">
              <a href={hrefDe("inicio")} className="hover:text-white">Inicio</a> <span aria-hidden="true">›</span> {pagina.menu}
            </nav>
            <h1 className="mt-5 font-display text-[44px] font-extrabold leading-none tracking-tight text-white sm:text-6xl lg:text-7xl">
              Hacemos despegar <span className="text-marca-menta">tu tecnología</span>
            </h1>
            <p className="mt-4 max-w-[38ch] text-lg leading-relaxed text-white/85">{pagina.lead.replace(/^Hacemos despegar tu tecnología\.\s*/, "")}</p>
            <ul className="mt-7 flex flex-wrap gap-2">
              {["Bogotá, Colombia", "Tienda y servicio técnico", "Productos nuevos y sellados", "ROCKET FIX S.A.S."].map(t => (
                <li key={t} className="rounded-full border border-marca-menta/25 bg-white/[0.06] px-3.5 py-1.5 text-sm font-semibold text-white/90">{t}</li>
              ))}
            </ul>
            <div className="mt-7 flex flex-wrap gap-3">
              <a href={hrefDe("categorias")} className="btn btn-primario rounded-full px-6">Ir a la tienda</a>
              <a href={waLink(`Hola ${CONFIG.nombre}, `)} target="_blank" rel="noopener" className="btn btn-claro rounded-full px-6"><IconoWhatsApp className="h-5 w-5" />Escríbenos</a>
            </div>
          </div>
          <div className="relative mx-auto w-full max-w-[420px]">
            <figure className="rotate-2 rounded-[22px] bg-white px-3 pt-3 shadow-[0_30px_60px_-20px_rgba(0,0,0,.55)]">
              <img src={recurso("fotos/entregas/entrega-iphone.webp")} srcSet={`${recurso("fotos/entregas/entrega-iphone-640.webp")} 640w, ${recurso("fotos/entregas/entrega-iphone.webp")} 1000w`}
                sizes="(min-width: 768px) 420px, 90vw" width={1000} height={1250} fetchPriority="high"
                alt="Cajas de iPhone nuevas y selladas de Rocket Fix, listas para entregar"
                className="aspect-[4/5] h-auto w-full rounded-xl object-cover" />
              <figcaption className="flex items-center justify-between gap-2.5 px-1.5 pb-3.5 pt-3 text-sm text-oscuro">
                <b className="font-display text-[15px]">Así salen nuestros pedidos</b>
                <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-[#E7F3EC] px-2.5 py-1 text-[13px] font-bold text-marca-hover">
                  <span aria-hidden="true" className="h-2 w-2 rounded-full bg-marca" />Nuevos y sellados
                </span>
              </figcaption>
            </figure>
            <Cohete className="pointer-events-none absolute -left-8 -top-6 hidden h-24 w-24 -rotate-12 text-marca-menta/40 md:block" />
          </div>
        </div>
      </section>

      {/* Cifras que salen del catálogo */}
      <section aria-label="Rocket Fix en cifras" className="border-b border-linea bg-superficie">
        <ul className="contenedor grid grid-cols-2 gap-px py-2 md:grid-cols-4">
          {cifras.map(c => (
            <li key={c.texto} className="min-w-0 px-3 py-6 text-center md:py-8">
              <p className="font-display text-4xl font-extrabold tabular-nums text-marca-texto sm:text-5xl">{c.valor}</p>
              <p className="mt-1.5 text-[14.5px] text-tinta-2">{c.texto}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* Quiénes somos, misión y el nombre */}
      {quienes && (
        <section aria-labelledby="t-quienes" className="contenedor py-14 lg:py-20">
          <div className="grid gap-10 lg:grid-cols-[1.1fr_1fr] lg:gap-14">
            <div>
              <h2 id="t-quienes" className={titulo2}>{quienes.titulo}</h2>
              {origen && <p className="mt-4 text-[17px] leading-relaxed text-tinta-2"><TextoConEnlaces texto={origen} /></p>}
              {mision && (
                <div className="mt-7 rounded-3xl border-l-4 border-marca bg-marca-suave p-6 sm:p-7">
                  <p className="font-display text-lg font-extrabold text-marca-texto">Nuestra misión</p>
                  <p className="mt-2.5 text-[16.5px] leading-relaxed text-tinta-2">{mision.replace(/^Nuestra misión es /, "").replace(/^./, c => c.toUpperCase())}</p>
                </div>
              )}
            </div>
            <div>
              <p className="font-display text-xl font-extrabold">El nombre lo dice</p>
              <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                <article className="rounded-3xl bg-marca-noche p-6 text-white">
                  <p className="font-display text-4xl font-extrabold text-marca-menta">Rocket</p>
                  <p className="mt-2 text-[15.5px] leading-relaxed text-white/85">Por la rapidez: respondemos pronto y en Bogotá despachamos el mismo día si pides antes de las {CONFIG.corteMismoDia}, de lunes a sábado.</p>
                </article>
                <article className="rounded-3xl border border-linea bg-superficie p-6">
                  <p className="font-display text-4xl font-extrabold text-acento-texto">Fix</p>
                  <p className="mt-2 text-[15.5px] leading-relaxed text-tinta-2">Porque también reparamos: celulares y computadores, con servicio técnico propio.</p>
                </article>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Qué hacemos: cuatro tarjetas con su enlace */}
      {hacemos?.lista && (
        <section aria-labelledby="t-hacemos" className="border-y border-linea bg-superficie">
          <div className="contenedor py-14 lg:py-20">
            <h2 id="t-hacemos" className={titulo2}>{hacemos.titulo}</h2>
            <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {hacemos.lista.map((t, i) => {
                const Icono = ICONOS_HACEMOS[i] ?? IconoBolsa;
                return (
                  <li key={t} className="flex flex-col rounded-3xl border border-linea bg-fondo p-6">
                    <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-marca-oscuro text-marca-menta"><Icono className="h-6 w-6" /></span>
                    <p className="mt-4 font-display text-lg font-extrabold">{NOMBRES_HACEMOS[i]}</p>
                    <p className="mt-1.5 text-[15px] leading-relaxed text-tinta-2"><TextoConEnlaces texto={t} /></p>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>
      )}

      {/* Por qué elegirnos */}
      {elegirnos?.lista && (
        <section aria-labelledby="t-elegirnos" className="contenedor py-14 lg:py-20">
          <h2 id="t-elegirnos" className={titulo2}>{elegirnos.titulo}</h2>
          <ul className="mt-8 grid gap-4 md:grid-cols-2">
            {elegirnos.lista.map(t => (
              <li key={t} className="flex gap-3.5 rounded-2xl border border-linea bg-superficie p-5 text-[15.5px] leading-relaxed text-tinta-2">
                <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-marca text-white"><IconoCheck className="h-4 w-4" /></span>
                <span><TextoConEnlaces texto={t} /></span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Valores: los cinco del manual de marca */}
      {valores && (
        <section aria-labelledby="t-valores" className="bg-marca-noche text-white">
          <div className="contenedor py-14 lg:py-20">
            <h2 id="t-valores" className={`${titulo2} text-white`}>{valores.titulo}</h2>
            <p className="mt-3 max-w-[60ch] text-[17px] text-white/75">Van unidos como las pistas de un circuito: si falla uno, la experiencia se cae. Ante una duda, elegimos lo que sea más honesto contigo.</p>
            <ol className="mt-9 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              {VALORES.map(([v, d]) => (
                <li key={v} className="rounded-3xl border border-marca-menta/20 bg-white/[0.05] p-5">
                  <Cohete className="h-6 w-6 text-marca-menta" />
                  <p className="mt-3 font-display text-xl font-extrabold text-white">{v}</p>
                  <p className="mt-2 text-[14.5px] leading-relaxed text-white/75">{d}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>
      )}

      {/* Historia: cómo hemos despegado */}
      <section aria-labelledby="t-historia" className="contenedor py-14 lg:py-20">
        <h2 id="t-historia" className={titulo2}>Cómo hemos despegado</h2>
        <ol className="relative mt-9 grid gap-8 border-l-[3px] border-marca/30 pl-7 md:grid-cols-4 md:gap-5 md:border-l-0 md:pl-0">
          <span aria-hidden="true" className="absolute left-[12.5%] right-[12.5%] top-[11px] hidden h-[3px] rounded-full bg-gradient-to-r from-marca to-marca-menta md:block" />
          {HISTORIA.map((h, i) => (
            <li key={h.titulo} className="relative md:px-2 md:pt-9 md:text-center">
              <span aria-hidden="true" className={`absolute -left-[38px] top-1 h-5 w-5 rounded-full border-4 border-fondo md:left-1/2 md:top-0 md:-translate-x-1/2 ${i === HISTORIA.length - 1 ? "bg-acento" : "bg-marca"}`} />
              <p className="text-[15px] font-bold text-marca-texto">{h.fecha}</p>
              <p className="mt-1.5 font-display text-xl font-extrabold">{h.titulo}</p>
              <p className="mt-1.5 text-[15px] leading-relaxed text-tinta-2">{h.texto}</p>
              {h.ruta && <a href={hrefDe(h.ruta[0])} className="enlace mt-2 inline-block text-[15px] font-semibold">{h.ruta[1]}</a>}
            </li>
          ))}
        </ol>
      </section>

      {/* Entregas reales */}
      <section aria-labelledby="t-entregas" className="border-y border-linea bg-superficie">
        <div className="contenedor py-14 lg:py-20">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 id="t-entregas" className={titulo2}>Pedidos reales, clientes reales</h2>
              <p className="mt-3 text-[17px] text-tinta-2">Fotos de pedidos que ya salieron de {CONFIG.nombre}.</p>
            </div>
            <a href={hrefDe("asi-entregamos")} className="btn btn-marca rounded-full px-6">Mira cómo entregamos</a>
          </div>
          <div className="mt-8 grid gap-4 sm:grid-cols-3">
            {ENTREGAS.map(e => (
              <figure key={e.texto} className="relative h-[320px] overflow-hidden rounded-[22px] bg-fondo lg:h-[380px]">
                <img src={recurso(e.foto)} srcSet={e.pequena ? `${recurso(e.pequena)} 640w, ${recurso(e.foto)} 1000w` : undefined}
                  sizes="(min-width: 640px) 33vw, 100vw" alt={e.alt} loading="lazy" decoding="async" width={1000} height={1250} className="h-full w-full object-cover" />
                <figcaption className="pointer-events-none absolute bottom-3 left-3 rounded-xl bg-marca-noche/80 px-3 py-1.5 text-[13.5px] font-semibold text-white backdrop-blur-sm">{e.texto}</figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* Empresa legal y visión */}
      <section className="contenedor grid gap-5 py-14 lg:grid-cols-2 lg:py-20">
        <div className="rounded-3xl border border-linea bg-superficie p-6 sm:p-8">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-marca-suave text-marca-texto"><IconoEscudo className="h-6 w-6" /></span>
          <h2 className="mt-4 font-display text-2xl font-extrabold">Una empresa legalmente constituida</h2>
          <dl className="mt-5 grid gap-3 text-[15.5px]">
            <div className="flex flex-wrap justify-between gap-x-4 border-b border-linea pb-3"><dt className="text-tinta-3">Razón social</dt><dd className="font-semibold"><TextoLegal t="{titular}" /></dd></div>
            <div className="flex flex-wrap justify-between gap-x-4 border-b border-linea pb-3"><dt className="text-tinta-3">NIT</dt><dd className="font-semibold"><TextoLegal t="{documento}" /></dd></div>
            <div className="flex flex-wrap justify-between gap-x-4 border-b border-linea pb-3"><dt className="text-tinta-3">Matrícula mercantil</dt><dd className="font-semibold">04184167 · Cámara de Comercio de Bogotá</dd></div>
            <div className="flex flex-wrap justify-between gap-x-4"><dt className="text-tinta-3">Correo</dt><dd className="font-semibold [overflow-wrap:anywhere]"><TextoLegal t="{correo}" /></dd></div>
          </dl>
          <p className="mt-5 text-[15px] text-tinta-2">Lee nuestra <a href={hrefDe("garantia")} className="enlace">garantía</a>, los <a href={hrefDe("cambios-y-devoluciones")} className="enlace">cambios y devoluciones</a> y cómo cuidamos tus <a href={hrefDe("datos-personales")} className="enlace">datos personales</a>.</p>
        </div>
        {vision && (
          <div className="relative flex flex-col overflow-hidden rounded-3xl bg-marca-oscuro p-6 text-white sm:p-8">
            <Cohete className="pointer-events-none absolute -bottom-6 -right-6 h-44 w-44 rotate-12 text-marca-menta/15" />
            <h2 className="font-display text-2xl font-extrabold text-marca-menta">{vision.titulo}</h2>
            <p className="mt-4 text-xl leading-relaxed text-white/90">{vision.parrafos?.[0]}</p>
            <ul className="mt-auto grid gap-2.5 pt-7 text-[15px] text-white/80">
              <li className="flex items-center gap-2.5"><IconoReloj className="h-5 w-5 text-marca-menta" />Rapidez en cada respuesta y cada entrega</li>
              <li className="flex items-center gap-2.5"><IconoCamion className="h-5 w-5 text-marca-menta" />Desde Bogotá para toda Colombia</li>
            </ul>
          </div>
        )}
      </section>

      {/* Cierre */}
      <section className="contenedor pb-14 lg:pb-20">
        <div className="grid items-center gap-6 rounded-[30px] bg-marca-noche p-8 text-white sm:p-11 md:grid-cols-[1fr_auto]">
          <div>
            <h2 className="font-display text-[28px] font-extrabold leading-tight text-white sm:text-4xl">¿Listo para despegar?</h2>
            <p className="mt-2.5 text-[16.5px] text-white/80">Mira la tienda o escríbenos: te asesoramos sin compromiso.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <a href={hrefDe("categorias")} className="btn btn-primario rounded-full px-6">Ir a la tienda</a>
            <a href={waLink(`Hola ${CONFIG.nombre}, `)} target="_blank" rel="noopener" className="btn btn-wa rounded-full px-6"><IconoWhatsApp className="h-5 w-5" />Escríbenos</a>
          </div>
        </div>
      </section>
    </>
  );
}
