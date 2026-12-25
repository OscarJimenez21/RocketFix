/* Páginas de ayuda (ideas del 12/11/2026). Todas usan los textos de data/ayuda.json y los datos reales del catálogo:
     · busca-por-uso (ideas 9 y 10) · todas-las-marcas (12) · sigue-tu-pedido (36 y 57) · preguntas-frecuentes (97)
     · glosario (63) · guia-de-originales (48) · cuidado-de-tus-equipos (70) · antes-de-tu-reparacion (60)
     · diagnostico (56) · empresas (98)
   Los formularios no guardan ni envían nada: arman el mensaje y abren WhatsApp, y la persona lo envía. */
import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { CONFIG, LOGOS_MARCAS, MAS_VENDIDOS, PRODUCTOS, TIENDA_VISTA, VISTAS, conPrecioPrimero, nombreCat, porId } from "../data/catalogo";
import { EncabezadoVista } from "../components/EncabezadoVista";
import { FormularioWhatsApp, type CampoForm } from "../components/FormularioWhatsApp";
import { IconoBuscar, IconoWhatsApp } from "../components/Iconos";
import { TarjetaProducto } from "../components/TarjetaProducto";
import { GLOSARIO, PREGUNTAS, USOS, paginaAyuda, plano, rellenar, trozos, type PaginaAyuda } from "../lib/ayuda";
import { dinero, norm, recurso, slug } from "../lib/formato";
import { SesionVencida, SinPedido, consultarSeguimiento, correoValido, entrarConCodigo, misPedidos, pedirCodigo, salirDeMisPedidos, sesionGuardada, telefonoLimpio, type PedidoCliente, type Seguimiento } from "../lib/pedidoWeb";
import { hrefDe, hrefMarca, hrefProducto } from "../lib/rutas";
import { confirmarAviso, quitarAviso } from "../lib/alertasPrecio";
import { waLink } from "../lib/whatsapp";
import type { Producto, TiendaId } from "../types";
import { NoEncontrada } from "./NoEncontrada";
import { Conocenos } from "./Conocenos";
import { Entregas } from "./Entregas";

/** Texto con enlaces [texto](ruta): las rutas de la tienda abren dentro de ella; las de otros sitios, en otra pestaña */
export function TextoConEnlaces({ texto }: { texto: string }) {
  return (
    <>
      {trozos(rellenar(texto)).map((t, i) => {
        if (!("ruta" in t)) return <Fragment key={i}>{t.texto}</Fragment>;
        const externo = /^https?:/.test(t.ruta);
        return <a key={i} href={externo ? t.ruta : hrefDe(t.ruta)} className="enlace" {...(externo ? { target: "_blank", rel: "noopener" } : {})}>{t.texto}</a>;
      })}
    </>
  );
}

/** Al final de cada página: si no encontró lo que buscaba, WhatsApp */
function Cierre({ texto = "¿Te quedó alguna duda? Escríbenos y te ayudamos.", mensaje = `Hola ${CONFIG.nombre}, ` }: { texto?: string; mensaje?: string }) {
  return (
    <div className="mt-10 flex flex-col items-start gap-3 rounded-md border border-linea bg-fondo p-5 sm:flex-row sm:items-center sm:justify-between">
      <p className="font-semibold">{texto}</p>
      <a href={waLink(mensaje)} target="_blank" rel="noopener" className="btn btn-wa shrink-0"><IconoWhatsApp />Escribir por WhatsApp</a>
    </div>
  );
}

/** Campo para filtrar una lista larga (preguntas, glosario) */
function Filtro({ valor, cambiar, rotulo, ejemplo }: { valor: string; cambiar: (v: string) => void; rotulo: string; ejemplo: string }) {
  return (
    <label className="relative block max-w-md">
      <span className="sr-only">{rotulo}</span>
      <IconoBuscar className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-tinta-3" />
      <input type="search" value={valor} onChange={e => cambiar(e.target.value)} placeholder={ejemplo} enterKeyHint="search" autoComplete="off" className="campo pl-9" />
    </label>
  );
}

/* ---------- Busca por uso ---------- */
const VENDIDOS = new Set(MAS_VENDIDOS);
const productosDeTipo = (tipo: string) => {
  const [t, c] = tipo.split(":");
  return PRODUCTOS.filter(p => p.tienda === t && (!c || p.categoria === c) && !p.consultar && p.imagen)
    .sort((a, b) => Number(VENDIDOS.has(b.id)) - Number(VENDIDOS.has(a.id)) || conPrecioPrimero(a, b));
};
/** Un producto de cada tipo, por turnos, para que se vea variedad */
function muestraDe(tipos: string[], n: number): Producto[] {
  const listas = tipos.map(productosDeTipo);
  const out: Producto[] = [];
  for (let k = 0; out.length < n && listas.some(l => l[k]); k++) for (const l of listas) { const p = l[k]; if (p && out.length < n && !out.includes(p)) out.push(p); }
  return out;
}
const enlaceTipo = (tipo: string) => {
  const [t, c] = tipo.split(":") as [TiendaId, string | undefined];
  const vista = TIENDA_VISTA[t];
  return { href: hrefDe(vista) + (c ? `?tipo=${encodeURIComponent(c)}` : ""), texto: c ? nombreCat[c] ?? c : VISTAS[vista] ?? vista };
};

