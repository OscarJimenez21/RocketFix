/* 26/11/2026 (idea 6, como la bandeja «Comparar» de Samsung y Best Buy): cuando la persona marca «Comparar» en una o
   más tarjetas, abajo aparece una bandeja con las fotos. Con 2 o 3, el botón abre la comparación: foto, precio y la
   ficha técnica de cada uno lado a lado (solo los datos de sus fichas; lo que un producto no trae queda vacío).
   25/12/2026: «Solo lo que cambia» (oculta las filas en que todos dicen lo mismo), enlace para compartir la comparación,
   marca del precio más bajo y botón para agregar o ver cada producto desde la misma comparación. */
import { useEffect, useRef, useState } from "react";
import { CONFIG, desde, porId, textoConsulta } from "../data/catalogo";
import { useTienda } from "../estado/TiendaContext";
import { pedirDescripcion } from "../lib/descripcion";
import { dinero, recurso } from "../lib/formato";
import { hrefProducto } from "../lib/rutas";
import { waLink } from "../lib/whatsapp";
import {
  TOPE_COMPARAR, alternarComparar, enlaceComparar, filaIgual, fijarComparar, leerCompararCompartido, limpiarComparar, useComparar,
} from "../lib/comparar";
import type { Producto } from "../types";
import { IconoCerrar, IconoCompartir } from "./Iconos";

type Filas = Record<string, [string, string][]>;
const TOPE_FILAS = 60;

/** El enlace compartido se lee una sola vez por visita */
let enlaceLeido = false;

export function BandejaComparar() {
  const ids = useComparar();
  const productos = ids.map(id => porId[id]).filter((p): p is Producto => !!p);
  const [abierta, setAbierta] = useState(false);
  // Al abrir un enlace con ?comparar=, se ponen esos productos y, si son 2 o 3, se abre la comparación
  useEffect(() => {
    if (enlaceLeido) return;
    enlaceLeido = true;
    const compartidos = leerCompararCompartido(location.search, id => !!porId[id]);
    if (!new URLSearchParams(location.search).has("comparar")) return;
    const url = new URL(location.href);
    url.searchParams.delete("comparar");
    history.replaceState(history.state, "", url.pathname + url.search + url.hash);
    if (!compartidos.length) return;
    fijarComparar(compartidos);
    // Después del primer dibujo, cuando la bandeja ya tiene los productos
    if (compartidos.length >= 2) window.setTimeout(() => setAbierta(true), 0);
  }, []);
  if (!productos.length) return null;
  return (
    <>
      <div role="region" aria-label="Productos para comparar"
        className="fixed inset-x-0 bottom-[calc(52px+env(safe-area-inset-bottom,0px))] z-40 border-t lg:bottom-0 border-linea bg-white/95 shadow-[0_-8px_24px_rgba(0,0,0,0.08)] backdrop-blur motion-safe:animate-entrar">
        <div className="contenedor flex items-center gap-3 py-2.5">
          <ul className="flex min-w-0 flex-1 gap-2">
            {Array.from({ length: TOPE_COMPARAR }, (_, k) => {
              const p = productos[k];
              return (
                <li key={p?.id ?? `vacio-${k}`} className="relative">
                  {p ? (
                    <>
                      <img src={recurso(p.imagen ?? "")} alt={p.nombre} width={48} height={48} className="h-12 w-12 rounded-lg border border-linea bg-white object-contain p-0.5" />
                      <button type="button" onClick={() => alternarComparar(p.id)} aria-label={`Quitar ${p.nombre} de la comparación`}
                        className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-tinta text-white">
                        <IconoCerrar className="h-3 w-3" />
                      </button>
                    </>
                  ) : <span aria-hidden="true" className="block h-12 w-12 rounded-lg border border-dashed border-linea-fuerte" />}
                </li>
              );
            })}
          </ul>
          <button type="button" onClick={limpiarComparar} className="hidden min-h-[44px] px-2 text-sm font-semibold text-tinta-2 hover:text-tinta sm:block">Quitar todos</button>
          <button type="button" disabled={productos.length < 2} onClick={() => setAbierta(true)}
            className="inline-flex min-h-[44px] items-center rounded-full bg-marca px-5 text-[14.5px] font-semibold text-white transition-colors hover:bg-marca-oscuro disabled:cursor-not-allowed disabled:bg-linea-fuerte">
            {productos.length < 2 ? "Elige otro para comparar" : `Comparar ${productos.length}`}
          </button>
        </div>
      </div>
      {abierta && productos.length >= 2 && <Comparacion productos={productos} cerrar={() => setAbierta(false)} />}
    </>
  );
}

