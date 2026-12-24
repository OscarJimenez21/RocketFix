/* 24/12/2026: fila corta con los logos de las tarjetas y PSE que se pagan en línea con Bold, junto a los botones de compra
   (página de producto y carrito). Salen de pagos.json, los mismos del pie: si se agrega o quita uno allá, cambia aquí.
   Decorativos con texto alternativo: el lector de pantalla los lee como «Pagas con Visa, Mastercard…» */
import { PAGOS } from "../data/catalogo";
import { recurso } from "../lib/formato";

const EN_LINEA = ["Visa", "Mastercard", "American Express", "Crédito Fácil Codensa", "PSE"];

export function LogosPago({ className = "" }: { className?: string }) {
  const formas = EN_LINEA.map(n => PAGOS.lista.find(f => f.nombre === n)).filter((f): f is NonNullable<typeof f> => Boolean(f?.archivo));
  if (!formas.length) return null;
  return (
    <div className={`flex flex-wrap items-center gap-1.5 ${className}`}>
      <span className="mr-0.5 text-[12.5px] font-semibold text-tinta-3">Pagas con</span>
      <ul aria-label={`Pagas en línea con ${formas.map(f => f.nombre).join(", ")}`} className="flex flex-wrap items-center gap-1.5">
        {formas.map(f => (
          <li key={f.nombre} className="claro-siempre flex h-7 w-[46px] items-center justify-center rounded-[5px] border border-linea bg-white px-1">
            <img src={recurso(f.archivo ?? "")} alt={f.alt ?? f.nombre} loading="lazy" decoding="async" className="max-h-[18px] w-auto max-w-full object-contain" />
          </li>
        ))}
      </ul>
    </div>
  );
}
