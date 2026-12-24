/* Panel del carrito: productos, entrega, pago, totales con envío y envío del pedido (o pago con Bold).
   Desde el 05/12/2026 (usuario) el pedido llega solo por la página al panel privado de Rocket Fix: ya no hay WhatsApp. */
import { useEffect, useId, useRef, useState } from "react";
import { CONFIG, nombreItem } from "../data/catalogo";
import { useTienda } from "../estado/TiendaContext";
import { abrirBold, boldActivo, clavePago, nuevaReferencia, PreciosCambiaron } from "../lib/bold";
import { dinero, lista } from "../lib/formato";
import { usePanelModal } from "../lib/panel";
import { FRANJAS, TIPOS_DOC, docValido, envioDe, leerDatosPedido, mensajePedido, nuevoNumeroPedido, reglaEnvio, subtotalDe, type DatosPedido } from "../lib/pedido";
import { PAGO_BOLD, calcularTotales, envioGratisPorCodigo, pagoConDescuento, revisarCodigo } from "../lib/descuentos";
import { enlaceCarrito, leerCarritoCompartido } from "../lib/carritoCompartido";
import { alCambiarPagina, hrefProducto, hrefDe } from "../lib/rutas";
import type { ZonaEntrega } from "../types";
import { activa } from "../lib/animaciones";
import { temblor, useMarco } from "../lib/movimiento";
import { Cotizacion, Recibido, Sugerencias } from "./CarritoExtras";
import { correoValido, cuerpoPedido, enviarPedidoWeb, PreciosDesactualizados, telefonoValido } from "../lib/pedidoWeb";
import { FotoProducto } from "./FotoProducto";
import { Pesos } from "./Pesos";
import { IconoCerrar, IconoCheck, IconoImprimir, IconoTarjeta } from "./Iconos";
import { Cohete } from "./Logo";
import { LogosPago } from "./LogosPago";

/** Cantidad de un producto en el carrito: al sumar, el número nuevo entra desde arriba; al restar, desde abajo */
function Cantidad({ valor, vivo }: { valor: number; vivo: boolean }) {
  const [paso, setPaso] = useState({ valor, dir: 0 });
  if (paso.valor !== valor) setPaso({ valor, dir: valor > paso.valor ? 1 : -1 });
  const dir = paso.valor !== valor ? (valor > paso.valor ? 1 : -1) : paso.dir;
  return (
    <output className="block h-5 w-7 overflow-hidden text-center font-mono text-sm leading-5" aria-live={vivo ? "polite" : "off"}>
      <span key={valor} className={`block ${dir > 0 ? "motion-safe:animate-rodar-arriba" : dir < 0 ? "motion-safe:animate-rodar-abajo" : ""}`}>{valor}</span>
    </output>
  );
}

/** Guía corta arriba del carrito: los tres pasos de la compra y en cuál va la persona (el primero ya está hecho porque
    tiene productos). `vez` cuenta las veces que se abre el carrito: el ✓ del primer paso se dibuja en cada apertura */
function GuiaPasos({ vez }: { vez: number }) {
  const pasos = ["Arma tu carrito", "Envía tu pedido", "Confirmamos y entregamos"];
  return (
    <ol aria-label="Pasos para comprar" className="grid shrink-0 grid-cols-3 gap-2 border-b border-linea bg-fondo px-4 py-3">
      {pasos.map((t, i) => (
        <li key={t} aria-current={i === 1 ? "step" : undefined} className="relative flex flex-col items-center gap-1.5 text-center">
          {/* Línea punteada hasta el paso siguiente: verde la que ya se recorrió */}
          {i < pasos.length - 1 && (
            <span aria-hidden="true" className={`absolute left-[calc(50%+16px)] top-[11px] w-[calc(100%-24px)] border-t-2 border-dotted ${i === 0 ? "border-marca/60" : "border-linea-fuerte"}`} />
          )}
          <span className={`relative flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${i === 0 ? "bg-marca text-white" : i === 1 ? "bg-superficie text-marca ring-2 ring-marca" : "bg-superficie text-tinta-3 ring-1 ring-linea-fuerte"}`}>
            {i === 0 ? <IconoCheck key={vez} className="dibujar h-3.5 w-3.5 [--retraso:280ms]" /> : i + 1}
          </span>
          <span className={`text-[12px] leading-tight ${i === 1 ? "font-semibold text-tinta" : "text-tinta-2"}`}>{t}{i === 0 && <span className="sr-only"> (hecho)</span>}</span>
        </li>
      ))}
    </ol>
  );
}

/** Entrega en Bogotá o en otra ciudad. Animación 25: al cambiar, el marco verde se desliza de una opción a la otra */
function OpcionesEntrega({ zona, nombre, elegir }: { zona: ZonaEntrega; nombre: string; elegir: (z: ZonaEntrega) => void }) {
  const opciones: [ZonaEntrega, string][] = [["bogota", "Bogotá y alrededores"], ["nacional", "Otra ciudad"]];
  const caja = useRef<HTMLDivElement>(null);
  const medido = useMarco(caja, zona === "bogota" ? 0 : 1);
  const marco = activa(25) ? medido : null;
  return (
    <div ref={caja} className="relative grid grid-cols-2 gap-2">
      {opciones.map(([v, t]) => (
        <label key={v} data-opcion className={`flex cursor-pointer items-center gap-2 rounded border bg-superficie px-3 py-2.5 text-sm font-semibold ${zona === v && !marco ? "border-marca ring-1 ring-marca" : "border-linea-fuerte"}`}>
          <input type="radio" name={nombre} value={v} checked={zona === v} onChange={() => elegir(v)} className="accent-[#0B8457]" />{t}
        </label>
      ))}
      {marco && <span aria-hidden="true" className="pointer-events-none absolute left-0 top-0 rounded border border-marca ring-1 ring-marca" style={marco} />}
    </div>
  );
}

