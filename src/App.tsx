import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState } from "react";
import { ARTICULOS, CONFIG, VISTAS } from "./data/catalogo";
import { TiendaProvider, useTienda } from "./estado/TiendaContext";
import { Aviso } from "./components/Aviso";
import { SinConexion } from "./components/SinConexion";
import { Cabecera } from "./components/Cabecera";
import { CarritoDiferido } from "./components/CarritoDiferido";
import { FranjaTemporada } from "./components/FranjaTemporada";
import { FranjaBeneficios } from "./components/FranjaBeneficios";
import { NavInferior } from "./components/NavInferior";
import { BandejaComparar } from "./components/BandejaComparar";
import { Limite } from "./components/Limite";
import { PiePagina } from "./components/PiePagina";
import { SubirFlotante } from "./components/SubirFlotante";
import { WhatsAppFlotante } from "./components/WhatsAppFlotante";
import { activa } from "./lib/animaciones";
import { clavePago, consultarPagoBold, leerRegresoBold, lineaComprobante, type ComprobanteBold } from "./lib/bold";
import { cargarProducto, conReintento, precargarEnReposo } from "./lib/carga";
import { VERSION_NUEVA } from "./lib/instalar";
import { claveRuta, tomarPosicion, useRuta } from "./lib/rutas";
import { cuerpoPedido, enviarPedidoWeb } from "./lib/pedidoWeb";
import { Inicio } from "./paginas/Inicio";
import { NoEncontrada } from "./paginas/NoEncontrada";
import { POLITICAS } from "./components/TextoLegal";
import { Tienda } from "./paginas/Tienda";
import type { Ruta } from "./types";

// La página de producto se carga aparte, cuando se abre el primer producto (y cada producto baja solo su descripción)
const Producto = lazy(cargarProducto);
// Las páginas que se abren menos (búsqueda, marca, blog, artículos y políticas) también van aparte: así el programa que
// baja todo el que entra a la tienda pesa menos. La portada y las secciones siguen dentro, porque son las más visitadas
const Buscar = lazy(conReintento(() => import("./paginas/Buscar").then(m => ({ default: m.Buscar }))));
const Marca = lazy(conReintento(() => import("./paginas/Marca").then(m => ({ default: m.Marca }))));
const Blog = lazy(conReintento(() => import("./paginas/Blog").then(m => ({ default: m.Blog }))));
const Articulo = lazy(conReintento(() => import("./paginas/Articulo").then(m => ({ default: m.Articulo }))));
const Favoritos = lazy(conReintento(() => import("./paginas/Favoritos").then(m => ({ default: m.Favoritos }))));
// Herramienta interna (/verificar-pedido/): no aparece en menús ni en el mapa del sitio
const VerificarPedido = lazy(conReintento(() => import("./paginas/VerificarPedido").then(m => ({ default: m.VerificarPedido }))));
const Politica = lazy(conReintento(() => import("./paginas/Politica").then(m => ({ default: m.Politica }))));
// Páginas de ayuda (12/11): su título lo pone la propia página, así los textos de ayuda no viajan con la tienda
const Info = lazy(conReintento(() => import("./paginas/Info").then(m => ({ default: m.Info }))));
// Panel para revisar las animaciones en prueba: solo existe al trabajar en local (no llega a la página publicada)
const PanelAnimaciones = import.meta.env.DEV ? lazy(() => import("./components/PanelAnimaciones")) : null;

/** Mientras se carga la página del producto: un esqueleto con su forma (foto, nombre, precio) y un brillo que lo recorre
    (animación 23). Ocupa toda la pantalla para que el pie de página no se alcance a ver y luego salte */
function CargandoProducto() {
  if (!activa(23)) return <div className="contenedor min-h-[100svh] py-16 text-tinta-3">Cargando producto…</div>;
  return (
    <div role="status" className="contenedor grid min-h-[100svh] content-start gap-8 pb-10 pt-[3.25rem] lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:gap-12">
      <span className="sr-only">Cargando producto…</span>
      <div aria-hidden="true" className="esqueleto aspect-square" />
      <div aria-hidden="true" className="grid content-start gap-3">
        <div className="esqueleto h-4 w-32" />
        <div className="esqueleto h-9 w-[85%]" />
        <div className="esqueleto h-9 w-[55%]" />
        <div className="mt-3 flex gap-1.5"><div className="esqueleto h-7 w-24" /><div className="esqueleto h-7 w-20" /><div className="esqueleto h-7 w-28" /></div>
        <div className="esqueleto mt-4 h-44 w-full" />
      </div>
    </div>
  );
}

/** Mientras llega una página secundaria: espacio en blanco del alto de la pantalla (así el pie no aparece y luego salta) */
function Cargando() {
  return <div role="status" className="contenedor min-h-[100svh] py-16"><span className="sr-only">Cargando…</span></div>;
}

