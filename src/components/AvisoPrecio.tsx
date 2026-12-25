/* 25/12/2026: «Avísame si baja de precio» (o «cuando tenga precio», en los de «Preguntar disponibilidad»), como en las
   tiendas grandes. El cliente deja su correo; le llega un correo para confirmar y, cuando el precio publicado baja, un
   correo con el precio nuevo (ver lib/alertasPrecio.ts). */
import { useEffect, useId, useRef, useState } from "react";
import { alertasActivas, pedirAviso } from "../lib/alertasPrecio";
import { dinero } from "../lib/formato";
import { correoValido } from "../lib/pedidoWeb";
import { hrefDe } from "../lib/rutas";
import { IconoCampana } from "./Iconos";

export function AvisoPrecio({ producto, precio, className = "" }: { producto: string; precio: number | null; className?: string }) {
  const id = useId();
  const [abierto, setAbierto] = useState(false);
  const [correo, setCorreo] = useState("");
  const [estado, setEstado] = useState<"" | "enviando" | "listo">("");
  const [error, setError] = useState("");
  // Al tocar el botón, el cursor queda en la casilla del correo (lo pidió la persona; no al abrir la página)
  const campo = useRef<HTMLInputElement>(null);
  useEffect(() => { if (abierto) campo.current?.focus({ preventScroll: true }); }, [abierto]);
  if (!alertasActivas()) return null;
  const conPrecio = precio != null && precio > 0;
  const titulo = conPrecio ? "Avísame si baja de precio" : "Avísame cuando tenga precio";

  if (estado === "listo") {
    return (
      <p role="status" className={`rounded-xl bg-marca-suave px-3.5 py-2.5 text-sm text-tinta ${className}`}>
        <strong>Revisa tu correo.</strong> Te enviamos un enlace para activar el aviso (si no lo ves, mira en spam o promociones).
      </p>
    );
  }
  if (!abierto) {
    return (
      <button type="button" onClick={() => setAbierto(true)} aria-expanded="false"
        className={`inline-flex min-h-[44px] items-center gap-2 text-sm font-semibold text-tinta-2 underline-offset-2 hover:text-marca hover:underline ${className}`}>
        <IconoCampana className="h-[18px] w-[18px] text-marca" />{titulo}
      </button>
    );
  }
  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!correoValido(correo)) { setError("Escribe un correo válido."); return; }
    setError(""); setEstado("enviando");
    try { await pedirAviso(producto, correo); setEstado("listo"); }
    catch (x) { setEstado(""); setError(x instanceof Error && x.message && !/^Error \d/.test(x.message) ? x.message : "No pudimos crear el aviso. Inténtalo otra vez en un momento."); }
  };
  return (
    <form onSubmit={e => void enviar(e)} noValidate className={`rounded-xl border border-linea bg-fondo p-3.5 ${className}`}>
      <label htmlFor={`${id}-correo`} className="flex items-center gap-2 text-sm font-semibold text-tinta">
        <IconoCampana className="h-[18px] w-[18px] text-marca" />{titulo}
      </label>
      <div className="mt-2.5 flex gap-2">
        <input ref={campo} id={`${id}-correo`} type="email" inputMode="email" autoComplete="email" enterKeyHint="send" required
          value={correo} onChange={e => { setCorreo(e.target.value); if (error) setError(""); }} placeholder="tu@correo.com"
          aria-invalid={error ? true : undefined} aria-describedby={`${id}-ayuda${error ? ` ${id}-error` : ""}`}
          className={`campo min-w-0 flex-1 ${error ? "campo-invalido" : ""}`} />
        <button type="submit" disabled={estado === "enviando"} className="btn btn-marca shrink-0 px-4">{estado === "enviando" ? "Enviando…" : "Avisarme"}</button>
      </div>
      {error && <p id={`${id}-error`} role="alert" className="mt-2 text-[13px] font-semibold text-red-800">{error}</p>}
      <p id={`${id}-ayuda`} className="mt-2 text-xs leading-relaxed text-tinta-3">
        {conPrecio ? `Te escribimos una sola vez cuando el precio publicado baje de ${dinero(precio)}.` : "Te escribimos una sola vez cuando tenga precio en la tienda."}{" "}
        Primero te llega un correo para confirmarlo. Usamos tu correo solo para este aviso (<a href={hrefDe("datos-personales")} className="enlace">tratamiento de datos</a>).
      </p>
    </form>
  );
}