const GUARDADO = "rocketfix-datos-pedido";
const datosIniciales = (): DatosPedido => {
  try { return leerDatosPedido(sessionStorage.getItem(GUARDADO)); } catch { return leerDatosPedido(null); }
};
/** Idea 35: el número del pedido se guarda en la sesión (al recargar sigue siendo el mismo) */
const NUMERO = "rf-numero-pedido";
const numeroInicial = () => {
  try {
    const n = sessionStorage.getItem(NUMERO);
    if (n && /^RF-[2-9A-Z]{5}$/.test(n)) return n;
  } catch { /* sin almacenamiento */ }
  return nuevoNumeroPedido();
};
/** Los avisos al abrir la tienda (carrito compartido o carrito guardado) salen una sola vez */
let avisoInicial = false;

export function Carrito() {
  const { lineas, unidades, carritoAbierto, cerrarCarrito, abrirCarrito, cambiar, quitar, vaciar, reponer, avisar } = useTienda();
  const [d, setD] = useState<DatosPedido>(datosIniciales);
  const [numero, setNumero] = useState(numeroInicial);
  useEffect(() => { try { sessionStorage.setItem(NUMERO, numero); } catch { /* sin almacenamiento */ } }, [numero]);
  // Después de enviar un pedido, si el carrito cambia es otro pedido: otro número
  const usado = useRef(false);
  useEffect(() => { if (usado.current) { usado.current = false; setNumero(nuevoNumeroPedido()); } }, [lineas]);

  // Idea 38: al abrir un enlace con ?carrito=, se pregunta antes de agregar esos productos.
  // Idea 41: si no, y la persona vuelve con productos en el carrito, se le recuerda una vez por visita
  useEffect(() => {
    if (avisoInicial) return;
    avisoInicial = true;
    const compartido = leerCarritoCompartido(location.search);
    const n = Object.values(compartido).reduce((s, q) => s + q, 0);
    if (n) {
      const url = new URL(location.href);
      url.searchParams.delete("carrito");
      history.replaceState(history.state, "", url.pathname + url.search + url.hash);
      window.setTimeout(() => avisar(`Te compartieron un carrito con ${n} ${n === 1 ? "producto" : "productos"}`, { texto: "Agregarlos", hacer: () => { reponer(compartido); abrirCarrito(); } }), 900);
      return;
    }
    let yaAvisado = false;
    try { yaAvisado = sessionStorage.getItem("rf-aviso-carrito") === "1"; sessionStorage.setItem("rf-aviso-carrito", "1"); } catch { yaAvisado = true; }
    if (!yaAvisado && unidades > 0) {
      window.setTimeout(() => avisar(`Tienes ${unidades} ${unidades === 1 ? "producto" : "productos"} en tu carrito`, { texto: "Ver carrito", hacer: abrirCarrito }), 1500);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const [errores, setErrores] = useState<{ nombre?: boolean; tel?: boolean; correo?: boolean; doc?: boolean; dir?: boolean; texto?: string }>({});
  // 05/12/2026: pedido enviado desde la página (sin WhatsApp): número con que quedó guardado y si se está enviando
  const [recibido, setRecibido] = useState<{ numero: string; tel: string; correo: string } | null>(null);
  const [enviando, setEnviando] = useState(false);
  // Envíos con datos faltantes: en cada uno, los campos marcados tiemblan
  const [intento, setIntento] = useState(0);
  const panel = useRef<HTMLDivElement>(null);
  const cerrar = useRef<HTMLButtonElement>(null);
  const id = useId();
  // 26/11/2026: código de descuento (data/codigos.json). `codigo` es el aplicado; `escrito`, lo que va en la casilla
  const [codigo, setCodigo] = useState("");
  const [escrito, setEscrito] = useState("");
  const [errorCodigo, setErrorCodigo] = useState("");

  useEffect(() => { try { sessionStorage.setItem(GUARDADO, JSON.stringify(d)); } catch { /* sin almacenamiento */ } }, [d]);

  // Abierto: bloquea el fondo, enfoca «cerrar» y Esc cierra; al cerrar, el foco vuelve a donde estaba (ver lib/panel.ts)
  usePanelModal(carritoAbierto, cerrarCarrito, panel, cerrar);

  // Cerrar al navegar (ej.: al tocar el nombre de un producto)
  useEffect(() => {
    return alCambiarPagina(cerrarCarrito);
  }, [cerrarCarrito]);

  const zona = d.entrega;
  const subtotal = subtotalDe(lineas);
  // 08/12/2026: un código de envío gratis (codigos.json, "envioGratis") deja el envío en $0 sin importar el monto,
  // con cualquier medio de pago (también Bold: el Worker de Bold recibe el código y firma el total sin envío)
  const envioNormal = envioDe(zona, subtotal);
  const gratisPorCodigo = envioNormal > 0 && envioGratisPorCodigo(codigo, subtotal);
  const envio = gratisPorCodigo ? 0 : envioNormal;
  const meta = CONFIG.envios[zona].gratisDesde;
  // Precio completo (sin descuentos): el que cobra Bold y el que decide si se puede pagar contra entrega
  const bruto = subtotal + envio;
  // 14/11/2026: el pago contra entrega es solo para pedidos de hasta CONFIG.contraEntregaHasta; por encima, el pago es anticipado
  const sinContraEntrega = bruto > CONFIG.contraEntregaHasta;
  // 26/11/2026: con Bold activo, pagar con tarjeta en línea es una opción más de la lista (sin descuento)
  const pagos = [...CONFIG.pagos[zona].filter(p => !(sinContraEntrega && /contra entrega/i.test(p))), ...(boldActivo() ? [PAGO_BOLD] : [])];
  const pago = pagos.includes(d.pago) ? d.pago : pagos[0] ?? "";
  const tipoDoc = d.tipoDoc && TIPOS_DOC.includes(d.tipoDoc) ? d.tipoDoc : TIPOS_DOC[0] ?? "";
  const datos = { ...d, pago, tipoDoc };
  const conBold = pago === PAGO_BOLD;
  const conDescuento = pagoConDescuento(pago);
  const totales = calcularTotales(subtotal, envio, pago, codigo);
  const total = totales.total;
  const revision = codigo ? revisarCodigo(codigo, subtotal) : null;
  const mensaje = mensajePedido(lineas, datos, undefined, numero, codigo);
  const descuentos = [
    ...(totales.descuentoCodigo ? [{ texto: `Código ${totales.codigo ?? ""}`, valor: totales.descuentoCodigo }] : []),
  ];
  const aplicarCodigo = () => {
    const r = revisarCodigo(escrito, subtotal);
    if (r.ok) { setCodigo(escrito.trim().toUpperCase()); setErrorCodigo(""); avisar(`Código ${r.codigo.codigo.toUpperCase()} aplicado`); }
    else { setCodigo(""); setErrorCodigo(r.motivo); }
  };
  const quitarCodigo = () => { setCodigo(""); setEscrito(""); setErrorCodigo(""); };
  const nacional = zona === "nacional";

  // Al quitar un producto, su línea se desvanece hacia la derecha (180 ms) antes de salir; con «reducir movimiento» sale de una vez
  const [saliendo, setSaliendo] = useState<string[]>([]);
  // Mejora 8: al quitar un producto sale un aviso con «Deshacer» (6 s) que lo vuelve a poner con la misma cantidad
  const sacar = (clave: string) => {
    const l = lineas.find(x => x.clave === clave);
    const deshacer = () => {
      if (!l) return;
      reponer({ [clave]: l.cantidad });
      avisar(`Volviste a poner ${nombreItem(l.producto, l.opcion.nombre)}`);
    };
    if (l) avisar(`Quitaste ${nombreItem(l.producto, l.opcion.nombre)}`, { texto: "Deshacer", hacer: deshacer });
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { quitar(clave); return; }
    setSaliendo(s => (s.includes(clave) ? s : [...s, clave]));
    window.setTimeout(() => { quitar(clave); setSaliendo(s => s.filter(x => x !== clave)); }, 180);
  };
  // Mejora 9: vaciar el carrito de una vez, también con «Deshacer»
  const vaciarTodo = () => {
    const antes = Object.fromEntries(lineas.map(l => [l.clave, l.cantidad]));
    vaciar();
    avisar("Vaciaste el carrito", { texto: "Deshacer", hacer: () => { reponer(antes); avisar("Volviste a poner tus productos"); } });
  };
  // Mejora 10: copiar el pedido (para pegarlo en WhatsApp Web en otro equipo, o en un correo)
  const [copiado, setCopiado] = useState(0);
  const copiarPedido = async () => {
    try { await navigator.clipboard.writeText(mensaje); setCopiado(n => n + 1); window.setTimeout(() => setCopiado(0), 2200); }
    catch { avisar("No se pudo copiar el pedido en este navegador."); }
  };
  // Idea 38: enlace con los productos del carrito (sin datos personales: ni nombre ni dirección)
  const compartirCarrito = async () => {
    const url = enlaceCarrito(lineas);
    if (navigator.share) { navigator.share({ title: `Carrito de ${CONFIG.nombre}`, url }).catch(() => {}); return; }
    try { await navigator.clipboard.writeText(url); avisar("Copiamos el enlace de tu carrito"); } catch { avisar(url); }
  };
  // Mejora 11: la cotización solo se imprime con su botón. Antes, imprimir cualquier página con productos en el carrito
  // (Ctrl+P) sacaba la cotización en vez de la página
  const imprimirCotizacion = () => {
    const raiz = document.documentElement;
    raiz.classList.add("imprimir-cotizacion");
    const quitarClase = () => { raiz.classList.remove("imprimir-cotizacion"); window.removeEventListener("afterprint", quitarClase); };
    window.addEventListener("afterprint", quitarClase);
    window.print();
    window.setTimeout(quitarClase, 1500);
  };

  // Cuando el pedido llega al envío gratis, «Gratis» da un salto y el aviso cambia. Si pasa con el carrito cerrado
  // (al agregar desde un producto), se celebra al abrirlo
  const envioAntes = useRef(envio);
  const porCelebrar = useRef(false);
  const [festejo, setFestejo] = useState(0);
  useEffect(() => {
    if (envioAntes.current > 0 && envio === 0 && subtotal > 0) porCelebrar.current = true;
    if (envio > 0) porCelebrar.current = false;
    envioAntes.current = envio;
    if (porCelebrar.current && carritoAbierto) { porCelebrar.current = false; setFestejo(n => n + 1); }
  }, [envio, subtotal, carritoAbierto]);

  // El producto que se agregó con el carrito cerrado se resalta al abrirlo: un fondo verde que se desvanece.
  // Si quedó abajo en la lista, la lista baja hasta él
  // Todo esto se ajusta al dibujar, comparando con lo que había antes (sin efectos que vuelvan a dibujar el carrito):
  //  · cambió el carrito: se quita la pantalla de «listo» y, si está cerrado, se anota el producto que llegó o subió
  //  · se abrió: cuenta la apertura (el ✓ de la guía se dibuja en cada una) y resalta lo anotado
  //  · se cerró: se quita la pantalla de «listo»
  const [cantidades, setCantidades] = useState<Record<string, number>>(() => Object.fromEntries(lineas.map(l => [l.clave, l.cantidad])));
  const [porResaltar, setPorResaltar] = useState<string | null>(null);
  const [resaltada, setResaltada] = useState<{ clave: string; vez: number } | null>(null);
  const [aperturas, setAperturas] = useState(0);
  const [lineasAntes, setLineasAntes] = useState(lineas);
  if (lineasAntes !== lineas) {
    setLineasAntes(lineas);
    if (!carritoAbierto) {
      const nueva = lineas.find(l => l.cantidad > (cantidades[l.clave] ?? 0));
      if (nueva) setPorResaltar(nueva.clave);
    }
    setCantidades(Object.fromEntries(lineas.map(l => [l.clave, l.cantidad])));
  }
  const [abiertoAntes, setAbiertoAntes] = useState(carritoAbierto);
  if (abiertoAntes !== carritoAbierto) {
    setAbiertoAntes(carritoAbierto);
    if (!carritoAbierto) setRecibido(null);
    else {
      setAperturas(n => n + 1);
      if (porResaltar) { setResaltada(r => ({ clave: porResaltar, vez: (r?.vez ?? 0) + 1 })); setPorResaltar(null); }
    }
  }
  useEffect(() => {
    if (resaltada) panel.current?.querySelector(`[data-clave="${CSS.escape(resaltada.clave)}"]`)?.scrollIntoView({ block: "nearest" });
  }, [resaltada]);

  // Al escribir en un campo que estaba marcado, se quita su marca y el aviso (se vuelve a validar al enviar)
  const poner = <K extends keyof DatosPedido>(k: K, v: DatosPedido[K]) => {
    setD(x => ({ ...x, [k]: v }));
    if (k === "nombre" || k === "dir" || k === "tel" || k === "correo" || k === "doc" || k === "tipoDoc") {
      const campo = (k === "tipoDoc" ? "doc" : k) as "nombre" | "dir" | "tel" | "correo" | "doc";
      setErrores(e => (e[campo] ? { ...e, [campo]: false, texto: undefined } : e));
    }
  };

  /** conTel: el celular es obligatorio solo para enviar el pedido desde la página (por WhatsApp ya llega con el número) */
  function validar(conTel = false) {
    // 05/12/2026 (usuario): el correo es obligatorio para que al cliente siempre le llegue la confirmación del pedido
    const correo = (d.correo ?? "").trim();
    // 15/12/2026 (usuario): tipo y número de documento obligatorios, para hacer la factura sin volver a pedirlos
    const doc = (d.doc ?? "").trim();
    const e = { nombre: !d.nombre.trim(), tel: conTel && !telefonoValido(d.tel ?? ""), correo: conTel && !correoValido(correo), doc: conTel && !docValido(tipoDoc, doc), dir: !d.dir.trim() };
    const faltan = [e.nombre && "tu nombre", e.tel && "tu celular", e.correo && (correo ? "un correo válido" : "tu correo"), e.doc && (doc ? "un número de documento válido" : "tu número de documento"), e.dir && (nacional ? "la ciudad y la dirección" : "la dirección de entrega")].filter(Boolean) as string[];
    setErrores({ ...e, texto: faltan.length ? `Completa ${lista(faltan)} para enviar el pedido.` : undefined });
    if (faltan.length) setIntento(n => n + 1);
    if (faltan.length) document.getElementById(`${id}-${e.nombre ? "nombre" : e.tel ? "tel" : e.correo ? "correo" : e.doc ? "doc" : "dir"}`)?.focus();
    return !faltan.length;
  }

  // 05/12/2026: envía el pedido al panel de Rocket Fix (sin WhatsApp). El servicio vuelve a calcular los precios
  async function enviarDesdePagina() {
    if (enviando || !validar(true)) return;
    setEnviando(true);
    try {
      const n = await enviarPedidoWeb(cuerpoPedido(lineas, datos, numero, subtotal, total, codigo));
      usado.current = true;
      setRecibido({ numero: n, tel: d.tel ?? "", correo: d.correo?.trim() ?? "" });
      // El pedido ya quedó guardado en el panel: el carrito se vacía (la pantalla de «recibido» queda encima)
      vaciar();
    } catch (e) {
      if (e instanceof PreciosDesactualizados) avisar("Algunos precios cambiaron. Recarga la página para ver el total actualizado.", { texto: "Recargar", hacer: () => location.reload() });
      else avisar("No se pudo enviar el pedido. Revisa tu conexión e inténtalo de nuevo.");
    } finally { setEnviando(false); }
  }

  async function pagarConBold() {
    if (!validar(true)) return;
    const ref = nuevaReferencia();
    // 05/12/2026: el pedido queda guardado (sin descuentos: Bold cobra el precio completo) y, cuando Bold devuelve al
    // cliente a la tienda, se envía solo al panel de Rocket Fix con la referencia y el comprobante (ver App.tsx, RegresoBold)
    // 08/12/2026: el código solo viaja con Bold si es de envío gratis (los de descuento no valen con tarjeta)
    const codigoBold = gratisPorCodigo ? codigo : undefined;
    try { localStorage.setItem(clavePago(ref), JSON.stringify(cuerpoPedido(lineas, { ...datos, pago: `Tarjeta en línea con Bold · referencia ${ref}` }, numero, subtotal, bruto, codigoBold, ref))); } catch { /* sin almacenamiento */ }
    usado.current = true;
    try {
      const detalle = { items: lineas.map(l => ({ id: l.producto.id, opcion: l.indice, cantidad: l.cantidad })), zona: datos.entrega, ...(codigoBold ? { codigo: codigoBold } : {}) };
      // Con Bold no hay descuento: se cobra el precio completo, el mismo que recalcula y firma el Worker de Bold
      const modo = await abrirBold(ref, bruto, `Pedido ${ref} · Total ${dinero(bruto)}`, detalle);
      if (modo === "copiado") avisar(`En Bold escribe el total: ${dinero(bruto)}. Ya lo copiamos para que lo pegues.`);
    } catch (e) {
      if (e instanceof PreciosCambiaron) { avisar("Algunos precios cambiaron. Recarga la página para ver el total actualizado.", { texto: "Recargar", hacer: () => location.reload() }); return; }
      avisar("No se pudo abrir el pago en línea. Elige otra forma de pago y envía tu pedido.");
    }
  }

  const campo = (k: "nombre" | "dir" | "tel" | "correo" | "doc") => `campo ${errores[k] ? "campo-invalido" : ""}${temblor(Boolean(errores[k]), intento)}`;

  // Cada vez que cambia el total, se ilumina en verde un instante
  const [cambiosTotal, setCambiosTotal] = useState({ total, n: 0 });
  if (cambiosTotal.total !== total) setCambiosTotal({ total, n: cambiosTotal.n + 1 });
  const vezTotal = cambiosTotal.total !== total ? cambiosTotal.n + 1 : cambiosTotal.n;

  // El cohete de la barra de envío gratis va en la punta de la barra (0 a 1)
  const avance = gratisPorCodigo ? 1 : Math.min(1, subtotal / meta);

  // Animación 27: si la persona quita el último producto con el carrito abierto, el cohete aterriza en su plataforma
  const [aterrizajes, setAterrizajes] = useState({ hay: lineas.length > 0, n: 0 });
  if (aterrizajes.hay !== lineas.length > 0) setAterrizajes({ hay: lineas.length > 0, n: aterrizajes.n + (lineas.length === 0 && carritoAbierto ? 1 : 0) });
  // Animación 24: al abrir el carrito, sus productos entran uno tras otro
  const lineasEntran = carritoAbierto && activa(24);
  // Animación 26: cuando el nombre y la dirección ya están escritos, un destello cruza el botón de enviar
  const listo = Boolean(d.nombre.trim() && d.dir.trim());

  // Notas antes de enviar: que el pedido no es un pago, el derecho de retracto (arts. 46 y 50, Ley 1480) y la política de datos.
  // Se muestran en uno de dos lugares según el alto de la pantalla (ver más abajo)
  const notas = (
    <>
      <p className="text-center text-xs leading-relaxed text-tinta-3">
        Enviar el pedido no es un pago: te contactamos a tu celular para confirmar el total, el pago y la entrega.
        {/* Idea 47: quién procesa el pago en línea */}
        {boldActivo() && " Si eliges pagar en línea con Bold (tarjeta, cuotas o PSE), el pago lo procesa Bold en su propia ventana y la tienda no ve los datos de tu tarjeta. Pagando con tarjeta no aplican los códigos de descuento."}
      </p>
      <p className="mt-1.5 text-center text-xs leading-relaxed text-tinta-3">
        Tienes <a href={hrefDe("cambios-y-devoluciones")} className="enlace">derecho de retracto</a> por 5 días hábiles desde la entrega. Al enviar el pedido aceptas el <a href={hrefDe("datos-personales")} className="enlace">tratamiento de tus datos</a>.
      </p>
    </>
  );

  // El contenedor mide lo mismo que la pantalla y recorta el panel cerrado: si sobresaliera, Chrome en celular alejaría toda la página
  return (
    <div className={`fixed inset-0 z-50 overflow-hidden ${carritoAbierto ? "" : "pointer-events-none"}`}>
      <div onClick={cerrarCarrito} aria-hidden="true"
        className={`absolute inset-0 bg-marca-noche/40 transition-opacity duration-300 ${carritoAbierto ? "opacity-100" : "opacity-0"}`} />
      <div ref={panel} role="dialog" aria-modal="true" aria-labelledby={`${id}-titulo`}
        className={`absolute inset-y-0 right-0 flex w-full max-w-[440px] flex-col overflow-hidden bg-superficie shadow-flota transition-transform duration-300 ease-cajon ${carritoAbierto ? "translate-x-0" : "translate-x-full"}`}>
        {/* div y no header: un <header> aquí contaba como una segunda cabecera de la página (revisión de accesibilidad) */}
        <div className="flex items-center justify-between border-b border-linea px-5 py-4">
          <h2 id={`${id}-titulo`} className="font-display text-[26px] font-extrabold tracking-tight">Tu pedido{unidades > 0 && <span className="ml-1.5 align-middle text-sm font-semibold text-tinta-3">({unidades} {unidades === 1 ? "producto" : "productos"})</span>}</h2>
          <button ref={cerrar} type="button" onClick={cerrarCarrito} aria-label="Cerrar carrito" className="cerrar-gira presionable -my-1 -mr-2 flex h-11 w-11 items-center justify-center rounded text-tinta-2 hover:bg-fondo hover:text-tinta"><IconoCerrar /></button>
        </div>

        {lineas.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 px-8 text-center">
            {/* El cohete del logo flota suave sobre su plataforma, esperando el primer producto */}
            <span aria-hidden="true" className="mb-1 flex flex-col items-center">
              <span key={aterrizajes.n} className={aterrizajes.n && activa(27) ? "cohete-aterriza" : undefined}>
                <span className="block motion-safe:animate-flotar"><Cohete className="h-14 w-14 text-marca" /></span>
              </span>
              <span className="mt-2.5 h-[3px] w-16 rounded-full bg-linea-fuerte" />
            </span>
            <p className="text-lg font-semibold">Tu carrito está vacío</p>
            <p className="text-sm text-tinta-2">Agrega celulares, computadores o accesorios y aquí armamos tu pedido.</p>
            <button type="button" onClick={cerrarCarrito} className="btn btn-borde mt-2">Seguir viendo productos</button>
            {/* Idea 20: tres de los más vendidos para empezar */}
            <Sugerencias />
          </div>
        ) : (
          <>
            {/* La guía de pasos va dentro de lo que se desliza: en un celular, con la guía y el pie fijos, al formulario
                le quedaban unos 100 px de alto y había que llenarlo por una rendija */}
            <div className="flex-1 overflow-y-auto overscroll-contain">
              <GuiaPasos vez={aperturas} />
              <ul className="divide-y divide-linea px-5">
                {lineas.map(({ producto: p, opcion: o, clave, cantidad }, k) => {
                  const nombre = nombreItem(p, o.nombre);
                  const tope = p.stock != null && cantidad >= p.stock;
                  return (
                    <li key={clave} data-clave={clave} style={{ "--i": Math.min(k, 6) } as React.CSSProperties}
                      className={`relative isolate grid grid-cols-[80px_1fr] gap-3.5 py-4 transition-[opacity,transform] duration-[180ms] ease-salida ${saliendo.includes(clave) ? "pointer-events-none translate-x-3 opacity-0" : ""}${lineasEntran ? " linea-entra" : ""}`}>
                      {/* El último producto agregado: fondo verde claro que se desvanece al abrir el carrito */}
                      {resaltada?.clave === clave && <span key={resaltada.vez} aria-hidden="true" className="absolute inset-y-0 -left-5 -right-5 -z-10 bg-marca-suave opacity-0 motion-safe:animate-desvanecer" />}
                      <a href={hrefProducto(p.id)} className="escenario h-20 w-20 rounded-xl bg-white p-1.5 ring-1 ring-inset ring-linea" tabIndex={-1} aria-hidden="true"><FotoProducto producto={p} alt="" tamanos="80px" /></a>
                      <div className="min-w-0">
                        <a href={hrefProducto(p.id)} title={nombre} className="line-clamp-2 text-[14.5px] font-semibold leading-snug hover:text-marca">{nombre}</a>
                        <p className="mt-0.5 text-xs text-tinta-2">{dinero(o.precio)} c/u</p>
                        {/* Con montos grandes o en pantallas angostas, el total baja a su propio renglón (antes se salía de la pantalla) */}
                        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
                          <div className="inline-flex items-center rounded border border-linea-fuerte" role="group" aria-label={`Cantidad de ${nombre}`}>
                            <button type="button" onClick={() => (cantidad === 1 ? sacar(clave) : cambiar(clave, -1))} aria-label="Quitar una unidad" className="presionable h-11 w-11 text-lg leading-none hover:bg-fondo">−</button>
                            <Cantidad valor={cantidad} vivo={carritoAbierto} />
                            <button type="button" onClick={() => cambiar(clave, 1)} disabled={tope} aria-label="Agregar una unidad" className="presionable h-11 w-11 text-lg leading-none hover:bg-fondo disabled:opacity-40">+</button>
                          </div>
                          <button type="button" onClick={() => sacar(clave)} className="min-h-[44px] px-1 text-[13px] font-semibold text-tinta-2 underline-offset-2 hover:text-red-700 hover:underline">Quitar</button>
                          <span className="ml-auto whitespace-nowrap font-semibold tabular-nums">{dinero(o.precio * cantidad)}</span>
                        </div>
                        {/* Mejora 12: si ya llegó al máximo disponible, se dice (antes el + solo se apagaba, sin explicar por qué) */}
                        {tope && <p className="mt-1 text-xs text-tinta-2">Es todo lo que hay disponible de este producto.</p>}
                      </div>
                    </li>
                  );
                })}
              </ul>
              <div className="flex justify-end px-5 pb-2">
                <button type="button" onClick={vaciarTodo} className="min-h-[40px] px-1 text-[13px] font-semibold text-tinta-2 underline-offset-2 hover:text-red-700 hover:underline">Vaciar carrito</button>
              </div>

              <form className="grid gap-4 border-t border-linea bg-fondo px-5 py-5" noValidate onSubmit={e => e.preventDefault()}>
                <div>
                  <label htmlFor={`${id}-nombre`} className="rotulo">Tu nombre</label>
                  <input id={`${id}-nombre`} name="nombre" className={campo("nombre")} autoComplete="name" autoCapitalize="words" enterKeyHint="next" placeholder="Nombre y apellido" value={d.nombre}
                    aria-required="true" aria-invalid={errores.nombre || undefined} aria-describedby={errores.nombre ? `${id}-error` : undefined} onChange={e => poner("nombre", e.target.value)} />
                </div>
                <div>
                  <label htmlFor={`${id}-tel`} className="rotulo">Tu celular (WhatsApp)</label>
                  <input id={`${id}-tel`} name="celular" type="tel" inputMode="tel" className={campo("tel")} autoComplete="tel-national" enterKeyHint="next" placeholder="300 123 4567" value={d.tel ?? ""}
                    aria-invalid={errores.tel || undefined} aria-describedby={[errores.tel && `${id}-error`, `${id}-tel-ayuda`].filter(Boolean).join(" ")} onChange={e => poner("tel", e.target.value)} />
                  <p id={`${id}-tel-ayuda`} className="mt-1.5 text-xs text-tinta-2">Te escribimos a este número para confirmar tu pedido.</p>
                </div>
                {/* 05/12/2026 (usuario): correo obligatorio; ahí le llega al cliente la confirmación con el resumen del pedido */}
                <div>
                  <label htmlFor={`${id}-correo`} className="rotulo">Tu correo</label>
                  <input id={`${id}-correo`} name="correo" type="email" inputMode="email" className={campo("correo")} autoComplete="email" autoCapitalize="none" spellCheck={false} enterKeyHint="next" placeholder="tucorreo@ejemplo.com" value={d.correo ?? ""}
                    aria-required="true" aria-invalid={errores.correo || undefined} aria-describedby={[errores.correo && `${id}-error`, `${id}-correo-ayuda`].filter(Boolean).join(" ")} onChange={e => poner("correo", e.target.value)} />
                  <p id={`${id}-correo-ayuda`} className="mt-1.5 text-xs text-tinta-2">Te enviamos ahí la confirmación con el resumen de tu pedido.</p>
                </div>
                {/* 15/12/2026 (usuario): tipo y número de documento obligatorios, para la factura */}
                <fieldset>
                  <legend className="rotulo">Tu documento</legend>
                  {/* Uno debajo del otro: lado a lado, en celular «Cédula de ciudadanía» se cortaba */}
                  <div className="grid gap-2">
                    <select id={`${id}-tipodoc`} name="tipo-documento" className="campo" aria-label="Tipo de documento" value={tipoDoc} onChange={e => poner("tipoDoc", e.target.value)}>
                      {TIPOS_DOC.map(t => <option key={t}>{t}</option>)}
                    </select>
                    <input id={`${id}-doc`} name="documento" className={campo("doc")} inputMode={tipoDoc === "Pasaporte" || tipoDoc === "Cédula de extranjería" ? "text" : "numeric"} autoComplete="off" autoCapitalize="characters" spellCheck={false} enterKeyHint="next"
                      placeholder="Número de documento" value={d.doc ?? ""} aria-label="Número de documento" aria-required="true" aria-invalid={errores.doc || undefined}
                      aria-describedby={[errores.doc && `${id}-error`, `${id}-doc-ayuda`].filter(Boolean).join(" ")} onChange={e => poner("doc", e.target.value)} />
                  </div>
                  <p id={`${id}-doc-ayuda`} className="mt-1.5 text-xs text-tinta-2">Lo necesitamos para hacer tu factura.</p>
                </fieldset>
                <fieldset>
                  <legend className="rotulo">Entrega</legend>                  <OpcionesEntrega zona={zona} nombre={`${id}-entrega`} elegir={v => poner("entrega", v)} />
                </fieldset>
                <div>
                  <label htmlFor={`${id}-dir`} className="rotulo">{nacional ? "Ciudad, dirección y barrio" : "Dirección y barrio"}</label>
                  <input id={`${id}-dir`} name="direccion" className={campo("dir")} autoComplete="street-address" enterKeyHint="next" value={d.dir} aria-required="true"
                    placeholder={nacional ? "Ciudad, calle, número y barrio" : "Calle, número y barrio"}
                    aria-invalid={errores.dir || undefined} aria-describedby={[errores.dir && `${id}-error`, `${id}-dir-ayuda`].filter(Boolean).join(" ")} onChange={e => poner("dir", e.target.value)} />
                  <p id={`${id}-dir-ayuda`} className="mt-1.5 text-xs text-tinta-2">{nacional ? CONFIG.envio : CONFIG.domicilio} {reglaEnvio(zona)}</p>
                </div>
                {/* Idea 34: en Bogotá, a qué hora prefiere recibirlo (se confirma por WhatsApp) */}
                {!nacional && (
                  <div>
                    <label htmlFor={`${id}-franja`} className="rotulo">Prefieres recibirlo <span className="opcional">(opcional)</span></label>
                    <select id={`${id}-franja`} name="franja" className="campo" value={d.franja ?? ""} onChange={e => poner("franja", e.target.value)}>
                      <option value="">Sin preferencia</option>
                      {FRANJAS.map(f => <option key={f} value={f}>En la {f.toLowerCase()}</option>)}
                    </select>
                  </div>
                )}
                <div>
                  <label htmlFor={`${id}-pago`} className="rotulo">Cómo vas a pagar</label>
                  <select id={`${id}-pago`} name="pago" className="campo" value={pago} onChange={e => poner("pago", e.target.value)}>
                    {pagos.map(p => <option key={p}>{p}</option>)}
                  </select>
                  {!nacional && sinContraEntrega && (
                    <p className="mt-1.5 text-xs text-tinta-2">El pago contra entrega es para pedidos de hasta {dinero(CONFIG.contraEntregaHasta)}. Para este pedido, el pago es anticipado.</p>
                  )}
                  {/* 05/12/2026: ya no hay 5 % automático por efectivo o transferencia; solo códigos (que no valen con tarjeta) */}
                  {!conDescuento && <p className="mt-1.5 text-xs text-tinta-2">Con tarjeta no aplican los códigos de descuento (los de envío gratis sí).</p>}
                </div>
                {/* 26/11/2026: códigos de descuento (data/codigos.json); solo valen pagando en efectivo o transferencia */}
                <div>
                  <label htmlFor={`${id}-codigo`} className="rotulo">Código de descuento <span className="opcional">(opcional)</span></label>
                  {revision?.ok ? (
                    <div className="flex items-center justify-between gap-3 rounded border border-marca/40 bg-marca-suave px-3 py-2.5 text-sm">
                      <span className="min-w-0"><strong className="font-semibold">{revision.codigo.codigo.toUpperCase()}</strong>{revision.codigo.envioGratis ? <> aplicado: envío gratis</> : conDescuento ? <> aplicado: {dinero(totales.descuentoCodigo)} menos</> : <> guardado. Aplica pagando en efectivo o transferencia.</>}</span>
                      <button type="button" onClick={quitarCodigo} className="shrink-0 text-[13px] font-semibold text-tinta-2 underline-offset-2 hover:text-red-700 hover:underline">Quitar</button>
                    </div>
                  ) : (
                    <>
                      <div className="flex gap-2">
                        <input id={`${id}-codigo`} name="codigo" className={`campo min-w-0 flex-1 uppercase${errorCodigo ? " campo-invalido" : ""}`} autoComplete="off" autoCapitalize="characters" spellCheck={false} enterKeyHint="go"
                          placeholder="Escribe tu código" value={escrito} aria-invalid={errorCodigo ? true : undefined} aria-describedby={errorCodigo ? `${id}-codigo-error` : undefined}
                          onChange={e => { setEscrito(e.target.value); if (errorCodigo) setErrorCodigo(""); }}
                          onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); aplicarCodigo(); } }} />
                        <button type="button" onClick={aplicarCodigo} className="btn btn-borde shrink-0">Aplicar</button>
                      </div>
                      {errorCodigo && <p id={`${id}-codigo-error`} className="mt-1.5 text-xs font-semibold text-red-700" role="alert">{errorCodigo}</p>}
                      {codigo && !revision?.ok && revision && <p className="mt-1.5 text-xs text-tinta-2">{revision.motivo}</p>}
                    </>
                  )}
                </div>
                <div>
                  <label htmlFor={`${id}-nota`} className="rotulo">Nota <span className="opcional">(opcional)</span></label>
                  <input id={`${id}-nota`} name="nota" autoComplete="off" enterKeyHint="done" className="campo" placeholder="Color, si necesitas factura u otra indicación" value={d.nota} onChange={e => poner("nota", e.target.value)} />
                </div>
                <div className="flex flex-wrap gap-2">
                  {/* Idea 22: la cotización en una hoja para imprimir o guardar en PDF (con los productos, el envío y el total) */}
                  <button type="button" onClick={imprimirCotizacion} className="btn btn-borde btn-sm"><IconoImprimir className="h-4 w-4" />Imprimir o guardar cotización en PDF</button>
                  <button type="button" onClick={copiarPedido} className="btn btn-borde btn-sm" aria-live="polite">
                    {copiado ? <><IconoCheck key={copiado} className="dibujar h-4 w-4 text-marca" />Pedido copiado</> : "Copiar el pedido"}
                  </button>
                  <button type="button" onClick={compartirCarrito} className="btn btn-borde btn-sm">Compartir este carrito</button>
                </div>
              </form>
              {/* En celular las notas van aquí, al final del formulario, y el pie fijo queda solo con el total y los botones */}
              <div className="bg-fondo px-5 pb-5 sm:[@media(min-height:780px)]:hidden">{notas}</div>
            </div>

            <footer className="border-t border-linea px-5 pb-[calc(1rem+env(safe-area-inset-bottom,0px))] pt-4">
              <dl className="grid gap-1 text-sm">
                <div className="flex justify-between"><dt className="text-tinta-2">Productos</dt><dd>{dinero(subtotal)}</dd></div>
                {descuentos.map(x => (
                  <div key={x.texto} className="flex justify-between gap-3"><dt className="text-tinta-2">{x.texto}</dt><dd className="whitespace-nowrap font-semibold text-marca">-{dinero(x.valor)}</dd></div>
                ))}
                <div className="flex justify-between"><dt className="text-tinta-2">{nacional ? "Envío a otra ciudad" : "Envío en Bogotá"}</dt>
                  {/* La clave vuelve a montar «Gratis» en cada festejo para que el salto se repita */}
                  <dd key={envio ? "pago" : `gratis-${festejo}`} className={envio ? "" : `origin-right font-semibold text-marca ${festejo ? "motion-safe:animate-latido motion-safe:[animation-delay:200ms]" : ""}`}>{envio ? dinero(envio) : "Gratis"}</dd></div>
              </dl>
              <div className="mt-2">
                <p key={envio ? "falta" : `gratis-${festejo}`} className={`text-xs ${envio ? "text-tinta-2" : "font-semibold text-marca motion-safe:animate-entrar"}`}>{envio ? `Te faltan ${dinero(meta - subtotal)} para el envío gratis ${nacional ? "a otra ciudad" : "en Bogotá"}.` : `¡Tu pedido tiene envío gratis ${nacional ? "a tu ciudad" : "en Bogotá"}${gratisPorCodigo ? " con tu código" : ""}!`}</p>
                <div className="relative mt-2.5" aria-hidden="true">
                  <div className="h-1.5 overflow-hidden rounded-full bg-fondo">
                    {/* Se mueve con scaleX (no con el ancho), que no obliga a recalcular la página */}
                    <div className="h-full origin-left bg-marca transition-transform duration-300 ease-salida" style={{ transform: `scaleX(${avance})` }} />
                  </div>
                  {/* Un cohete pequeño va en la punta de la barra. Se ubica con left (no con una capa corrida con transform, que
                      se salía del panel y lo dejaba correrse de lado). Recorre la barra de borde a borde: a cualquier avance cubre la punta
                      de la parte llena sin salirse por los lados. Al llegar al envío gratis da un salto (la clave lo repite) */}
                  <div className="pointer-events-none absolute top-1/2 h-0 w-0 transition-[left] duration-300 ease-salida" style={{ left: `calc(${avance} * (100% - 1.5rem))` }}>
                    <span className="absolute left-0 top-0 block -translate-y-1/2">
                      <span key={festejo} className={`flex h-6 w-6 items-center justify-center rounded-full transition-colors duration-300 ${envio ? "bg-superficie text-marca ring-1 ring-linea-fuerte" : "bg-marca text-white"} ${festejo ? "motion-safe:animate-brinco" : ""}`}>
                        <Cohete className="h-4 w-4 rotate-90" />
                      </span>
                    </span>
                  </div>
                </div>
              </div>
              <div className="mt-3 flex items-baseline justify-between border-t border-linea pt-3">
                <span className="font-display text-lg font-extrabold">Total</span>
                {/* La clave cambia con el total: así se ilumina en verde cada vez que cambia */}
                <strong key={vezTotal} className={`font-display text-[28px] tracking-tight tabular-nums ${vezTotal ? "motion-safe:animate-resaltar" : ""}`}><Pesos valor={total} /></strong>
              </div>
              {errores.texto && <p id={`${id}-error`} className="alerta mt-2" role="alert">{errores.texto}</p>}
              {/* «Enviar pedido» (al panel) es el camino principal: al contactar al cliente se confirman el total y la entrega antes de cobrar */}
              <div className="mt-3 grid gap-2">
                {/* 26/11/2026: el pago con Bold solo aparece si eligen «tarjeta en línea con Bold» (sin descuento). Con efectivo o
                    transferencia no se puede pagar con tarjeta: el pedido va por WhatsApp con el descuento */}
                {conBold && (
                  <button type="button" onClick={pagarConBold} className="btn btn-marca w-full"><IconoTarjeta />Pagar {dinero(bruto)} con Bold</button>
                )}
                {/* 24/12/2026: con qué se puede pagar en Bold, a la vista justo antes de pagar */}
                {conBold && <LogosPago className="justify-center" />}
                {/* 05/12/2026 (usuario): los pedidos llegan solo por la página al panel de Rocket Fix; sin WhatsApp */}
                {!conBold && (
                  <button type="button" onClick={enviarDesdePagina} disabled={enviando} aria-busy={enviando || undefined} className={`btn btn-marca barrido w-full${listo ? " barrido-enviar" : ""}`}>
                    <Cohete className="h-5 w-5" />{enviando ? "Enviando tu pedido…" : "Enviar pedido"}
                  </button>
                )}
              </div>
              {/* En pantallas anchas y altas (computador, tablet) las notas siguen bajo los botones */}
              <div className="mt-2 hidden sm:[@media(min-height:780px)]:block">{notas}</div>
            </footer>
            <Cotizacion lineas={lineas} subtotal={subtotal} envio={envio} total={total} descuentos={descuentos} entrega={nacional ? "Envío a otra ciudad" : "Envío en Bogotá"} />
          </>
        )}
        {/* Va fuera de la lista: al enviar el pedido desde la página el carrito se vacía y esta pantalla queda encima */}
        {recibido && <Recibido numero={recibido.numero} tel={recibido.tel} correo={recibido.correo} seguir={cerrarCarrito} />}
      </div>
    </div>
  );
}