function tituloDe(r: Ruta) {
  const base = `${CONFIG.nombre} · Tecnología a domicilio en Bogotá y Colombia`;
  if (r.tipo === "tienda") return `${VISTAS[r.vista]} · ${CONFIG.nombre}`;
  if (r.tipo === "blog") return `Blog y servicio técnico · ${CONFIG.nombre}`;
  if (r.tipo === "favoritos") return `Tus favoritos · ${CONFIG.nombre}`;
  if (r.tipo === "verificar") return `Verificar pedido · ${CONFIG.nombre}`;
  if (r.tipo === "articulo") return `${ARTICULOS.find(a => a.id === r.id)?.titulo ?? ""} · ${CONFIG.nombre}`;
  if (r.tipo === "buscar") return `Buscar ${r.q} · ${CONFIG.nombre}`;
  if (r.tipo === "marca") return `${r.marca} · ${CONFIG.nombre}`;
  if (r.tipo === "politica") return `${POLITICAS.find(p => p.id === r.id)?.titulo ?? ""} · ${CONFIG.nombre}`;
  if (r.tipo === "no-encontrada") return `Página no encontrada · ${CONFIG.nombre}`;
  return base;
}

/** Aviso cuando Bold devuelve al cliente a la tienda. El estado viene en la dirección (?bold-tx-status=…) y la página
    no puede comprobarlo: por eso no afirma que el pago se recibió; Rocket Fix lo verifica en Bold antes de despachar. */
/** Idea 83: aviso de versión nueva de la tienda (ver lib/instalar.ts), con «Actualizar» para recargar */
function AvisoVersion() {
  const { avisar } = useTienda();
  useEffect(() => {
    const f = () => avisar("Hay una versión nueva de la tienda", { texto: "Actualizar", hacer: () => location.reload() });
    window.addEventListener(VERSION_NUEVA, f);
    return () => window.removeEventListener(VERSION_NUEVA, f);
  }, [avisar]);
  return null;
}

/** 05/12/2026 (usuario: todo por la página, sin WhatsApp): el pedido que se pagó con Bold quedó guardado en el navegador
    al abrir el pago; cuando Bold devuelve al cliente (aprobado o en proceso) se envía solo al panel de Rocket Fix con la
    referencia y el comprobante de Bold. Se envía una sola vez (después se borra lo guardado). */
const yaEnviados = new Set<string>();
function pedidoGuardado(ref: string): ReturnType<typeof cuerpoPedido> | null {
  try {
    const d: unknown = JSON.parse(localStorage.getItem(clavePago(ref)) || "null");
    return d && typeof d === "object" && Array.isArray((d as { items?: unknown }).items) ? (d as ReturnType<typeof cuerpoPedido>) : null;
  } catch { return null; }
}
function RegresoBold() {
  const { vaciar } = useTienda();
  const [regreso] = useState(leerRegresoBold);
  const pagado = regreso?.estado === "approved" || regreso?.estado === "pending";
  const [envio, setEnvio] = useState<{ estado: "" | "enviando" | "ok" | "error"; numero?: string }>(() => ({ estado: regreso && pagado && pedidoGuardado(regreso.ref) ? "enviando" : "" }));
  useEffect(() => { if (regreso?.estado === "approved") vaciar(); }, [regreso, vaciar]);
  useEffect(() => {
    if (!regreso || !pagado || yaEnviados.has(regreso.ref)) return;
    const cuerpo = pedidoGuardado(regreso.ref);
    if (!cuerpo) return;
    yaEnviados.add(regreso.ref);
    void (async () => {
      const c: ComprobanteBold | null = await consultarPagoBold(regreso.boldId ?? regreso.ref);
      const pago = [cuerpo.pago, c ? lineaComprobante(c) : `Bold: ${regreso.estado === "approved" ? "aprobado" : "en proceso"}`].join(" · ");
      try {
        const numero = await enviarPedidoWeb({ ...cuerpo, pago });
        try { localStorage.removeItem(clavePago(regreso.ref)); } catch { /* sin almacenamiento */ }
        setEnvio({ estado: "ok", numero });
      } catch { setEnvio({ estado: "error" }); }
    })();
  }, [regreso, pagado]);
  if (!regreso) return null;
  const aprobado = regreso.estado === "approved";
  const titulo = aprobado ? "Bold reportó tu pago como aprobado." : regreso.estado === "pending" ? "Tu pago está en proceso." : "El pago no se completó.";
  const texto = !pagado ? "Puedes intentarlo de nuevo desde el carrito."
    : envio.estado === "enviando" ? "Estamos registrando tu pedido…"
    : envio.estado === "ok" ? `Recibimos tu pedido ${envio.numero}: verificamos el pago y te contactamos para coordinar la entrega.`
    : envio.estado === "error" ? "No pudimos registrar tu pedido automáticamente: contáctanos con tu referencia y lo registramos."
    : "Verificamos el pago y te contactamos para coordinar la entrega.";
  return (
    <div role="status" className={aprobado ? "bg-marca-suave" : "bg-acento-suave"}>
      <p className="contenedor py-3 text-sm"><strong>{titulo}</strong> {texto} Referencia {regreso.ref}.</p>
    </div>
  );
}

