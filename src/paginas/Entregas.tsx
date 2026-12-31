/* Así entregamos (23/12/2026): entregas reales de Rocket Fix con fotos y videos propios (public/fotos/entregas y
   public/videos/entrega-*.mp4, sin sonido). Los valores de envío y pago salen de config.json, igual que en la franja
   «Envíos a toda Colombia» de la portada. Los textos para buscadores son los de data/ayuda.json (página «asi-entregamos»).
   En las fotos no se ven datos de clientes: las fachadas de la calle van difuminadas y la pantalla del celular, recortada. */
import { useEffect, useRef, useState } from "react";
import { CONFIG } from "../data/catalogo";
import { IconoCamion, IconoCasa, IconoCheck, IconoMoto, IconoReloj, IconoTarjeta } from "../components/Iconos";
import type { PaginaAyuda } from "../lib/ayuda";
import { dinero, lista, recurso } from "../lib/formato";
import { hrefDe } from "../lib/rutas";

const titulo2 = "font-display text-[30px] font-extrabold leading-[1.05] tracking-tight sm:text-[40px]";

type Pieza = { foto: string; pequena?: string; video?: string; texto: string; alt: string; clase: string };
const GALERIA: Pieza[] = [
  { video: "videos/entrega-redragon.mp4", foto: "fotos/entregas/entrega-redragon.webp", texto: "Combo Redragon listo para salir", alt: "Video: combo de teclado y mouse Redragon Gaming Essentials, nuevo y sellado, listo para entregar", clase: "md:col-span-7" },
  { foto: "fotos/entregas/entrega-iphone.webp", pequena: "fotos/entregas/entrega-iphone-640.webp", texto: "iPhone listos para entregar", alt: "Cajas de iPhone sobre la mesa antes de una entrega", clase: "md:col-span-5" },
  { foto: "fotos/entregas/entrega-moto.webp", pequena: "fotos/entregas/entrega-moto-640.webp", texto: "En camino en Bogotá", alt: "Teclado Redragon Trundle en su caja sobre la moto de entrega", clase: "md:col-span-5" },
  { video: "videos/entrega-powerbank.mp4", foto: "fotos/entregas/entrega-powerbank.webp", texto: "Power banks y memoria Kingston", alt: "Video: power banks y una memoria USB Kingston de un pedido, listos para entregar", clase: "md:col-span-7" }
];

/** El video corre solo, sin sonido, mientras se ve en pantalla, y se detiene al salir. No se descarga hasta que se acerca
    (preload="none"); con «reducir movimiento» no arranca solo. El botón lo pausa o lo reanuda (igual que en «Así trabajamos») */
