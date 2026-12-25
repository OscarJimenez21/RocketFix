import { useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from "react";
import { CONFIG, TIENDA_VISTA, VISTAS, conPrecioPrimero, deTienda, desde, etiquetaDe, nombreCat, nombreItem, porId, textoConsulta } from "../data/catalogo";
import { useTienda } from "../estado/TiendaContext";
import { Migas } from "../components/EncabezadoVista";
import { IconoCaracteristica, LoPrincipal, tipoDe } from "../components/Destacados";
import { FilaProductos } from "../components/FilaProductos";
import { FotoProducto } from "../components/FotoProducto";
import { Galeria } from "../components/Galeria";
import { IconoCamion, IconoCheck, IconoCompartir, IconoEscudo, IconoMoto, IconoTarjeta, IconoWhatsApp } from "../components/Iconos";
import { Comparador, EnvioGratis, FichaTecnica, Recientes } from "../components/ProductoExtras";
import { EsencialProducto, FichaInteractiva, NavProducto } from "../components/FichaPro";
import { ExperienciaProducto } from "../components/Experiencia";
import { Pesos } from "../components/Pesos";
import { EtiquetaAgregar, NotaProducto, TarjetaProducto, useAgregado } from "../components/TarjetaProducto";
import { activa } from "../lib/animaciones";
import { complementosDe } from "../lib/complementos";
import { armarDescripcion, useDescripcion, type DescripcionArmada } from "../lib/descripcion";
import { useVisto } from "../lib/enPantalla";
import { dinero, lista, recurso, tituloCorto } from "../lib/formato";
import { PLAZOS, explicarEstado, garantiaDe } from "../lib/estados";
import { duracion, entregaMismoDia } from "../lib/horario";
import { textoTeclado, tiene5G } from "../lib/filtros";
import { useDireccion, useMarco } from "../lib/movimiento";
import { tinteDe } from "../lib/tinte";
import { volarAlCarrito } from "../lib/vuelo";
import { anotarVisto, useVistos } from "../lib/vistos";
import { waLink } from "../lib/whatsapp";
import { AsesorProducto } from "../components/AsesorProducto";
import { LogosPago } from "../components/LogosPago";
import type { Producto as TipoProducto } from "../types";
import { NoEncontrada } from "./NoEncontrada";
import { hrefDe, useDespuesDePintar } from "../lib/rutas";
import { BotonFavorito } from "../components/Favorito";

/** 25/12/2026: cuándo llega en Bogotá, en vivo («Llega hoy si lo pides en las próximas 2 h 15 min»), según la regla
    publicada de entrega el mismo día (ver entregaMismoDia en lib/horario.ts). Se actualiza cada 30 segundos */
function CuandoLlega() {
  const [e, setE] = useState(() => entregaMismoDia());
  useEffect(() => {
    const t = window.setInterval(() => setE(entregaMismoDia()), 30_000);
    return () => window.clearInterval(t);
  }, []);
  if (!e) return null;
  return (
    <p className="mt-5 flex items-start gap-2.5 rounded-xl border border-marca/25 bg-marca-suave px-3.5 py-2.5 text-sm text-tinta">
      <span aria-hidden="true" className="relative mt-[5px] flex h-2.5 w-2.5 shrink-0">
        {e.hoy && <span className="absolute inline-flex h-full w-full rounded-full bg-marca opacity-60 motion-safe:animate-ping" />}
        <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-marca" />
      </span>
      {e.hoy
        ? <span><strong>Llega hoy</strong> en Bogotá y alrededores si lo pides en las próximas <strong className="tabular-nums">{duracion(e.faltan)}</strong></span>
        : <span><strong>Entrega el mismo día</strong> en Bogotá y alrededores si lo pides antes de las {CONFIG.corteMismoDia} {e.dia}</span>}
    </p>
  );
}

/** Tiendas cuyos productos vienen en varios colores: el color no es una versión, se pregunta por WhatsApp */
const CON_COLOR = new Set(["cel", "tab", "rel"]);

/** Versiones del producto: al elegir otra, el marco verde se desliza hasta ella en vez de saltar */
function Versiones({ producto: p, elegida, elegir }: { producto: TipoProducto; elegida: number; elegir: (j: number) => void }) {
  const caja = useRef<HTMLDivElement>(null);
  const marco = useMarco(caja, elegida);
  // 20/11/2026: con 3 o más versiones, en celular van de a dos por fila con el precio debajo del nombre (antes una por
  // fila: 5 versiones ocupaban media pantalla y empujaban el botón de comprar)
  const compacto = p.opciones.length >= 3;
  return (
    <div ref={caja} className={`relative grid gap-2 ${compacto ? "grid-cols-2" : "sm:grid-cols-2"}`}>
      {marco && <span aria-hidden="true" className="pointer-events-none absolute left-0 top-0 rounded border border-marca bg-marca-suave ring-1 ring-marca" style={marco} />}
      {p.opciones.map((op, j) => (
        <button key={j} data-opcion type="button" aria-pressed={j === elegida} onClick={() => elegir(j)}
          className={`presionable relative flex min-h-[44px] gap-3 rounded border px-3.5 py-2.5 text-left text-sm ${compacto ? "flex-col items-start justify-center gap-0.5 max-sm:px-3 sm:flex-row sm:items-center sm:justify-between sm:gap-3" : "items-center justify-between"} ${j === elegida ? (marco ? "border-transparent" : "border-marca bg-marca-suave ring-1 ring-marca") : "border-linea-fuerte hover:border-tinta-2"}`}>
          <span className={compacto ? "font-semibold sm:font-normal" : undefined}>{op.nombre}</span>
          {!p.consultar && (
            <span className={compacto ? "text-left sm:text-right" : "text-right"}>
              <b className="block whitespace-nowrap font-display tabular-nums">{dinero(op.precio)}</b>
              {/* Idea 12: en las otras versiones, cuánto más (o menos) cuestan que la elegida */}
              {j !== elegida && op.precio !== (p.opciones[elegida]?.precio ?? op.precio) && (
                <small className={`block whitespace-nowrap text-[12px] tabular-nums ${op.precio > (p.opciones[elegida]?.precio ?? 0) ? "text-tinta-3" : "font-semibold text-marca-texto"}`}>
                  {op.precio > (p.opciones[elegida]?.precio ?? 0) ? "+" : "−"}{dinero(Math.abs(op.precio - (p.opciones[elegida]?.precio ?? 0)))}
                </small>
              )}
            </span>
          )}
        </button>
      ))}
    </div>
  );
}

/** Celular y tableta: mientras el botón «Agregar al carrito» de la ficha no se ve (porque ya pasó por arriba o porque
    todavía está más abajo), hay una barra fija abajo con el precio y el botón. Baja cuando el botón se ve o cuando aparece
    el pie de página. Mientras se ve, el aviso «Agregaste…» sale encima de ella (--barra-abajo).
    19/11/2026: antes solo salía después de pasar el botón; en celular el botón quedaba a pantalla y media de la llegada */
function BarraAgregar({ boton, producto, nombre, precio, tope, alAgregar, etiqueta }: {
  boton: RefObject<HTMLButtonElement | null>; producto: TipoProducto; nombre: string; precio: number; tope: boolean; alAgregar: (e: React.MouseEvent<HTMLButtonElement>) => void; etiqueta: ReactNode;
}) {
  const barra = useRef<HTMLDivElement>(null);
  const arriba = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  // La barra de abajo (celular y tableta) también sale cuando el botón aún no llega a la pantalla; la de arriba
  // (computador) solo cuando ya pasó
  const [abajo, setAbajo] = useState(false);
  // Se revisa al mover la página (una vez por cuadro). Con IntersectionObserver no bastaba: si la página baja de golpe
  // (un salto o un deslizamiento muy rápido), el botón pasa de abajo a arriba sin «verse» y no avisaba.
  // El botón tapado por la cabecera fija ya cuenta como fuera de la pantalla
  useEffect(() => {
    const b = boton.current, pie = document.getElementById("contacto"), cabecera = document.querySelector("header");
    if (!b) return;
    let cuadro = 0;
    const revisar = () => {
      cuadro = 0;
      const r = b.getBoundingClientRect();
      const arriba = r.bottom < (cabecera?.getBoundingClientRect().bottom ?? 0);
      const debajo = r.top > window.innerHeight;
      const conPie = pie ? pie.getBoundingClientRect().top < window.innerHeight : false;
      setVisible(arriba && !conPie);
      setAbajo((arriba || debajo) && !conPie);
    };
    const alMover = () => { if (!cuadro) cuadro = requestAnimationFrame(revisar); };
    window.addEventListener("scroll", alMover, { passive: true });
    window.addEventListener("resize", alMover);
    // Al abrir el producto la página todavía se está armando (fotos, versiones): se vuelve a mirar cada vez que cambia de alto
    const alto = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(alMover);
    alto?.observe(document.body);
    revisar();
    return () => { window.removeEventListener("scroll", alMover); window.removeEventListener("resize", alMover); alto?.disconnect(); cancelAnimationFrame(cuadro); };
  }, [boton]);
  useEffect(() => {
    if (arriba.current) arriba.current.inert = !visible;
  }, [visible]);
  useEffect(() => {
    if (barra.current) barra.current.inert = !abajo;
    // En computador la barra de abajo no existe (lg:hidden): offsetHeight es 0 y no corre nada
    document.documentElement.style.setProperty("--barra-abajo", abajo && barra.current ? `${barra.current.offsetHeight}px` : "0px");
  }, [abajo]);
  useEffect(() => () => { document.documentElement.style.removeProperty("--barra-abajo"); }, []);
  return (
    <>
    {/* Idea 13: en computador, la misma barra va arriba, debajo de la cabecera, con la foto del producto */}
    <div ref={arriba} className={`fixed inset-x-0 top-[110px] z-30 hidden border-b border-linea bg-superficie/95 shadow-flota backdrop-blur transition-[transform,opacity] duration-300 ease-salida lg:block ${visible ? "translate-y-0 opacity-100" : "-translate-y-full opacity-0"}`}>
      <div className="contenedor flex h-16 items-center gap-4">
        <span className="escenario h-12 w-12 shrink-0 rounded border border-linea p-1"><FotoProducto producto={producto} alt="" tamanos="48px" /></span>
        <p className="min-w-0 flex-1 truncate font-semibold">{nombre}</p>
        <p key={precio} className="shrink-0 font-display text-xl font-extrabold tabular-nums motion-safe:animate-entrar"><Pesos valor={precio} /></p>
        <button type="button" onClick={alAgregar} disabled={tope} className="btn btn-primario shrink-0">{etiqueta}</button>
      </div>
    </div>
    <div ref={barra} className={`fixed inset-x-0 bottom-0 z-30 border-t border-linea bg-superficie px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))] pt-3 shadow-flota transition-transform duration-300 ease-salida lg:hidden ${abajo ? "translate-y-0" : "translate-y-[calc(100%+24px)]"}`}>
      <div className="mx-auto flex max-w-pagina items-center gap-3">
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13px] text-tinta-2">{nombre}</p>
          <p key={precio} className="font-display text-lg font-extrabold leading-tight tabular-nums motion-safe:animate-entrar"><Pesos valor={precio} /></p>
        </div>
        <button type="button" onClick={alAgregar} disabled={tope} className="btn btn-primario shrink-0">{etiqueta}</button>
      </div>
    </div>
    </>
  );
}