function Contenido({ ruta }: { ruta: Ruta }) {
  switch (ruta.tipo) {
    case "inicio": return <Inicio ancla={ruta.ancla} />;
    case "tienda": return <Tienda key={ruta.tienda} vista={ruta.vista} tienda={ruta.tienda} />;
    case "producto": return <Suspense fallback={<CargandoProducto />}><Producto id={ruta.id} /></Suspense>;
    case "buscar": return <Suspense fallback={<Cargando />}><Buscar key={ruta.q} q={ruta.q} /></Suspense>;
    case "marca": return <Suspense fallback={<Cargando />}><Marca key={ruta.marca} marca={ruta.marca} /></Suspense>;
    case "blog": return <Suspense fallback={<Cargando />}><Blog /></Suspense>;
    case "favoritos": return <Suspense fallback={<Cargando />}><Favoritos /></Suspense>;
    case "verificar": return <Suspense fallback={<Cargando />}><VerificarPedido /></Suspense>;
    case "articulo": return <Suspense fallback={<Cargando />}><Articulo key={ruta.id} id={ruta.id} /></Suspense>;
    case "politica": return <Suspense fallback={<Cargando />}><Politica key={ruta.id} id={ruta.id} /></Suspense>;
    case "info": return <Suspense fallback={<Cargando />}><Info key={ruta.id} id={ruta.id} /></Suspense>;
    case "no-encontrada": return <NoEncontrada />;
  }
}

function Marco() {
  const ruta = useRuta();
  const clave = claveRuta(ruta);
  // Página en la que estaba la persona. Se compara la clave (y no "¿es la primera vez?") porque React, al trabajar en
  // local, corre cada efecto dos veces al abrir: con una simple marca, la segunda vuelta creía que era un cambio de
  // página y enfocaba el título, que aparecía con el recuadro de foco al recargar
  const anterior = useRef(clave);
  // La primera página que abre la persona aparece de una vez (así no se retrasa lo primero que ve); desde la segunda,
  // cada página nueva entra con un fundido corto en vez de cambiar de golpe
  // (Se decide al dibujar, comparando con la página anterior; antes era una referencia leída al dibujar)
  const [paginaAntes, setPaginaAntes] = useState(clave);
  const [navego, setNavego] = useState(false);
  if (paginaAntes !== clave) { setPaginaAntes(clave); setNavego(true); }
  useEffect(() => { precargarEnReposo(); }, []);

  // Al cambiar de página: vuelve a la posición anterior si la persona regresó, o sube al inicio; y lleva el foco al título
  useLayoutEffect(() => {
    document.title = tituloDe(ruta);
    if (anterior.current === clave) return;
    anterior.current = clave;
    const y = tomarPosicion();
    if (ruta.tipo === "inicio" && ruta.ancla) return;
    window.scrollTo({ top: y ?? 0, behavior: "instant" as ScrollBehavior });
    if (y === null) requestAnimationFrame(() => document.querySelector<HTMLElement>("#pagina h1")?.focus({ preventScroll: true }));
  }, [clave]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <>
      <a href="#pagina" onClick={e => { e.preventDefault(); document.querySelector<HTMLElement>("#pagina h1")?.focus(); }}
        className="sr-only z-[70] rounded bg-marca px-4 py-2 font-semibold text-white focus:not-sr-only focus:fixed focus:left-3 focus:top-3">Saltar al contenido</a>
      <SinConexion />
      <FranjaTemporada />
      {/* 20/11/2026: fuera de temporada, los beneficios de envío y pago (como las tiendas grandes de Colombia) */}
      <FranjaBeneficios />
      <Cabecera ruta={ruta} />
      <div id="pagina">
        <RegresoBold />
        <AvisoVersion />
        {CONFIG.ejemplo && <p className="bg-acento-suave py-2 text-center text-sm">Vista de ejemplo: los precios y productos son ilustrativos.</p>}
        {/* La clave es la de la página: al ir a otra, se vuelve a montar y corre la animación (en la portada, ir a
            #categorias o #servicios no cuenta como otra página: solo baja) */}
        <main key={clave} className={navego ? "motion-safe:animate-entrar" : undefined}>
          {/* Si esta página falla al dibujarse, se muestra un aviso en su lugar (y se reinicia al ir a otra página) */}
          <Limite><Contenido ruta={ruta} /></Limite>
        </main>
        <PiePagina />
        {/* 20/11/2026: barra de accesos abajo en celular y tableta (no en la página de producto) */}
        <NavInferior ruta={ruta} />
      </div>
      <SubirFlotante />
      <WhatsAppFlotante />
      {/* 25/12/2026: el panel del carrito se baja aparte (ver CarritoDiferido.tsx) */}
      <CarritoDiferido />
      {/* 26/11/2026: bandeja «Comparar» (aparece al marcar «Comparar» en las tarjetas) */}
      <BandejaComparar />
      <Aviso />
      {PanelAnimaciones && <Suspense fallback={null}><PanelAnimaciones /></Suspense>}
    </>
  );
}

export function App() {
  return <TiendaProvider><Marco /></TiendaProvider>;
}
