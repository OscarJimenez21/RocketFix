/* 25/12/2026 (velocidad): el panel del carrito (con su formulario, totales y pago) se baja aparte, en los ratos libres del
   navegador unos segundos después de abrir la tienda, o de una vez si la persona abre el carrito antes. Así el programa
   que baja todo el que entra pesa menos.
   Los avisos al abrir la tienda (carrito compartido por enlace o productos que quedaron de otra visita) sí van aquí, porque
   deben salir aunque el panel todavía no haya llegado. */
import { lazy, Suspense, useEffect, useState } from "react";
import { useTienda } from "../estado/TiendaContext";
import { leerCarritoCompartido } from "../lib/carritoCompartido";
import { conReintento } from "../lib/carga";

const cargarPanel = conReintento(() => import("./Carrito"));
const Panel = lazy(() => cargarPanel().then(m => ({ default: m.Carrito })));

/** Los avisos al abrir la tienda (carrito compartido o carrito guardado) salen una sola vez */
let avisoInicial = false;

function AvisosIniciales() {
  const { unidades, abrirCarrito, reponer, avisar } = useTienda();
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
  return null;
}

export function CarritoDiferido() {
  const { carritoAbierto } = useTienda();
  const [listo, setListo] = useState(false);
  // En reposo: el panel se monta cerrado, para que la primera vez que se abra ya se deslice como siempre
  useEffect(() => {
    const ocioso = (window as Window & { requestIdleCallback?: (f: () => void, o?: { timeout: number }) => number }).requestIdleCallback;
    const t = window.setTimeout(() => (ocioso ? ocioso(() => setListo(true), { timeout: 3000 }) : setListo(true)), 2500);
    return () => window.clearTimeout(t);
  }, []);
  const montar = listo || carritoAbierto;
  return (
    <>
      <AvisosIniciales />
      {montar && <Suspense fallback={null}><Panel /></Suspense>}
    </>
  );
}