function BuscaPorUso() {
  return (
    <>
      <nav aria-label="Usos" className="sin-barra -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
        {USOS.map(u => <a key={u.id} href={`#${u.id}`} className="chip">{u.titulo}</a>)}
      </nav>
      {USOS.map(u => (
        <section key={u.id} id={u.id} aria-labelledby={`t-${u.id}`} className="mt-10 scroll-mt-36">
          <h2 id={`t-${u.id}`} className="text-xl font-extrabold sm:text-2xl">{u.titulo}</h2>
          <p className="mt-1 text-tinta-2">{u.texto}</p>
          <ul className="mt-3 flex flex-wrap gap-2">
            {u.tipos.map(enlaceTipo).map(e => <li key={e.href}><a href={e.href} className="chip">{e.texto}</a></li>)}
          </ul>
          <ul className="mt-4 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4">
            {muestraDe(u.tipos, 4).map(p => <li key={p.id}><TarjetaProducto producto={p} /></li>)}
          </ul>
        </section>
      ))}
      <Cierre texto="¿Tu uso no está aquí? Cuéntanos qué necesitas y te recomendamos." mensaje={`Hola ${CONFIG.nombre}, necesito un equipo para `} />
    </>
  );
}

/* ---------- Todas las marcas ---------- */
function TodasLasMarcas() {
  const marcas = useMemo(() => {
    const m = new Map<string, number>();
    for (const p of PRODUCTOS) if (p.marca) m.set(p.marca, (m.get(p.marca) ?? 0) + 1);
    return [...m.entries()].sort((a, b) => a[0].localeCompare(b[0], "es"));
  }, []);
  const letras = [...new Set(marcas.map(([m]) => norm(m)[0]?.toUpperCase() ?? "#"))];
  return (
    <>
      <nav aria-label="Letras" className="flex flex-wrap gap-1.5">
        {letras.map(l => <a key={l} href={`#letra-${l}`} className="flex h-10 min-w-10 items-center justify-center rounded border border-linea-fuerte px-2 font-semibold hover:border-marca hover:text-marca">{l}</a>)}
      </nav>
      {letras.map(l => (
        <section key={l} id={`letra-${l}`} aria-label={`Marcas con ${l}`} className="mt-8 scroll-mt-36">
          <h2 className="font-display text-2xl font-extrabold text-tinta-3">{l}</h2>
          <ul className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
            {marcas.filter(([m]) => (norm(m)[0]?.toUpperCase() ?? "#") === l).map(([m, n]) => (
              <li key={m}>
                <a href={hrefMarca(m)} className="tarjeta presionable flex h-full items-center gap-3 p-3 hover:border-marca">
                  <span className="claro-siempre flex h-10 w-14 shrink-0 items-center justify-center rounded bg-white">
                    {LOGOS_MARCAS[m] ? <img src={recurso(LOGOS_MARCAS[m] ?? "")} alt="" loading="lazy" decoding="async" className="max-h-7 max-w-[48px] object-contain" />
                      : <span aria-hidden="true" className="font-display text-lg font-extrabold text-tinta-3">{m.slice(0, 2)}</span>}
                  </span>
                  <span className="min-w-0"><span className="block truncate font-semibold">{m}</span><span className="text-xs text-tinta-3">{n} {n === 1 ? "producto" : "productos"}</span></span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <Cierre texto="¿Buscas una marca que no está? Pregúntanos: puede que la consigamos por pedido." mensaje={`Hola ${CONFIG.nombre}, busco productos de la marca `} />
    </>
  );
}

/* ---------- Sigue tu pedido o tu reparación ----------
   06/12/2026 (usuario): los pedidos de la tienda se consultan aquí mismo con el número y el celular (panel de Rocket Fix);
   las reparaciones y las instalaciones siguen por WhatsApp. */
const CAMPOS_SEGUIMIENTO: CampoForm[] = [
  { id: "tipo", rotulo: "Qué quieres consultar", etiqueta: "Consulta", tipo: "lista", opciones: ["Una reparación", "Una instalación de cámaras"], ancho: "completo" },
  { id: "numero", rotulo: "Número de orden", etiqueta: "Número", opcional: true },
  { id: "nombre", rotulo: "Tu nombre", etiqueta: "Nombre", obligatorio: true, falta: "tu nombre", autocompletar: "name" },
  { id: "detalle", rotulo: "Algo más que debamos saber", etiqueta: "Detalle", tipo: "area", opcional: true, placeholder: "Fecha en que dejaste el equipo o qué necesitas" }
];
const PASOS_PEDIDO = ["Recibido", "Confirmado", "Pagado", "Enviado", "Entregado"];
const fechaPedido = (s: string) => new Date(s).toLocaleString("es-CO", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "America/Bogota" });
const numeroDeLaDireccion = () => { try { return new URLSearchParams(location.search).get("n")?.toUpperCase().slice(0, 8) ?? ""; } catch { return ""; } };
/** Clave del enlace «Seguir mi pedido» de los correos (16 caracteres): con ella el pedido se muestra solo, sin escribir el celular */
const claveDeLaDireccion = () => { try { const c = new URLSearchParams(location.search).get("c") ?? ""; return /^[0-9a-f]{16}$/.test(c) ? c : ""; } catch { return ""; } };

function EstadoPedido({ s }: { s: Seguimiento }) {
  const actual = s.estado === "Nuevo" ? "Recibido" : s.estado;
  const fechaDe = (e: string) => e === "Recibido" ? s.recibido : [...s.historial].reverse().find(h => h.estado === e)?.fecha;
  const indice = PASOS_PEDIDO.indexOf(actual);
  return (
    <div className="tarjeta mt-6 p-5 sm:p-6" aria-live="polite">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-mono text-xl font-bold tracking-wide text-marca">{s.numero}</h2>
        <p className="text-sm text-tinta-2">Recibido el {fechaPedido(s.recibido)}</p>
      </div>
      {s.estado === "Cancelado" ? (
        <p className="mt-4 font-semibold text-red-700">Este pedido fue cancelado. Si tienes una duda, escríbenos.</p>
      ) : (
        <ol className="mt-5 grid grid-cols-5 gap-1.5" aria-label="En qué va tu pedido">
          {PASOS_PEDIDO.map((p, i) => {
            const listo = i <= indice, f = listo ? fechaDe(p) : undefined;
            return (
              <li key={p} aria-current={p === actual ? "step" : undefined} className="text-center">
                <span className={`block h-1.5 rounded-full ${listo ? "bg-marca" : "bg-linea"}`} />
                <span className={`mt-2 block text-xs sm:text-sm ${p === actual ? "font-bold text-tinta" : listo ? "text-marca" : "text-tinta-3"}`}>{p}</span>
                {f && <span className="block text-[11px] text-tinta-3">{fechaPedido(f)}</span>}
              </li>
            );
          })}
        </ol>
      )}
      {(s.transportadora || s.guia) && (
        <p className="mt-5 rounded bg-fondo px-4 py-3 text-sm">
          {s.transportadora && <>Va con <strong>{s.transportadora}</strong>{s.guia ? " · " : ""}</>}
          {s.guia && <>Número de guía: <strong className="font-mono">{s.guia}</strong></>}
        </p>
      )}
      <ul className="mt-5 divide-y divide-linea border-t border-linea text-sm">
        {s.lineas.map((l, i) => <li key={i} className="py-2">{l.cantidad} × {l.nombre}</li>)}
      </ul>
      <p className="mt-3 flex justify-between border-t border-linea pt-3 font-bold"><span>Total</span><span>{dinero(s.total)}</span></p>
    </div>
  );
}

function SigueTuPedido() {
  const [numero, setNumero] = useState(numeroDeLaDireccion);
  const [tel, setTel] = useState("");
  // 06/12/2026: desde el enlace del correo (?n=RF-…&c=…) el pedido se consulta solo al abrir la página
  const [estado, setEstado] = useState<{ cargando?: boolean; error?: string; s?: Seguimiento }>(() => (claveDeLaDireccion() && numeroDeLaDireccion() ? { cargando: true } : {}));
  useEffect(() => {
    const c = claveDeLaDireccion(), n = numeroDeLaDireccion();
    if (!c || !n) return;
    let vigente = true;
    consultarSeguimiento(n, "", c)
      .then(s => { if (vigente) setEstado({ s }); })
      .catch(err => { if (vigente) setEstado({ error: err instanceof SinPedido ? err.message : "No pudimos consultar tu pedido. Revisa tu conexión e inténtalo de nuevo." }); });
    return () => { vigente = false; };
  }, []);
  async function consultar(e: React.FormEvent) {
    e.preventDefault();
    if (!/^RF-?[2-9A-Z]{5}$/i.test(numero.trim()) || telefonoLimpio(tel).length < 7) { setEstado({ error: "Escribe el número de pedido (empieza por RF) y el celular con el que lo hiciste." }); return; }
    setEstado({ cargando: true });
    try { setEstado({ s: await consultarSeguimiento(numero, tel) }); }
    catch (err) { setEstado({ error: err instanceof SinPedido ? err.message : "No pudimos consultar tu pedido. Revisa tu conexión e inténtalo de nuevo." }); }
  }
  return (
    <>
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <div>
          <form onSubmit={consultar} noValidate className="tarjeta grid gap-4 p-5 sm:grid-cols-2 sm:p-6">
            <div>
              <label htmlFor="seg-numero" className="rotulo">Número de pedido</label>
              <input id="seg-numero" className="campo font-mono uppercase" value={numero} onChange={e => setNumero(e.target.value)} placeholder="RF-7K2Q4" autoComplete="off" autoCapitalize="characters" spellCheck={false} enterKeyHint="next" />
            </div>
            <div>
              <label htmlFor="seg-tel" className="rotulo">Tu celular</label>
              <input id="seg-tel" className="campo" type="tel" inputMode="tel" value={tel} onChange={e => setTel(e.target.value)} placeholder="300 123 4567" autoComplete="tel-national" enterKeyHint="search" />
            </div>
            <div className="sm:col-span-2">
              <button type="submit" className="btn btn-marca w-full sm:w-auto" disabled={estado.cargando}>{estado.cargando ? "Buscando…" : "Ver en qué va mi pedido"}</button>
              {estado.error && <p role="alert" className="mt-3 text-sm font-semibold text-red-700">{estado.error}</p>}
            </div>
          </form>
          {estado.s && <EstadoPedido s={estado.s} />}
        </div>
        <div className="text-sm leading-relaxed text-tinta-2">
          <h2 className="text-lg font-extrabold text-tinta">¿Dónde está mi número?</h2>
          <p className="mt-2">Empieza por RF. Lo ves en la pantalla de «¡Recibimos tu pedido!» y en el correo de confirmación que te enviamos.</p>
          <p className="mt-2">Cada vez que tu pedido avanza (confirmado, pagado, enviado y entregado) también te llega un correo.</p>
        </div>
      </div>
      <section aria-labelledby="t-reparacion" className="mt-12">
        <h2 id="t-reparacion" className="text-xl font-extrabold">¿Es una reparación o una instalación de cámaras?</h2>
        <p className="mt-1 text-tinta-2">Escríbenos y te contamos en qué va tu equipo.</p>
        <div className="tarjeta mt-4 p-5 sm:p-6">
          <FormularioWhatsApp asunto="saber en qué va mi reparación o mi instalación" campos={CAMPOS_SEGUIMIENTO} boton="Consultar por WhatsApp" />
        </div>
      </section>
    </>
  );
}

/* ---------- Mis pedidos (24/12/2026, pedido del dueño) ----------
   Correo → código de 6 números que llega al correo → todos los pedidos hechos con ese correo. Sin cuenta ni contraseña.
   El panel solo envía el código si el correo tiene pedidos, y responde igual en los dos casos. */
type PasoCuenta = { paso: "correo" | "codigo" | "lista" | "cargando"; correo: string; pedidos: PedidoCliente[]; error?: string; aviso?: string; ocupado?: boolean };

function TarjetaMiPedido({ p }: { p: PedidoCliente }) {
  const productos = p.lineas.flatMap(l => { const prod = l.id ? porId[l.id] : undefined; return prod ? [prod] : []; });
  return (
    <li>
      <EstadoPedido s={p} />
      <div className="-mt-px flex flex-wrap items-center gap-x-5 gap-y-2 rounded-b-xl border border-t-0 border-linea bg-fondo px-5 py-3 text-sm">
        {p.clave && <a href={`${hrefDe("sigue-tu-pedido")}?n=${encodeURIComponent(p.numero)}&c=${p.clave}`} className="enlace font-semibold">Ver el seguimiento</a>}
        {productos.slice(0, 2).map(prod => <a key={prod.id} href={hrefProducto(prod.id)} className="enlace">Comprar otra vez: {prod.nombre}</a>)}
      </div>
    </li>
  );
}

function MisPedidos() {
  const [e, setE] = useState<PasoCuenta>(() => ({ paso: sesionGuardada() ? "cargando" : "correo", correo: sesionGuardada()?.correo ?? "", pedidos: [] }));
  const [codigo, setCodigo] = useState("");
  const campoCodigo = useRef<HTMLInputElement>(null);
  // Con una sesión guardada en este navegador, la lista se carga sola
  useEffect(() => {
    const s = sesionGuardada();
    if (!s) return;
    let vigente = true;
    misPedidos(s.token)
      .then(j => { if (vigente) setE({ paso: "lista", correo: j.correo, pedidos: j.pedidos }); })
      .catch(err => { if (vigente) setE({ paso: "correo", correo: s.correo, pedidos: [], error: err instanceof SesionVencida ? err.message : "No pudimos cargar tus pedidos. Revisa tu conexión e inténtalo de nuevo." }); });
    return () => { vigente = false; };
  }, []);
  useEffect(() => { if (e.paso === "codigo") campoCodigo.current?.focus(); }, [e.paso]);

  async function enviarCorreo(ev: React.FormEvent) {
    ev.preventDefault();
    if (!correoValido(e.correo)) { setE({ ...e, error: "Escribe el correo con el que hiciste tus pedidos." }); return; }
    setE({ ...e, ocupado: true, error: undefined });
    try { await pedirCodigo(e.correo); setCodigo(""); setE({ ...e, paso: "codigo", ocupado: false, error: undefined, aviso: undefined }); }
    catch (err) { setE({ ...e, ocupado: false, error: err instanceof SinPedido ? err.message : "No pudimos enviar el código. Revisa tu conexión e inténtalo de nuevo." }); }
  }
  async function entrar(ev: React.FormEvent) {
    ev.preventDefault();
    if (codigo.replace(/\D/g, "").length !== 6) { setE({ ...e, error: "Escribe los 6 números del código." }); return; }
    setE({ ...e, ocupado: true, error: undefined });
    try { const j = await entrarConCodigo(e.correo, codigo); setE({ paso: "lista", correo: j.correo, pedidos: j.pedidos }); }
    catch (err) { setE({ ...e, ocupado: false, error: err instanceof SinPedido ? err.message : "No pudimos revisar el código. Revisa tu conexión e inténtalo de nuevo." }); }
  }
  async function reenviar() {
    setE({ ...e, ocupado: true, error: undefined });
    try { await pedirCodigo(e.correo); setE({ ...e, ocupado: false, aviso: "Te enviamos un código nuevo. Usa el último que te llegue." }); }
    catch (err) { setE({ ...e, ocupado: false, error: err instanceof SinPedido ? err.message : "No pudimos enviar el código." }); }
  }
  async function salir() { await salirDeMisPedidos(); setCodigo(""); setE({ paso: "correo", correo: "", pedidos: [] }); }

  const lado = (
    <div className="text-sm leading-relaxed text-tinta-2">
      <h2 className="text-lg font-extrabold text-tinta">Sin cuenta ni contraseña</h2>
      <p className="mt-2">Escribe el correo que usaste al comprar y te enviamos un código de 6 números. Con él ves todos tus pedidos y en qué va cada uno.</p>
      <p className="mt-2">El código vence en 10 minutos y sirve una sola vez. En este navegador quedas dentro por 30 días, hasta que toques «Salir».</p>
      <p className="mt-2">¿Compraste sin correo? Sigue tu pedido con el número y tu celular en <a href={hrefDe("sigue-tu-pedido")} className="enlace">Sigue tu pedido</a>.</p>
    </div>
  );

  if (e.paso === "cargando") return <p className="tarjeta p-6 text-tinta-2" aria-live="polite">Cargando tus pedidos…</p>;

  if (e.paso === "lista") return (
    <section aria-labelledby="t-mis" aria-live="polite">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="t-mis" className="font-display text-2xl font-extrabold">{e.pedidos.length === 1 ? "Tu pedido" : `Tus ${e.pedidos.length} pedidos`}</h2>
          <p className="mt-1 text-sm text-tinta-2">Hechos con <b className="[overflow-wrap:anywhere]">{e.correo}</b></p>
        </div>
        <button type="button" onClick={salir} className="btn btn-borde btn-sm">Salir</button>
      </div>
      {e.pedidos.length
        ? <ul className="mt-2 grid gap-6">{e.pedidos.map(p => <TarjetaMiPedido key={p.numero} p={p} />)}</ul>
        : <p className="tarjeta mt-6 p-6 text-tinta-2">Todavía no hay pedidos con este correo. <a href={hrefDe("categorias")} className="enlace">Mira la tienda</a>.</p>}
    </section>
  );

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
      {e.paso === "correo" ? (
        <form onSubmit={enviarCorreo} noValidate className="tarjeta grid gap-4 self-start p-5 sm:p-6">
          <div>
            <label htmlFor="mis-correo" className="rotulo">Tu correo</label>
            <input id="mis-correo" className="campo" type="email" inputMode="email" autoComplete="email" enterKeyHint="send" value={e.correo}
              onChange={x => setE({ ...e, correo: x.target.value, error: undefined })} placeholder="tucorreo@ejemplo.com" spellCheck={false} />
          </div>
          <div>
            <button type="submit" className="btn btn-marca w-full sm:w-auto" disabled={e.ocupado}>{e.ocupado ? "Enviando…" : "Enviarme el código"}</button>
            {e.error && <p role="alert" className="mt-3 text-sm font-semibold text-red-700">{e.error}</p>}
          </div>
        </form>
      ) : (
        <form onSubmit={entrar} noValidate className="tarjeta grid gap-4 self-start p-5 sm:p-6">
          <p className="text-[15px] text-tinta-2" aria-live="polite">Si <b className="text-tinta [overflow-wrap:anywhere]">{e.correo}</b> tiene pedidos en {CONFIG.nombre}, te acabamos de enviar un código de 6 números. Revisa también la carpeta de spam o promociones.</p>
          <div>
            <label htmlFor="mis-codigo" className="rotulo">Código</label>
            <input id="mis-codigo" ref={campoCodigo} className="campo max-w-[220px] text-center font-mono text-2xl tracking-[0.4em]" inputMode="numeric" autoComplete="one-time-code" maxLength={6}
              enterKeyHint="done" value={codigo} onChange={x => { setCodigo(x.target.value.replace(/\D/g, "").slice(0, 6)); setE({ ...e, error: undefined }); }} placeholder="000000" />
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <button type="submit" className="btn btn-marca" disabled={e.ocupado}>{e.ocupado ? "Revisando…" : "Ver mis pedidos"}</button>
            <button type="button" onClick={reenviar} disabled={e.ocupado} className="text-sm font-semibold text-marca underline-offset-2 hover:underline">Enviar otro código</button>
            <button type="button" onClick={() => setE({ ...e, paso: "correo", error: undefined, aviso: undefined })} className="text-sm font-semibold text-tinta-2 underline-offset-2 hover:underline">Cambiar el correo</button>
          </div>
          {e.aviso && <p className="text-sm font-semibold text-marca" aria-live="polite">{e.aviso}</p>}
          {e.error && <p role="alert" className="text-sm font-semibold text-red-700">{e.error}</p>}
        </form>
      )}
      {lado}
    </div>
  );
}

/* ---------- Preguntas frecuentes ---------- */
function PreguntasFrecuentes() {
  const [q, setQ] = useState("");
  const n = norm(q.trim());
  const lista = PREGUNTAS.filter(x => !n || norm(`${x.tema} ${x.p} ${plano(x.r)}`).includes(n));
  const temas = [...new Set(lista.map(x => x.tema))];
  return (
    <>
      <Filtro valor={q} cambiar={setQ} rotulo="Buscar en las preguntas" ejemplo="Por ejemplo: envío, Bold, garantía" />
      <p className="mt-3 text-sm text-tinta-2" aria-live="polite">{lista.length} {lista.length === 1 ? "pregunta" : "preguntas"}</p>
      {temas.map(t => (
        <section key={t} aria-label={t} className="mt-6">
          <h2 className="etiqueta">{t}</h2>
          <div className="mt-2 grid gap-2">
            {lista.filter(x => x.tema === t).map(x => (
              <details key={x.p} open={Boolean(n)} className="desplegable rounded border border-linea bg-superficie">
                <summary className="cursor-pointer px-4 py-3 font-semibold">{x.p}</summary>
                <p className="border-t border-linea px-4 py-3 leading-relaxed text-tinta-2"><TextoConEnlaces texto={x.r} /></p>
              </details>
            ))}
          </div>
        </section>
      ))}
      {!lista.length && <p className="mt-6 text-tinta-2">No hay preguntas con «{q.trim()}». Escríbenos y te respondemos.</p>}
      <Cierre texto="¿No encontraste tu pregunta? Escríbenos." mensaje={q.trim() ? `Hola ${CONFIG.nombre}, tengo una pregunta: ${q.trim()}` : `Hola ${CONFIG.nombre}, tengo una pregunta: `} />
    </>
  );
}

/* ---------- Glosario ---------- */
function Glosario() {
  const [q, setQ] = useState("");
  const n = norm(q.trim());
  const lista = GLOSARIO.filter(g => !n || norm(`${g.t} ${g.d}`).includes(n));
  return (
    <>
      <Filtro valor={q} cambiar={setQ} rotulo="Buscar en el glosario" ejemplo="Por ejemplo: eSIM, SSD, Hz" />
      <dl className="mt-6 grid gap-3 md:grid-cols-2">
        {lista.map(g => (
          <div key={g.t} id={slug(g.t)} className="tarjeta scroll-mt-36 p-4">
            <dt className="font-display text-lg font-extrabold">{g.t}</dt>
            <dd className="mt-1 leading-relaxed text-tinta-2">{g.d}</dd>
          </div>
        ))}
      </dl>
      {!lista.length && <p className="mt-6 text-tinta-2">No encontramos «{q.trim()}» en el glosario.</p>}
      <Cierre texto="¿Ves otra palabra que no entiendes en una ficha? Pregúntanos." />
    </>
  );
}

/* ---------- Guías de texto (originales, cuidado, antes de reparar) ---------- */
function Guia({ pagina }: { pagina: PaginaAyuda }) {
  return (
    <div className="max-w-3xl">
      {pagina.secciones?.map(s => (
        <section key={s.titulo} className="mt-8 first:mt-0">
          <h2 className="text-xl font-extrabold">{s.titulo}</h2>
          {s.parrafos?.map(t => <p key={t} className="mt-3 leading-relaxed text-tinta-2"><TextoConEnlaces texto={t} /></p>)}
          {s.lista && (
            <ul className="mt-3 grid gap-2">
              {s.lista.map(t => (
                <li key={t} className="flex gap-3 leading-relaxed text-tinta-2">
                  <span aria-hidden="true" className="mt-1.5 h-4 w-4 shrink-0 rounded border-2 border-marca" />
                  <span><TextoConEnlaces texto={t} /></span>
                </li>
              ))}
            </ul>
          )}
        </section>
      ))}
      {pagina.id === "antes-de-tu-reparacion"
        ? <Cierre texto="¿Listo? Cuéntanos qué le pasa a tu equipo." mensaje={`Hola ${CONFIG.nombre}, quiero cotizar la reparación de mi `} />
        : <Cierre />}
    </div>
  );
}

/* ---------- Diagnóstico guiado ---------- */
type Equipo = "celular" | "computador" | "consola" | "camaras";
const EQUIPOS: { id: Equipo; nombre: string }[] = [
  { id: "celular", nombre: "Celular o tableta" }, { id: "computador", nombre: "Computador" },
  { id: "consola", nombre: "Consola o control" }, { id: "camaras", nombre: "Cámaras de seguridad" }
];
/** Síntoma → qué revisamos (sin precios: el valor se da por WhatsApp con el modelo) */
const SINTOMAS: Record<Equipo, { s: string; revisamos: string; consejo?: string }[]> = {
  celular: [
    { s: "La pantalla se rompió o no se ve", revisamos: "el cambio de pantalla (o solo del vidrio, si el resto funciona)", consejo: "Si la pantalla aún responde, haz una copia de tus datos antes de traerlo." },
    { s: "La batería dura poco o se infla", revisamos: "el estado de la batería y su cambio", consejo: "Si la batería está inflada, deja de cargarlo y no lo presiones." },
    { s: "No carga o carga a ratos", revisamos: "el puerto de carga, el cable y el cargador", consejo: "Prueba con otro cable y otro cargador: a veces la falla está ahí." },
    { s: "Se mojó", revisamos: "la limpieza de la placa y qué partes se afectaron", consejo: "Apágalo y no lo cargues. No lo metas en arroz: no saca la humedad de adentro." },
    { s: "No enciende", revisamos: "la batería, la placa y el botón de encendido" },
    { s: "Cámara, micrófono o altavoz", revisamos: "el módulo que falla y su cambio" },
    { s: "Está lento o se reinicia", revisamos: "el software, el almacenamiento y la batería" }
  ],
  computador: [
    { s: "Está lento", revisamos: "el disco, la memoria RAM y el sistema; muchas veces mejora mucho con un SSD", consejo: "Cuéntanos la marca y el modelo para decirte si admite más RAM o un SSD." },
    { s: "Se calienta o se apaga solo", revisamos: "los ventiladores, la pasta térmica y la limpieza interna" },
    { s: "No enciende", revisamos: "el cargador, la batería y la tarjeta madre" },
    { s: "Pantalla dañada o con rayas", revisamos: "la pantalla, el cable de video y la tarjeta gráfica" },
    { s: "Teclado o touchpad", revisamos: "el teclado o el touchpad y su cambio" },
    { s: "Virus, formateo o programas", revisamos: "el formateo, la instalación del sistema y la copia de tus archivos" },
    { s: "Quiero mejorarlo (SSD, RAM) o armar un PC", revisamos: "qué piezas son compatibles con tu equipo o tu presupuesto" }
  ],
  consola: [
    { s: "No enciende o se apaga", revisamos: "la fuente, la limpieza y la placa" },
    { s: "Se calienta o hace mucho ruido", revisamos: "la limpieza interna y la pasta térmica" },
    { s: "El control falla (drift, botones)", revisamos: "los joysticks y botones del control" },
    { s: "No lee discos o no da imagen", revisamos: "el lector o el puerto HDMI" }
  ],
  camaras: [
    { s: "Quiero instalar cámaras nuevas", revisamos: "cuántas cámaras necesitas y dónde van, en una visita técnica" },
    { s: "Mis cámaras dejaron de verse en el celular", revisamos: "la grabadora, la red y la configuración de la aplicación" },
    { s: "Quiero agregar más cámaras", revisamos: "si tu grabadora tiene espacio para más canales" }
  ]
};
const SERVICIO_DE: Record<Equipo, { texto: string; ruta: string }> = {
  celular: { texto: "Reparación de celulares", ruta: "blog-celulares" },
  computador: { texto: "Reparación de computadores", ruta: "blog-computadores" },
  consola: { texto: "Solicitar un servicio", ruta: "servicios" },
  camaras: { texto: "Instalación de cámaras", ruta: "blog-camaras" }
};

function Diagnostico() {
  const [equipo, setEquipo] = useState<Equipo | null>(null);
  const [sintoma, setSintoma] = useState<number | null>(null);
  const [modelo, setModelo] = useState("");
  const s = equipo && sintoma != null ? SINTOMAS[equipo][sintoma] : null;
  const nombreEquipo = EQUIPOS.find(e => e.id === equipo)?.nombre.toLowerCase() ?? "";
  const mensaje = s ? `Hola ${CONFIG.nombre}, quiero saber el valor aproximado de un servicio.\n\nEquipo: ${nombreEquipo}${modelo.trim() ? ` (${modelo.trim()})` : ""}\nQué le pasa: ${s.s}` : "";
  const paso = (n: number, titulo: string) => <h2 className="flex items-center gap-2.5 text-lg font-extrabold"><span className="flex h-7 w-7 items-center justify-center rounded-full bg-marca text-sm text-white">{n}</span>{titulo}</h2>;
  return (
    <div className="grid max-w-3xl gap-8">
      <fieldset>
        <legend className="mb-3">{paso(1, "¿Qué equipo es?")}</legend>
        <div className="flex flex-wrap gap-2">
          {EQUIPOS.map(e => <button key={e.id} type="button" aria-pressed={equipo === e.id} onClick={() => { setEquipo(e.id); setSintoma(null); }} className="chip">{e.nombre}</button>)}
        </div>
      </fieldset>
      {equipo && (
        <fieldset className="motion-safe:animate-entrar">
          <legend className="mb-3">{paso(2, "¿Qué le pasa?")}</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {SINTOMAS[equipo].map((x, i) => (
              <button key={x.s} type="button" aria-pressed={sintoma === i} onClick={() => setSintoma(i)}
                className={`presionable min-h-[48px] rounded border px-4 py-2.5 text-left text-[15px] ${sintoma === i ? "border-marca bg-marca-suave font-semibold ring-1 ring-marca" : "border-linea-fuerte hover:border-tinta-2"}`}>{x.s}</button>
            ))}
          </div>
        </fieldset>
      )}
      {equipo && s && (
        <section aria-live="polite" className="tarjeta p-5 motion-safe:animate-entrar sm:p-6">
          {paso(3, "Esto es lo que revisamos")}
          <p className="mt-3 leading-relaxed text-tinta-2">Para «{s.s.toLowerCase()}» revisamos {s.revisamos}. El valor depende de la marca y el modelo: te damos uno aproximado por WhatsApp.</p>
          {s.consejo && <p className="mt-3 rounded bg-acento-suave px-3.5 py-2.5 text-sm text-acento-texto"><b>Mientras tanto:</b> {s.consejo}</p>}
          <label className="mt-4 block">
            <span className="rotulo">Marca y modelo <span className="opcional">(opcional)</span></span>
            <input value={modelo} onChange={e => setModelo(e.target.value)} className="campo" placeholder="Por ejemplo: iPhone 13, Lenovo IdeaPad 3" autoComplete="off" />
          </label>
          <div className="mt-4 flex flex-wrap gap-3">
            <a href={waLink(mensaje)} target="_blank" rel="noopener" className="btn btn-wa"><IconoWhatsApp />Pedir el valor por WhatsApp</a>
            <a href={hrefDe(SERVICIO_DE[equipo].ruta)} className="btn btn-borde">{SERVICIO_DE[equipo].texto}</a>
          </div>
          {equipo !== "camaras" && <p className="mt-4 text-sm text-tinta-2">Antes de traerlo, mira <a href={hrefDe("antes-de-tu-reparacion")} className="enlace">qué hacer antes de tu reparación</a>.</p>}
        </section>
      )}
    </div>
  );
}

/* ---------- Empresas ---------- */
const CAMPOS_EMPRESAS: CampoForm[] = [
  { id: "empresa", rotulo: "Empresa, colegio o negocio", etiqueta: "Empresa", obligatorio: true, falta: "el nombre de la empresa", autocompletar: "organization" },
  { id: "nombre", rotulo: "Tu nombre", etiqueta: "Contacto", obligatorio: true, falta: "tu nombre", autocompletar: "name" },
  { id: "ciudad", rotulo: "Ciudad de entrega", etiqueta: "Ciudad", inicial: "Bogotá", autocompletar: "address-level2" },
  { id: "cantidad", rotulo: "Cuántos equipos o productos", etiqueta: "Cantidad", tipo: "lista", opciones: ["1 a 5", "6 a 20", "21 a 50", "Más de 50", "Aún no sé"] },
  { id: "detalle", rotulo: "Qué necesitas", etiqueta: "Necesita", tipo: "area", obligatorio: true, falta: "qué necesitas",
    placeholder: "Por ejemplo: 10 portátiles para oficina con 16 GB de RAM, o celulares para el equipo de ventas" },
  { id: "fecha", rotulo: "Para cuándo lo necesitas", etiqueta: "Para cuándo", opcional: true, placeholder: "Por ejemplo: antes del 15 de diciembre" }
];
function Empresas() {
  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
      <div className="tarjeta p-5 sm:p-6">
        <FormularioWhatsApp asunto="una cotización para mi empresa" campos={CAMPOS_EMPRESAS} boton="Pedir cotización por WhatsApp" />
      </div>
      <div className="text-sm leading-relaxed text-tinta-2">
        <h2 className="text-lg font-extrabold text-tinta">Qué puedes cotizar</h2>
        <ul className="mt-2 grid gap-1.5">
          {["Portátiles y PC de escritorio", "Celulares y tabletas", "Monitores, teclados, mouse y cámaras web", "Componentes y mejoras (SSD, RAM)", "Instalación de cámaras de seguridad", "Mantenimiento de computadores"].map(t => <li key={t}>• {t}</li>)}
        </ul>
        <p className="mt-4">Te respondemos por WhatsApp con la cotización de cada producto.</p>
      </div>
    </div>
  );
}

/** 25/12/2026: a esta página llegan los enlaces de los correos de «Avísame si baja de precio»: ?confirmar=… activa el
    aviso y ?quitar=… lo borra. Cada enlace se usa una vez (en local React corre el efecto dos veces: por eso se recuerda) */
const enlacesAviso = new Map<string, Promise<{ producto: string; nombre: string; precio: number | null; quitar: string } | null>>();
function AvisosDePrecio() {
  const [estado, setEstado] = useState<{ tipo: "" | "cargando" | "activo" | "quitado" | "error"; nombre?: string; precio?: number | null; producto?: string; quitar?: string; texto?: string }>(() => {
    const q = new URLSearchParams(location.search);
    return { tipo: q.get("confirmar") || q.get("quitar") ? "cargando" : "" };
  });
  useEffect(() => {
    const q = new URLSearchParams(location.search);
    const confirmar = q.get("confirmar") ?? "", quitar = q.get("quitar") ?? "";
    if (!confirmar && !quitar) return;
    // El enlace sale de la dirección (si recarga, ya no lo vuelve a usar)
    history.replaceState(history.state, "", location.pathname);
    const clave = confirmar ? `c:${confirmar}` : `q:${quitar}`;
    let p = enlacesAviso.get(clave);
    if (!p) { p = confirmar ? confirmarAviso(confirmar) : quitarAviso(quitar).then(() => null); enlacesAviso.set(clave, p); }
    p.then(r => setEstado(r ? { tipo: "activo", ...r } : { tipo: "quitado" }))
      .catch((e: unknown) => setEstado({ tipo: "error", texto: e instanceof Error && !/^Error \d/.test(e.message) ? e.message : "No pudimos completar la acción. Inténtalo otra vez en un momento." }));
  }, []);
  const cancelar = async () => {
    if (!estado.quitar) return;
    try { await quitarAviso(estado.quitar); setEstado({ tipo: "quitado" }); }
    catch { setEstado(s => ({ ...s, texto: "No pudimos cancelarlo. Inténtalo otra vez." })); }
  };
  const prod = estado.producto ? porId[estado.producto] : undefined;
  return (
    <div className="max-w-2xl">
      {estado.tipo === "cargando" && <p role="status" className="text-tinta-2">Un momento…</p>}
      {estado.tipo === "activo" && (
        <div role="status" className="tarjeta p-5">
          <p className="font-display text-[22px] font-extrabold leading-tight">Listo, tu aviso quedó activo</p>
          <p className="mt-2 text-tinta-2">
            Te escribimos una sola vez {estado.precio ? <>cuando <b>{estado.nombre}</b> baje de <b>{dinero(estado.precio)}</b></> : <>cuando <b>{estado.nombre}</b> tenga precio en la tienda</>}.
            Revisamos los precios todas las noches. El aviso dura 180 días.
          </p>
          <div className="mt-4 flex flex-wrap gap-2.5">
            {prod && <a href={hrefProducto(prod.id)} className="btn btn-marca">Ver el producto</a>}
            <button type="button" onClick={() => void cancelar()} className="btn btn-borde">Cancelar este aviso</button>
          </div>
          {estado.texto && <p role="alert" className="alerta mt-3">{estado.texto}</p>}
        </div>
      )}
      {estado.tipo === "quitado" && (
        <div role="status" className="tarjeta p-5">
          <p className="font-display text-[22px] font-extrabold leading-tight">Borramos tu aviso</p>
          <p className="mt-2 text-tinta-2">No te escribiremos más por ese producto y borramos tu correo de ese aviso.</p>
        </div>
      )}
      {estado.tipo === "error" && <p role="alert" className="alerta">{estado.texto}</p>}
      <div className="mt-8 grid gap-3 text-tinta-2">
        <h2 className="font-display text-xl font-extrabold text-tinta">Cómo funciona</h2>
        <ol className="grid list-decimal gap-2 pl-5">
          <li>En la página de un producto toca <b>«Avísame si baja de precio»</b> (o «Avísame cuando tenga precio») y escribe tu correo.</li>
          <li>Te llega un correo para confirmar el aviso: así nadie puede inscribir tu correo sin que lo sepas.</li>
          <li>Todas las noches comparamos el precio publicado. Si baja, te escribimos una sola vez con el precio nuevo.</li>
          <li>Cada correo trae un enlace para cancelar el aviso. Usamos tu correo solo para esto (<a href={hrefDe("datos-personales")} className="enlace">tratamiento de datos</a>).</li>
        </ol>
      </div>
    </div>
  );
}

export function Info({ id }: { id: string }) {
  const pagina = paginaAyuda(id);
  useEffect(() => { if (pagina) document.title = `${pagina.titulo} · ${CONFIG.nombre}`; }, [pagina]);
  // Las secciones de la página se abren con #: /busca-por-uso/#jugar baja hasta «Para jugar»
  useEffect(() => {
    const h = decodeURIComponent(location.hash.slice(1));
    if (h) requestAnimationFrame(() => document.getElementById(h)?.scrollIntoView({ block: "start" }));
  }, []);
  if (!pagina) return <NoEncontrada />;
  // 10/12/2026: la presentación de la empresa lleva su propio encabezado (franja verde noche)
  if (id === "conoce-rocket-fix") return <Conocenos pagina={pagina} />;
  // 23/12/2026: entregas reales (fotos y videos propios) con su propio encabezado
  if (id === "asi-entregamos") return <Entregas pagina={pagina} />;
  const contenido = (() => {
    switch (id) {
      case "busca-por-uso": return <BuscaPorUso />;
      case "todas-las-marcas": return <TodasLasMarcas />;
      case "sigue-tu-pedido": return <SigueTuPedido />;
      case "mis-pedidos": return <MisPedidos />;
      case "avisos-de-precio": return <AvisosDePrecio />;
      case "preguntas-frecuentes": return <PreguntasFrecuentes />;
      case "glosario": return <Glosario />;
      case "diagnostico": return <Diagnostico />;
      case "empresas": return <Empresas />;
      default: return <Guia pagina={pagina} />;
    }
  })();
  return (
    <>
      <EncabezadoVista migas={[{ texto: "Inicio", href: hrefDe("inicio") }, { texto: pagina.menu }]} titulo={pagina.titulo} lead={pagina.lead} />
      <div className="contenedor py-8">{contenido}</div>
    </>
  );
}