function AccionProducto({ p, cerrar }: { p: Producto; cerrar: () => void }) {
  const { agregar } = useTienda();
  const [listo, setListo] = useState(false);
  const clase = "mt-3 inline-flex min-h-[40px] w-full max-w-[200px] items-center justify-center gap-1.5 rounded-full px-4 text-[13.5px] font-semibold transition-colors";
  if (p.consultar)
    return <a href={waLink(textoConsulta(p, p.opciones[0]?.nombre ?? ""))} target="_blank" rel="noopener" className={`${clase} border border-linea-fuerte hover:border-tinta`}>Preguntar</a>;
  if (p.opciones.length > 1)
    return <a href={hrefProducto(p.id)} onClick={cerrar} className={`${clase} border border-linea-fuerte hover:border-tinta`}>Elegir versión</a>;
  return (
    <button type="button" onClick={() => { if (agregar(p.id, 0)) { setListo(true); window.setTimeout(() => setListo(false), 2200); } }}
      className={`${clase} bg-marca text-white hover:bg-marca-oscuro`}>
      {listo ? "Agregado al carrito" : "Agregar al carrito"}
    </button>
  );
}

function Comparacion({ productos, cerrar }: { productos: Producto[]; cerrar: () => void }) {
  const [fichas, setFichas] = useState<Filas>({});
  const [soloCambios, setSoloCambios] = useState(false);
  const [copiado, setCopiado] = useState(false);
  const caja = useRef<HTMLDivElement>(null);
  // Depende de qué productos son (sus id), no del arreglo, que se arma de nuevo en cada dibujo
  const ids = productos.map(p => p.id).join(",");
  useEffect(() => {
    let vigente = true;
    void Promise.all(ids.split(",").map(id => pedirDescripcion(id).then(d => [id, (d.secciones ?? []).flatMap(([, f]) => f).concat(d.ficha ?? [])] as const)))
      .then(pares => { if (vigente) setFichas(Object.fromEntries(pares)); });
    return () => { vigente = false; };
  }, [ids]);
  useEffect(() => {
    caja.current?.focus();
    const alTecla = (e: KeyboardEvent) => { if (e.key === "Escape") cerrar(); };
    document.addEventListener("keydown", alTecla);
    // Con el botón «Atrás» del navegador la comparación se cierra (no se queda encima de la otra página)
    window.addEventListener("popstate", cerrar);
    const antes = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", alTecla); window.removeEventListener("popstate", cerrar); document.body.style.overflow = antes; };
  }, [cerrar]);
  // Las características en el orden del primer producto y luego las que solo traen los otros
  const claves: string[] = [];
  // (25/12: primero los datos que traen varios productos, para que se puedan comparar de verdad; antes, si el primero
  // traía 40 datos, los del segundo nunca salían)
  for (const p of productos) for (const [k] of fichas[p.id] ?? []) if (!claves.includes(k)) claves.push(k);
  const valor = (p: Producto, k: string) => (fichas[p.id] ?? []).find(([c]) => c === k)?.[1] ?? "";
  const cuantos = (k: string) => productos.filter(p => valor(p, k)).length;
  claves.sort((a, b) => cuantos(b) - cuantos(a));
  const iguales = new Set(claves.filter(k => filaIgual(productos.map(p => valor(p, k)))));
  const visibles = (soloCambios ? claves.filter(k => !iguales.has(k)) : claves).slice(0, TOPE_FILAS);
  // El precio más bajo solo se marca si hay al menos dos con precio y no todos cuestan lo mismo
  const precios = productos.filter(p => !p.consultar).map(desde);
  const minimo = precios.length >= 2 && new Set(precios).size > 1 ? Math.min(...precios) : null;
  const compartir = async () => {
    const url = enlaceComparar(productos.map(p => p.id));
    if (navigator.share) { navigator.share({ title: `Comparación en ${CONFIG.nombre}`, url }).catch(() => {}); return; }
    try { await navigator.clipboard.writeText(url); setCopiado(true); window.setTimeout(() => setCopiado(false), 2200); } catch { window.prompt("Copia el enlace de la comparación:", url); }
  };
  // 25/12: el ancho mínimo va en píxeles (antes «min-w-max» estiraba las columnas al texto más largo y en celular los
  // productos quedaban fuera de la pantalla); si no caben, la tabla se desliza de lado
  const columnas = {
    gridTemplateColumns: `minmax(96px, 0.8fr) repeat(${productos.length}, minmax(140px, 1fr))`,
    width: `max(100%, ${96 + 140 * productos.length}px)`,
  };
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6">
      {/* El fondo oscuro también cierra (es un botón, así funciona con teclado y lectores de pantalla) */}
      <button type="button" tabIndex={-1} aria-label="Cerrar la comparación" onClick={cerrar} className="absolute inset-0 bg-black/50" />
      <div ref={caja} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="t-comparacion"
        className="relative flex max-h-[92dvh] w-full max-w-5xl flex-col overflow-hidden rounded-t-[24px] bg-white text-tinta outline-none sm:rounded-[24px]">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-linea px-5 py-3">
          <h2 id="t-comparacion" className="mr-auto font-display text-[20px] font-extrabold">Comparación</h2>
          {/* En celular: título y cerrar arriba; «Solo lo que cambia» y «Compartir» en la fila de abajo */}
          <button type="button" onClick={cerrar} aria-label="Cerrar la comparación" className="-mr-2 flex h-11 w-11 items-center justify-center rounded-full hover:bg-fondo sm:order-last"><IconoCerrar className="h-5 w-5" /></button>
          <div className="flex w-full items-center justify-between gap-3 sm:w-auto sm:justify-end">
          {claves.length > 0 && (
            <label className="inline-flex min-h-[40px] cursor-pointer select-none items-center gap-2 text-[14px] font-semibold text-tinta-2">
              <input type="checkbox" checked={soloCambios} onChange={e => setSoloCambios(e.target.checked)} className="h-4 w-4 accent-[#0B8457]" />
              Solo lo que cambia
            </label>
          )}
          <button type="button" onClick={compartir}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-linea-fuerte px-3.5 text-[14px] font-semibold hover:border-tinta">
            <IconoCompartir className="h-4 w-4" />{copiado ? "Enlace copiado" : "Compartir"}
          </button>
          </div>
        </div>
        <div className="overflow-auto">
          <div className="grid" style={columnas}>
            <div className="sticky left-0 bg-white" />
            {productos.map(p => (
              <div key={p.id} className="relative flex flex-col items-center px-3 pb-4 pt-5 text-center">
                <button type="button" onClick={() => { if (productos.length <= 2) cerrar(); alternarComparar(p.id); }} aria-label={`Quitar ${p.nombre} de la comparación`}
                  className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full text-tinta-3 hover:bg-fondo hover:text-tinta">
                  <IconoCerrar className="h-4 w-4" />
                </button>
                <img src={recurso(p.imagen ?? "")} alt="" width={140} height={140} className="h-28 w-auto object-contain sm:h-36" />
                <a href={hrefProducto(p.id)} onClick={cerrar} className="mt-3 text-balance font-display text-[16px] font-extrabold leading-tight hover:text-marca">{p.nombre}</a>
                {p.consultar
                  ? <p className="mt-1 text-[13.5px] font-semibold text-tinta-2">Preguntar disponibilidad</p>
                  : <p className="mt-1 text-[13.5px] text-tinta-3">{p.opciones.length > 1 ? "Desde " : ""}<span className="font-semibold tabular-nums text-tinta">{dinero(desde(p))}</span></p>}
                {minimo !== null && !p.consultar && desde(p) === minimo && (
                  <span className="mt-1.5 rounded-full bg-marca-suave px-2.5 py-0.5 text-[12px] font-semibold text-marca-oscuro">Precio más bajo</span>
                )}
                <AccionProducto p={p} cerrar={cerrar} />
              </div>
            ))}
            {visibles.map((k, n) => {
              const cambia = !iguales.has(k);
              return (
                <div key={k} className="contents">
                  <div className={`sticky left-0 px-4 py-2.5 text-[13px] font-semibold text-tinta-2 ${n % 2 ? "bg-white" : "bg-fondo"}`}>{k}</div>
                  {productos.map(p => (
                    <div key={p.id} className={`whitespace-pre-line break-words px-3 py-2.5 text-[13.5px] ${n % 2 ? "" : "bg-fondo"} ${cambia && soloCambios ? "font-medium" : ""}`}>
                      {valor(p, k) || <span className="text-tinta-3">—</span>}
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
          {!claves.length && <p className="px-5 py-8 text-center text-tinta-2">Cargando las fichas…</p>}
          {soloCambios && claves.length > 0 && (
            <p className="px-5 py-4 text-center text-[13.5px] text-tinta-3">
              {!iguales.size
                ? "Ningún dato es igual en sus fichas: todo cambia."
                : visibles.length
                ? `${iguales.size} ${iguales.size === 1 ? "dato igual oculto" : "datos iguales ocultos"}.`
                : "Según sus fichas, estos productos dicen lo mismo en todos los datos."}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