/** Animación 20: el precio rueda hacia arriba si la versión elegida es más cara y hacia abajo si es más barata */
/** Qué incluye la caja: la lista de la ficha del fabricante si la hay; si no, el texto general según el tipo de producto */
function Caja({ d, arriba = false }: { d: DescripcionArmada; arriba?: boolean }) {
  return (
    <>
      <h3 className={`etiqueta ${arriba ? "" : "mt-6"}`}>Qué incluye la caja</h3>
      {d.caja
        ? <ul className="mt-2 grid gap-1.5 text-tinta-2">{d.caja.map(c => <li key={c} className="flex gap-2"><span aria-hidden="true" className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-marca" />{c}</li>)}</ul>
        : <p className="mt-2 text-tinta-2">{d.incluye}</p>}
      <p className="mt-3 text-[13px] text-tinta-3">El contenido puede variar según el fabricante. Si necesitas algo puntual, pregúntanos antes de comprar.</p>
    </>
  );
}

/** 22/12/2026: debajo del precio, lo que el cliente pregunta antes de comprar (garantía, estado y pago), en una fila corta.
    Solo textos que la página ya tiene: los plazos de la política de garantía y la explicación de cada estado */
function Confianza({ estado }: { estado: string }) {
  const plazo = estado === "CPO" ? PLAZOS.cpo : estado === "Usado" || estado === "Open box" ? PLAZOS.usados : PLAZOS.nuevos;
  const items = [
    { icono: <IconoEscudo className="h-4 w-4" />, texto: `Garantía de ${plazo}`, href: hrefDe("garantia") },
    ...(estado === "Nuevo" ? [{ icono: <IconoCheck className="h-4 w-4" />, texto: "Nuevo, en su caja original", href: undefined }] : []),
    { icono: <IconoTarjeta className="h-4 w-4" />, texto: "Pago seguro con Bold", href: undefined }
  ];
  return (
    <ul aria-label="Lo que incluye tu compra" className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-[13px] font-semibold text-tinta-2">
      {items.map(x => (
        <li key={x.texto} className="inline-flex items-center gap-1.5">
          <span aria-hidden="true" className="shrink-0 text-marca">{x.icono}</span>
          {x.href ? <a href={x.href} className="underline decoration-linea-fuerte underline-offset-2 hover:decoration-current">{x.texto}</a> : x.texto}
        </li>
      ))}
    </ul>
  );
}
function Precio({ valor }: { valor: number }) {
  const dir = useDireccion(valor);
  const clase = !activa(20) || !dir ? "motion-safe:animate-entrar" : dir > 0 ? "precio-sube" : "precio-baja";
  return <p key={valor} className={`font-display text-[34px] font-extrabold leading-none tabular-nums ${clase}`}><Pesos valor={valor} /></p>;
}

export default function Producto({ id }: { id: string }) {
  const p = porId[id];
  const { version, elegirVersion, cantidadDe, agregar, avisar, abrirCarrito } = useTienda();
  const [copiado, setCopiado] = useState(false);
  const { vez, recien, marcar } = useAgregado();
  const boton = useRef<HTMLButtonElement>(null);
  // Animación 22: los íconos de entrega se mueven la primera vez que se ven
  const entregaLista = useRef<HTMLUListElement>(null);
  const entregaVista = useVisto(entregaLista);
  // La descripción del proveedor llega aparte (un archivo por producto); null mientras llega
  const descripcion = useDescripcion(id);

  useEffect(() => {
    if (p) document.title = tituloCorto(`${p.nombre} · ${CONFIG.nombre}`, CONFIG.nombre);
    if (p) anotarVisto(p.id);
  }, [p]);
  const vistos = useVistos(id);
  // Idea 14: accesorios y complementos para este producto
  const complementos = useMemo(() => (p ? complementosDe(p) : []), [p]);

  // Primero los de la misma categoría y marca, luego el resto de la sección; los que tienen precio antes que los de
  // «Preguntar disponibilidad». Se calcula una vez por producto (antes se filtraba y ordenaba la sección entera en cada
  // dibujo, por ejemplo cada vez que se agregaba algo al carrito)
  const relacionados = useMemo(() => {
    if (!p) return [];
    // 25/12/2026: primero los del mismo tipo y de precio parecido (antes, a un celular de $5 millones le sugería uno de
    // $400 mil). La distancia de precio es proporcional (el doble o la mitad pesan igual); la misma marca suma un poco
    const base = desde(p);
    const distancia = (r: TipoProducto) => {
      const v = desde(r);
      const precio = base > 0 && v > 0 ? Math.abs(Math.log(v / base)) : 3;
      return (r.categoria === p.categoria ? 0 : 10) + precio * 2 - (r.marca && r.marca === p.marca ? 0.4 : 0);
    };
    return deTienda(p.tienda).filter(r => r.id !== p.id).sort((a, b) => conPrecioPrimero(a, b) || distancia(a) - distancia(b)).slice(0, 4);
  }, [p]);
  // Las filas de productos de abajo se dibujan un instante después de la parte de arriba (ver lib/rutas.ts)
  const abajo = useDespuesDePintar();

  if (!p) return <NoEncontrada texto="Este producto ya no está en la tienda." />;

  const i = Math.min(version(p.id), p.opciones.length - 1);
  const o = p.opciones[i] ?? p.opciones[0];
  const q = cantidadDe(p.id, i);
  const tope = p.stock != null && q >= p.stock;
  const vista = TIENDA_VISTA[p.tienda];
  const d = armarDescripcion(p, descripcion ?? {});
  const cat = p.tienda !== "cel" && p.categoria ? nombreCat[p.categoria] : null;
  const estadoTexto = explicarEstado(p.estado);
  const con5G = tiene5G(p) && !p.specs.some(s => /\b5g\b/i.test(s));
  // Datos para «Lo esencial» cuando no hay cifras: los del fabricante (sin la sección «General», que repite marca y versiones)
  const esenciales = d.secciones.length ? d.secciones.slice(1).flatMap(([, f]) => f) : (descripcion?.ficha ?? []);
  const totalFicha = d.secciones.reduce((n, [, f]) => n + f.length, 0);
  const esencial = <EsencialProducto cifras={d.cifras} filas={p.specs.length ? [] : esenciales} total={totalFicha} />;

  const alAgregar = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (!agregar(p.id, i)) return;
    marcar();
    // La foto despega hacia el carrito (desde la foto grande o, si ya no se ve entera, desde el botón)
    volarAlCarrito([document.querySelector("[data-foto-principal]"), e.currentTarget], p.imagen && recurso(p.imagen));
    avisar(`Agregaste ${nombreItem(p, o.nombre)} al carrito`);
  };
  // Idea 37: «Comprar ahora» = lo agrega (si aún no está) y abre el carrito para cerrar el pedido
  const comprarAhora = () => {
    if (q === 0 && !agregar(p.id, i)) return;
    abrirCarrito();
  };
  const compartir = async () => {
    // Se comparte la página propia del producto: al pegarla en WhatsApp sale con su foto, nombre y precio
    const url = `${location.origin}${import.meta.env.BASE_URL}p/${p.id}/`;
    if (navigator.share) { navigator.share({ title: p.nombre, text: `${p.nombre} en ${CONFIG.nombre}`, url }).catch(() => {}); return; }
    try { await navigator.clipboard.writeText(url); setCopiado(true); setTimeout(() => setCopiado(false), 2500); } catch { avisar(url); }
  };
  const entrega = [
    { icono: <IconoMoto className="h-[18px] w-[18px]" />, clase: "icono-moto", texto: p.consultar
      ? `Entrega el mismo día en Bogotá y alrededores si pides antes de las ${CONFIG.corteMismoDia}, gratis desde ${dinero(CONFIG.envios.bogota.gratisDesde)}`
      // Con el aviso en vivo de arriba (CuandoLlega), aquí va solo el costo del domicilio
      : `Domicilio en Bogotá y alrededores: ${dinero(CONFIG.envios.bogota.costo)}, gratis desde ${dinero(CONFIG.envios.bogota.gratisDesde)}` },
    { icono: <IconoCamion className="h-[18px] w-[18px]" />, clase: "icono-camion", texto: `Envíos a todo Colombia, gratis desde ${dinero(CONFIG.envios.nacional.gratisDesde)}` },
    { icono: <IconoTarjeta className="h-[18px] w-[18px]" />, clase: "icono-tarjeta", texto: "Paga con tarjeta, PSE, Bre-B, Daviplata, transferencia o efectivo" }
  ];

  return (
    <>
      <div className="contenedor pt-5">
        <Migas migas={[{ texto: "Inicio", href: hrefDe("inicio") }, { texto: VISTAS[vista] ?? "", href: hrefDe(vista) }, ...(cat ? [{ texto: cat }] : [])]} />
      </div>
      {/* 19/11/2026: desde tableta (768 px) foto e información van lado a lado; antes la foto llenaba la primera pantalla */}
      <div className="contenedor grid gap-6 pb-10 pt-4 sm:gap-8 sm:pt-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:gap-12">
        <Galeria producto={p} tinte={p.opciones.length > 1 && activa(49) ? tinteDe(o.nombre) : null} />

        {/* cascada-info: al abrir el producto, cada bloque de esta columna entra 50 ms después del anterior (animación 18) */}
        <div className="cascada-info min-w-0">
          <p className="etiqueta text-tinta-3">{etiquetaDe(p)}</p>
          <div className="mt-1.5 flex items-start gap-3">
            <h1 tabIndex={-1} className="min-w-0 flex-1 text-balance font-display text-[28px] font-extrabold leading-[1.08] tracking-tight md:text-[38px]">{p.nombre}</h1>
            {/* Mejoras 7 y 8: guardar en favoritos */}
            <BotonFavorito id={p.id} nombre={p.nombre} className="mt-0.5 shrink-0" />
          </div>
          {p.specs.length > 0 && (
            // specs-cascada: las características cortas aparecen una por una (animación 19)
            // Cada característica lleva su ícono cuando se reconoce (pantalla, procesador, memoria…; ver Destacados.tsx)
            <ul className="specs-cascada mt-3 flex flex-wrap gap-1.5">
              {p.specs.map((s, k) => {
                const tipo = tipoDe(s);
                return (
                  <li key={s} style={{ "--i": k } as React.CSSProperties} className="inline-flex items-center gap-1.5 rounded-sm bg-fondo px-2 py-1 text-[13px] text-tinta-2">
                    {tipo && <IconoCaracteristica tipo={tipo} className="h-3.5 w-3.5 shrink-0 text-marca" />}{s}
                  </li>
                );
              })}
            </ul>
          )}
          {/* Idea 29: «5G» a la vista cuando el producto lo dice en el nombre o una versión, pero no en las características */}
          {con5G && <p className="mt-2 inline-flex items-center rounded-sm bg-marca-suave px-2 py-1 text-[13px] font-semibold text-marca">Compatible con 5G</p>}
          {/* 20/12/2026: en teclados y combos, si el teclado es mecánico o de membrana (el detalle va en la ficha) */}
          {p.teclado && <p className="mt-2 inline-flex items-center rounded-sm bg-marca-suave px-2 py-1 text-[13px] font-semibold text-marca">{textoTeclado(p.teclado)}</p>}
          {p.nota && <NotaProducto nota={p.nota} className="mt-3" />}
          {/* Idea 22: qué quiere decir CPO, Open box o Usado, sin salir del producto */}
          {estadoTexto && (
            <p className="mt-3 rounded bg-acento-suave px-3.5 py-2.5 text-[13.5px] leading-relaxed text-acento-texto">
              <b>{p.estado}:</b> {estadoTexto} <a href={`${hrefDe("glosario")}`} className="underline underline-offset-2">Ver el glosario</a>
            </p>
          )}

          {/* 20/11/2026: lo esencial en la primera pantalla (cifras o, si no hay, los primeros datos de la ficha) */}
          {/* En celular va junto al nombre; desde tableta, debajo de la compra, para que el botón no baje de la primera pantalla */}
          {descripcion !== null && <div className="md:hidden">{esencial}</div>}

          {p.opciones.length > 1 && (
            <fieldset className="mt-6">
              <legend className="etiqueta mb-2">{p.etiqueta || "Versión"}</legend>
              <Versiones producto={p} elegida={i} elegir={j => elegirVersion(p.id, j)} />
            </fieldset>
          )}
          {/* 20/11/2026 (usuario): las versiones ya no se separan por color; el color se acuerda al confirmar (05/12: pedidos solo por la página) */}
          {CON_COLOR.has(p.tienda) && !p.consultar && <p className={`${p.opciones.length > 1 ? "mt-2" : "mt-4"} text-[13px] text-tinta-3`}>El color lo eliges con nosotros cuando te contactamos para confirmar tu pedido.</p>}

          {p.consultar ? (
            <div className="tarjeta mt-6 p-5">
              <p className="font-display text-[28px] font-extrabold leading-tight">Preguntar disponibilidad</p>
              <p className="mt-2 text-[13px] text-tinta-3">Por ahora no tenemos precio publicado para este producto. Escríbenos por WhatsApp y te confirmamos si está disponible y su precio.</p>
              <a href={waLink(textoConsulta(p, o.nombre))} target="_blank" rel="noopener" className="btn btn-wa mt-4 w-full sm:w-auto">
                <IconoWhatsApp className="h-[18px] w-[18px]" />Preguntar disponibilidad por WhatsApp
              </a>
            </div>
          ) : (
            <div className="tarjeta mt-6 p-5">
              {/* Al cambiar de versión, el precio nuevo entra rodando (la clave lo vuelve a montar) */}
              <Precio valor={o.precio} />
              <Confianza estado={p.estado} />
              <p className="mt-2 text-[13px] text-tinta-3">Precio en pesos colombianos. Pagas en línea con Bold, o envías tu pedido y te contactamos para el pago.</p>
              <EnvioGratis precio={o.precio} />
              {/* En tableta la columna es angosta: un botón por renglón (en dos columnas «Agregar al carrito» se partía) */}
              <div className="mt-4 grid gap-2.5 sm:grid-cols-2 md:grid-cols-1 lg:grid-cols-2">
                {/* barrido-agregar: un destello lo cruza una vez al abrir el producto (animación 21) */}
                <button ref={boton} type="button" onClick={alAgregar} disabled={tope} className="btn btn-primario barrido barrido-agregar w-full"><EtiquetaAgregar vez={vez} recien={recien} cantidad={q} tope={tope} sufijo=" al carrito" /></button>
                <button type="button" onClick={comprarAhora} className="btn btn-marca w-full">Comprar ahora</button>
                <a href={waLink(`Hola ${CONFIG.nombre}, tengo una pregunta sobre ${nombreItem(p, o.nombre)} (${dinero(o.precio)}): ${typeof location === "undefined" ? "" : `\n${location.origin}${import.meta.env.BASE_URL}p/${p.id}/`}`)} target="_blank" rel="noopener"
                  className="btn btn-borde w-full sm:col-span-2 md:col-span-1 lg:col-span-2"><IconoWhatsApp className="h-[18px] w-[18px] text-wa" />Preguntar por WhatsApp</a>
              </div>
              {/* 24/12/2026: las tarjetas que se reciben en línea, a la vista junto a los botones */}
              <LogosPago className="mt-3.5" />
              {q > 0 && <p className="mt-3 text-sm font-semibold text-marca"><span key={q} className="inline-block motion-safe:animate-entrar">{q} en el carrito</span> ·<button type="button" onClick={abrirCarrito} className="underline underline-offset-2">Ver carrito</button></p>}
            </div>
          )}

          {descripcion !== null && <div className="hidden md:block">{esencial}</div>}
          {/* ventajas y entrega-iconos: la moto avanza, el camión rueda y la tarjeta gira, como en la portada (animación 22) */}
          {!p.consultar && <CuandoLlega />}
          <ul ref={entregaLista} data-visto={entregaVista || undefined} className="ventajas entrega-iconos mt-5 grid gap-2.5 text-sm text-tinta-2">
            {entrega.map((e, n) => (
              <li key={e.texto} className="flex items-start gap-2.5">
                <span style={{ "--orden": n } as React.CSSProperties} className={`icono-ventaja mt-px inline-block shrink-0 text-marca ${e.clase}`}>{e.icono}</span>{e.texto}
              </li>
            ))}
          </ul>
          {/* 26/11/2026: «Habla con un asesor», como en la tienda de Apple */}
          <AsesorProducto producto={p} version={o.nombre} />
          {/* 24/12/2026: una entrega real (foto propia de «Así entregamos») para mostrar cómo llega el pedido */}
          {p.estado === "Nuevo" && (
            <a href={hrefDe("asi-entregamos")} className="group mt-3 flex items-center gap-3.5 rounded-2xl border border-linea bg-superficie p-2.5 pr-4 transition-colors hover:border-marca/50">
              <img src={recurso("fotos/entregas/entrega-moto-640.webp")} alt="" loading="lazy" decoding="async" width={64} height={64}
                className="h-16 w-16 shrink-0 rounded-xl object-cover" />
              <span className="min-w-0">
                <span className="block font-display text-[15.5px] font-extrabold leading-tight text-tinta">Así llega tu pedido</span>
                <span className="mt-0.5 block text-[13px] leading-snug text-tinta-2">Nuevo y sellado, en moto por Bogotá o por envío a toda Colombia. <span className="font-semibold text-marca group-hover:underline">Ver entregas reales</span></span>
              </span>
            </a>
          )}
          {/* Idea 23: las dudas de siempre, respondidas con los datos de config.json y las políticas (nada nuevo) */}
          <div className="mt-5 grid gap-1.5 text-sm">
            <details className="desplegable rounded border border-linea bg-superficie">
              <summary className="cursor-pointer px-3.5 py-2.5 font-semibold">¿Cuánto vale el envío?</summary>
              <p className="border-t border-linea px-3.5 py-2.5 leading-relaxed text-tinta-2">
                Bogotá y alrededores: {dinero(CONFIG.envios.bogota.costo)}, gratis desde {dinero(CONFIG.envios.bogota.gratisDesde)}. Resto de Colombia: {dinero(CONFIG.envios.nacional.costo)}, gratis desde {dinero(CONFIG.envios.nacional.gratisDesde)}.
              </p>
            </details>
            <details className="desplegable rounded border border-linea bg-superficie">
              <summary className="cursor-pointer px-3.5 py-2.5 font-semibold">¿Cómo puedo pagar?</summary>
              <p className="border-t border-linea px-3.5 py-2.5 leading-relaxed text-tinta-2">
                En Bogotá: {lista(CONFIG.pagos.bogota)} (contra entrega en pedidos de hasta {dinero(CONFIG.contraEntregaHasta)}). Resto de Colombia: {lista(CONFIG.pagos.nacional)}.
              </p>
            </details>
            <details className="desplegable rounded border border-linea bg-superficie">
              <summary className="cursor-pointer px-3.5 py-2.5 font-semibold">¿Qué garantía tiene y puedo devolverlo?</summary>
              <p className="border-t border-linea px-3.5 py-2.5 leading-relaxed text-tinta-2">
                {garantiaDe(p.estado)} Mira la <a href={hrefDe("garantia")} className="enlace">política de garantía</a> y la de <a href={hrefDe("cambios-y-devoluciones")} className="enlace">cambios y devoluciones</a>. Si tienes una duda puntual sobre este equipo, pregúntanos por WhatsApp.
              </p>
            </details>
            {/* Idea 30: en celulares, cómo revisar que el IMEI no esté reportado */}
            {p.tienda === "cel" && (
              <details className="desplegable rounded border border-linea bg-superficie">
                <summary className="cursor-pointer px-3.5 py-2.5 font-semibold">¿Cómo reviso el IMEI?</summary>
                <p className="border-t border-linea px-3.5 py-2.5 leading-relaxed text-tinta-2">
                  Marca *#06# en el celular para ver su IMEI y consúltalo en <a href="https://www.imeicolombia.com.co" target="_blank" rel="noopener" className="enlace">imeicolombia.com.co</a>, la consulta oficial de equipos reportados en Colombia.
                </p>
              </details>
            )}
          </div>
          <button type="button" onClick={compartir} aria-live="polite" className="mt-3 inline-flex min-h-[44px] items-center gap-2 text-sm font-semibold text-tinta-2 hover:text-tinta">
            {/* Al copiar el enlace, la flecha se cambia por un ✓ que se dibuja */}
            {copiado
              ? <><IconoCheck className="dibujar h-4 w-4 text-marca" /><span className="inline-block motion-safe:animate-entrar">Enlace copiado</span></>
              : <><IconoCompartir />Compartir este producto</>}
          </button>
        </div>
      </div>
      {!p.consultar && (
        <BarraAgregar boton={boton} producto={p} nombre={nombreItem(p, o.nombre)} precio={o.precio} tope={tope} alAgregar={alAgregar}
          etiqueta={<EtiquetaAgregar vez={vez} recien={recien} cantidad={q} tope={tope} />} />
      )}

      {/* 19/11/2026: página ampliada (cuando el producto tiene cifras, destacados o ficha por secciones) */}
      {descripcion !== null && (d.secciones.length > 0 || d.cifras.length > 0) && (
        <NavProducto nombre={p.nombre} precio={p.consultar ? null : o.precio} vigilar={boton} deshabilitado={tope}
          alAgregar={p.consultar ? undefined : alAgregar} etiquetaAgregar={<EtiquetaAgregar vez={vez} recien={recien} cantidad={q} tope={tope} sufijo=" al carrito" />}
          partes={[
            ...(d.destacados.length ? [{ id: "destacados", texto: "Destacados" }] : []),
            ...(d.secciones.length ? [{ id: "ficha", texto: "Ficha técnica" }] : []),
            { id: "descripcion", texto: "Descripción" },
            ...(!p.consultar ? [{ id: "comparar", texto: "Comparar" }] : [])
          ]} />
      )}
      {/* 20/11/2026: las cifras ya salen arriba, junto al nombre («Lo esencial»); la franja oscura que las repetía se quitó.
          La ficha técnica va justo después de la compra (antes iba al final de la descripción, unas 7 pantallas abajo en
          celular; en Éxito los datos salen en la segunda pantalla) */}
      {/* La ficha y los destacados se arman un instante después de pintar la parte de arriba (como las filas de abajo):
          en celulares lentos la página de producto quedaba trabada al abrir (TBT 450–500 ms, medido el 20/11/2026) */}
      {/* 26/11/2026: después de la compra, la parte de «página de marca» (Experiencia.tsx): destacados, de cerca, cifras y
          de un vistazo; luego la ficha técnica completa */}
      {abajo && descripcion !== null && <ExperienciaProducto producto={p} d={d} />}
      {abajo && descripcion !== null && d.secciones.length > 0 && (
        <section id="ficha" aria-labelledby="h-ficha" className="border-t border-linea">
          <div className="contenedor py-12 sm:py-14">
          <h2 id="h-ficha" className="text-xl font-extrabold">Ficha técnica</h2>
          <p className="mt-1 text-sm text-tinta-2">{totalFicha} datos por secciones. Toca una sección o busca lo que necesitas saber.</p>
          <FichaInteractiva secciones={d.secciones} />
          </div>
        </section>
      )}

      <section id="descripcion" aria-labelledby="h-desc" aria-busy={descripcion === null} className="border-t border-linea bg-fondo">
        {descripcion === null ? (
          // Mientras llega la descripción: la forma de la sección, para que no aparezca de golpe (suele tardar milésimas)
          <div className="contenedor grid min-h-[320px] gap-8 py-10 lg:grid-cols-2 lg:gap-12">
            <div><h2 id="h-desc" className="text-xl font-extrabold">Descripción</h2><div aria-hidden="true" className="esqueleto mt-3 h-24 w-full" /></div>
            <div aria-hidden="true" className="esqueleto h-48 w-full" />
          </div>
        ) : (
        <div className="contenedor py-10">
          {!d.cifras.length && <LoPrincipal filas={d.secciones.length ? d.filas : descripcion.ficha ?? []} />}
        {/* 19/11/2026: con ficha por secciones, la descripción ampliada y la caja van arriba y la ficha completa debajo,
            a todo el ancho; sin ella, como antes (descripción a la izquierda y características a la derecha) */}
        <div className={`grid gap-8 lg:gap-12 ${d.secciones.length ? "lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]" : "lg:grid-cols-2"}`}>
          <div className="min-w-0">
            <h2 id="h-desc" className="text-xl font-extrabold">Descripción</h2>
            <p className="mt-3 max-w-[70ch] leading-relaxed text-tinta-2">{d.resumen}</p>
            {d.parrafos.map(t => <p key={t.slice(0, 40)} className="mt-3 max-w-[70ch] leading-relaxed text-tinta-2">{t}</p>)}
            {!d.secciones.length && <Caja d={d} />}
          </div>
          <div className="min-w-0">
            {d.secciones.length
              ? <div className="rounded-md border border-linea bg-superficie p-5"><Caja d={d} arriba /></div>
              : <><h2 className="text-xl font-extrabold">Características</h2><FichaTecnica filas={d.filas} /></>}
          </div>
        </div>
        </div>
        )}
      </section>

      {abajo && complementos.length > 0 && (
        <section aria-labelledby="t-completa" className="contenedor pt-10">
          <FilaProductos productos={complementos} etiqueta="Completa tu compra"
            encabezado={<><h2 id="t-completa" className="text-xl font-extrabold">Completa tu compra</h2><p className="mt-1 text-sm text-tinta-2">Accesorios que suelen ir con este producto.</p></>}
            verTodo={complementos[0] && { href: hrefDe(TIENDA_VISTA[complementos[0].tienda]), texto: `Ver más en ${VISTAS[TIENDA_VISTA[complementos[0].tienda]]?.toLowerCase() ?? "la tienda"}` }} />
        </section>
      )}

      {abajo && relacionados.length > 0 && (
        <section aria-labelledby="t-relacionados" className="contenedor py-10">
          <div className="flex items-end justify-between gap-4">
            <h2 id="t-relacionados" className="text-xl font-extrabold">También te puede interesar</h2>
            <a href={hrefDe(vista)} className="enlace-suelto shrink-0 text-sm">Ver {VISTAS[vista]?.toLowerCase()}</a>
          </div>
          <ul className="mt-5 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">{relacionados.map(r => <li key={r.id}><TarjetaProducto producto={r} /></li>)}</ul>
        </section>
      )}

      {abajo && !p.consultar && <div id="comparar"><Comparador producto={p} /></div>}
      {abajo && <Recientes productos={vistos} fondo />}
    </>
  );
}