function VideoEntrega({ p, video }: { p: Pieza; video: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const pausadoAMano = useRef(false);
  const [andando, setAndando] = useState(false);

  useEffect(() => {
    const video = ref.current;
    if (!video || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const obs = new IntersectionObserver(([e]) => {
      if (e?.isIntersecting) { if (!pausadoAMano.current) video.play().catch(() => {}); }
      else video.pause();
    }, { threshold: 0.4 });
    obs.observe(video);
    return () => obs.disconnect();
  }, []);

  const alternar = () => {
    const video = ref.current;
    if (!video) return;
    pausadoAMano.current = !video.paused;
    if (video.paused) video.play().catch(() => {}); else video.pause();
  };

  return (
    <>
      <video ref={ref} src={recurso(video)} poster={recurso(p.foto)} muted loop playsInline preload="none" aria-label={p.alt}
        width={960} height={540} onPlay={() => setAndando(true)} onPause={() => setAndando(false)} className="h-full w-full object-cover" />
      <button type="button" onClick={alternar} aria-label={andando ? "Pausar el video" : "Reproducir el video"}
        className="presionable absolute right-3 top-3 flex h-11 w-11 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur-sm">
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden="true">
          {andando ? <path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" /> : <path d="M8 5.5v13l11-6.5z" />}
        </svg>
      </button>
    </>
  );
}

function Cifra({ valor, texto }: { valor: string; texto: string }) {
  return (
    <div className="rounded-lg bg-fondo px-4 py-3">
      <p className="font-display text-2xl font-extrabold tabular-nums">{valor}</p>
      <p className="text-sm text-tinta-2">{texto}</p>
    </div>
  );
}

function Punto({ children }: { children: React.ReactNode }) {
  return (
    <li className="flex gap-2.5 text-[15px] leading-relaxed">
      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-marca-suave text-marca-texto"><IconoCheck className="h-3 w-3" /></span>
      <span>{children}</span>
    </li>
  );
}

export function Entregas({ pagina }: { pagina: PaginaAyuda }) {
  const b = CONFIG.envios.bogota, n = CONFIG.envios.nacional;
  const hasta = dinero(CONFIG.contraEntregaHasta);
  const datos = [
    { Icono: IconoReloj, titulo: "El mismo día en Bogotá", texto: `Si pides antes de las ${CONFIG.corteMismoDia}, de lunes a sábado, en Bogotá y alrededores.` },
    { Icono: IconoTarjeta, titulo: "Pagas cuando lo recibes", texto: `En Bogotá, en efectivo o con tarjeta contra entrega, en pedidos de hasta ${hasta}.` },
    { Icono: IconoCamion, titulo: "A todo Colombia", texto: "Enviamos por Interrapidísimo al resto del país." }
  ];
  const pasos = [
    { Icono: IconoCheck, titulo: "Confirmado", texto: "Revisamos tu pedido y te confirmamos el total." },
    { Icono: IconoTarjeta, titulo: "Pagado", texto: "En línea, o al recibir si estás en Bogotá." },
    { Icono: IconoCamion, titulo: "Enviado", texto: "Tu pedido va en camino." },
    { Icono: IconoCasa, titulo: "Entregado", texto: "Lo recibes nuevo y sellado." }
  ];

  return (
    <>
      {/* Encabezado: verde oscuro con un cielo de puntos, y la foto real como comprobante de entrega */}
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
              Así llega <span className="text-marca-menta">tu pedido</span>
            </h1>
            <p className="mt-4 max-w-[30ch] text-lg leading-relaxed text-white/85">{pagina.lead}</p>
            <ul className="mt-7 grid max-w-[470px] gap-3">
              {datos.map(({ Icono, titulo, texto }) => (
                <li key={titulo} className="flex items-start gap-3.5 rounded-2xl border border-marca-menta/20 bg-white/[0.06] px-4 py-3.5">
                  <Icono className="mt-0.5 h-6 w-6 shrink-0 text-marca-menta" />
                  <div>
                    <p className="font-display text-[17px] font-bold">{titulo}</p>
                    <p className="text-[14.5px] text-white/80">{texto}</p>
                  </div>
                </li>
              ))}
            </ul>
            <div className="mt-7 flex flex-wrap gap-3">
              <a href={hrefDe("categorias")} className="btn btn-primario rounded-full px-6">Ir a la tienda</a>
              <a href={hrefDe("sigue-tu-pedido")} className="btn btn-claro rounded-full px-6">Sigue tu pedido</a>
            </div>
          </div>
          <div className="relative mx-auto w-full max-w-[420px]">
            <figure className="-rotate-2 rounded-[22px] bg-white px-3 pt-3 shadow-[0_30px_60px_-20px_rgba(0,0,0,.55)]">
              <img src={recurso("fotos/entregas/entrega-moto.webp")} srcSet={`${recurso("fotos/entregas/entrega-moto-640.webp")} 640w, ${recurso("fotos/entregas/entrega-moto.webp")} 1000w`}
                sizes="(min-width: 768px) 420px, 90vw" width={1000} height={1250} fetchPriority="high"
                alt="Teclado Redragon Trundle nuevo y sellado sobre la moto de entrega, en una calle de Bogotá"
                className="aspect-[4/5] h-auto w-full rounded-xl object-cover" />
              <figcaption className="flex items-center justify-between gap-2.5 px-1.5 pb-3.5 pt-3 text-sm text-oscuro">
                <b className="font-display text-[15px]">Teclado Redragon Trundle</b>
                <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-[#E7F3EC] px-2.5 py-1 text-[13px] font-bold text-marca-hover">
                  <span aria-hidden="true" className="h-2 w-2 rounded-full bg-marca" />Entregado en Bogotá
                </span>
              </figcaption>
            </figure>
            <p aria-hidden="true" className="absolute -right-2 top-8 rotate-[5deg] rounded-xl bg-acento px-3.5 py-2 font-display text-[15px] font-extrabold leading-tight text-acento-tinta shadow-[0_10px_24px_-8px_rgba(0,0,0,.45)] sm:-right-3.5">
              Pedido RF<span className="block font-sans text-[11px] font-semibold opacity-80">entrega real</span>
            </p>
          </div>
        </div>
      </section>

      {/* Dos formas de recibir el pedido */}
      <section aria-labelledby="t-formas" className="contenedor py-14 lg:py-20">
        <h2 id="t-formas" className={titulo2}>Dos formas de recibir tu pedido</h2>
        <p className="mt-3 max-w-[60ch] text-[17px] text-tinta-2">Elige la tuya al enviar el pedido desde el carrito. Te confirmamos el total y la entrega antes de cualquier pago.</p>
        <div className="mt-8 grid gap-5 md:grid-cols-2">
          <article className="flex flex-col rounded-3xl border border-marca/45 bg-superficie p-6 shadow-[0_0_0_4px_rgba(11,132,87,.07)] sm:p-7">
            <header className="flex items-start justify-between gap-3.5">
              <div>
                <h3 className="font-display text-[26px] font-extrabold leading-tight">Bogotá y alrededores</h3>
                <p className="mt-1 text-sm text-tinta-3">Domicilio en moto</p>
                <span className="mt-2.5 inline-block rounded-full bg-acento-suave px-3 py-1 text-[13px] font-bold text-acento-texto">Pagas al recibir</span>
              </div>
              <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-marca-suave text-marca-texto"><IconoMoto className="h-7 w-7" /></span>
            </header>
            <div className="my-6 grid grid-cols-2 gap-3">
              <Cifra valor={dinero(b.costo)} texto="el domicilio" />
              <Cifra valor="Gratis" texto={`desde ${dinero(b.gratisDesde)}`} />
            </div>
            <ul className="mt-auto grid gap-2.5">
              <Punto>{CONFIG.domicilio}</Punto>
              <Punto>Pagas contra entrega en pedidos de hasta {hasta}.</Punto>
              <Punto>Formas de pago: {lista(CONFIG.pagos.bogota)}.</Punto>
            </ul>
          </article>
          <article className="flex flex-col rounded-3xl border border-linea bg-superficie p-6 sm:p-7">
            <header className="flex items-start justify-between gap-3.5">
              <div>
                <h3 className="font-display text-[26px] font-extrabold leading-tight">Resto de Colombia</h3>
                <p className="mt-1 text-sm text-tinta-3">Envío por Interrapidísimo</p>
              </div>
              <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-marca-suave text-marca-texto"><IconoCamion className="h-7 w-7" /></span>
            </header>
            <div className="my-6 grid grid-cols-2 gap-3">
              <Cifra valor={dinero(n.costo)} texto="el envío" />
              <Cifra valor="Gratis" texto={`desde ${dinero(n.gratisDesde)}`} />
            </div>
            <ul className="mt-auto grid gap-2.5">
              <Punto>El pago es anticipado: {lista(CONFIG.pagos.nacional)}.</Punto>
              <Punto>Te confirmamos el tiempo de entrega de tu ciudad.</Punto>
              <Punto>Te avisamos por correo cuando sale tu pedido.</Punto>
            </ul>
          </article>
        </div>
      </section>

      {/* Seguimiento: los cuatro correos del pedido */}
      <section aria-labelledby="t-seguimiento" className="border-y border-linea bg-superficie">
        <div className="contenedor py-14 lg:py-20">
          <h2 id="t-seguimiento" className={titulo2}>Sabes en qué va tu pedido</h2>
          <p className="mt-3 max-w-[60ch] text-[17px] text-tinta-2">Cada vez que tu pedido avanza te llega un correo. Tu número de pedido empieza por RF.</p>
          <ol className="relative mt-9 grid grid-cols-2 gap-y-8 md:grid-cols-4">
            <span aria-hidden="true" className="absolute left-[12.5%] right-[12.5%] top-[27px] hidden h-[3px] rounded-full bg-gradient-to-r from-marca to-marca-menta md:block" />
            {pasos.map(({ Icono, titulo, texto }, i) => (
              <li key={titulo} className="relative px-3 text-center">
                <span className={`mx-auto flex h-14 w-14 items-center justify-center rounded-full border-[5px] border-superficie ring-1 ring-linea ${i === pasos.length - 1 ? "bg-acento text-acento-tinta" : "bg-marca-oscuro text-marca-menta"}`}>
                  <Icono className="h-6 w-6" />
                </span>
                <p className="mt-3.5 font-display text-xl font-extrabold">{titulo}</p>
                <p className="mt-1.5 text-[14.5px] text-tinta-2">{texto}</p>
              </li>
            ))}
          </ol>
          <div className="mt-9 flex flex-col items-start gap-4 rounded-2xl bg-fondo p-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <p className="text-[15.5px] text-tinta-2"><b className="text-tinta">¿Ya hiciste tu pedido?</b> Entra con tu número RF y tu celular para verlo.</p>
            <a href={hrefDe("sigue-tu-pedido")} className="btn btn-marca shrink-0 rounded-full px-6">Sigue tu pedido</a>
          </div>
        </div>
      </section>

      {/* Galería de entregas reales */}
      <section aria-labelledby="t-reales" className="contenedor py-14 lg:py-20">
        <h2 id="t-reales" className={titulo2}>Entregas reales</h2>
        <p className="mt-3 text-[17px] text-tinta-2">Fotos y videos de pedidos que ya salieron de {CONFIG.nombre}.</p>
        <div className="mt-8 grid gap-4 md:grid-cols-12">
          {GALERIA.map(p => (
            <figure key={p.texto} className={`relative overflow-hidden rounded-[22px] bg-fondo md:h-[450px] ${p.video ? "h-[240px]" : "h-[400px]"} ${p.clase}`}>
              {p.video
                ? <VideoEntrega p={p} video={p.video} />
                : <img src={recurso(p.foto)} srcSet={p.pequena ? `${recurso(p.pequena)} 640w, ${recurso(p.foto)} 1000w` : undefined}
                  sizes="(min-width: 768px) 500px, 100vw" alt={p.alt} loading="lazy" decoding="async" width={1000} height={1250}
                  className="h-full w-full object-cover" />}
              <figcaption className="pointer-events-none absolute bottom-3 left-3 right-3 flex items-end justify-between gap-2.5">
                <span className="rounded-xl bg-marca-noche/80 px-3 py-1.5 text-[13.5px] font-semibold text-white backdrop-blur-sm">{p.texto}</span>
                {p.video && <span className="rounded-full bg-acento px-2.5 py-1 text-xs font-bold text-acento-tinta">Video</span>}
              </figcaption>
            </figure>
          ))}
        </div>
        <p className="mt-4 text-[13.5px] text-tinta-3">Cuidamos los datos de nuestros clientes: no mostramos nombres, direcciones ni guías.</p>
      </section>

      {/* Cierre */}
      <section className="contenedor pb-14 lg:pb-20">
        <div className="grid items-center gap-6 rounded-[30px] bg-marca-oscuro p-8 text-white sm:p-11 md:grid-cols-[1fr_auto]">
          <div>
            <h2 className="font-display text-[28px] font-extrabold leading-tight text-white sm:text-4xl">Tu próximo pedido puede ser el siguiente</h2>
            <p className="mt-2.5 text-[16.5px] text-white/80">Arma tu carrito, envía el pedido y te confirmamos el total y la entrega.</p>
          </div>
          <a href={hrefDe("categorias")} className="btn btn-primario justify-self-start rounded-full px-6">Ir a la tienda</a>
        </div>
      </section>
    </>
  );
}
