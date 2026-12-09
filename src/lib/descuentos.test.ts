/* 26/11/2026: códigos de descuento sin tarjeta. 05/12/2026: sin el 5 % automático; el 5 % es el código ROCKETFIX5 */
import { describe, expect, it } from "vitest";
import { CONFIG } from "../data/catalogo";
import { PAGO_BOLD, calcularTotales, envioConCodigo, envioGratisPorCodigo, pagoConDescuento, revisarCodigo, type Codigo } from "./descuentos";

describe("sin descuento automático (05/12/2026)", () => {
  it("pagando en efectivo o transferencia ya no hay 5 % automático", () => {
    const t = calcularTotales(1_234_567, 15_000, "Transferencia bancaria");
    expect(t.descuentoPago).toBe(0);
    expect(t.total).toBe(1_234_567 + 15_000);
  });
  it("los códigos valen con efectivo, Bre-B, Daviplata y transferencia", () => {
    for (const p of [...CONFIG.pagos.bogota, ...CONFIG.pagos.nacional].filter(p => !/tarjeta/i.test(p))) expect(pagoConDescuento(p)).toBe(true);
  });
  it("con tarjeta contra entrega o con Bold no valen los códigos", () => {
    for (const p of CONFIG.pagos.bogota.filter(p => /tarjeta/i.test(p))) expect(pagoConDescuento(p)).toBe(false);
    expect(pagoConDescuento(PAGO_BOLD)).toBe(false);
    expect(calcularTotales(1_000_000, 0, PAGO_BOLD, "ROCKETFIX5")).toEqual({ descuentoCodigo: 0, descuentoPago: 0, total: 1_000_000 });
  });
});

describe("código ROCKETFIX5", () => {
  it("da el 5 % de los productos (no del envío), con o sin mayúsculas", () => {
    const t = calcularTotales(1_234_567, 15_000, "Transferencia bancaria", "rocketfix5");
    expect(t.codigo).toBe("ROCKETFIX5");
    expect(t.descuentoCodigo).toBe(61_700);
    expect(t.total).toBe(1_234_567 - 61_700 + 15_000);
  });
});

describe("código de envío gratis RFENVIOGRATIS (08/12/2026)", () => {
  it("deja el envío en $0 aunque el pedido no llegue al monto del envío gratis", () => {
    expect(envioConCodigo(15_000, "rfenviogratis", 12_000)).toBe(0);
    expect(envioConCodigo(40_000, " RFENVIOGRATIS ", 12_000)).toBe(0);
  });
  it("vale también con Bold y no descuenta nada de los productos", () => {
    expect(envioGratisPorCodigo("RFENVIOGRATIS", 12_000)).toBe(true);
    expect(calcularTotales(12_000, 0, PAGO_BOLD, "RFENVIOGRATIS").total).toBe(12_000);
    expect(calcularTotales(12_000, 0, "Transferencia bancaria", "RFENVIOGRATIS")).toMatchObject({ descuentoCodigo: 0, total: 12_000 });
  });
  it("sin código o con otro código el envío se cobra", () => {
    expect(envioConCodigo(15_000, undefined, 12_000)).toBe(15_000);
    expect(envioConCodigo(15_000, "ROCKETFIX5", 12_000)).toBe(15_000);
  });
});

describe("códigos de descuento", () => {
  const lista: Codigo[] = [
    { codigo: "BIENVENIDO", porcentaje: 10, minimo: 300_000, hasta: "2026-12-31" },
    { codigo: "MENOS50", valor: 50_000, desde: "2026-12-01" },
  ];
  const hoy = new Date(2026, 10, 26);
  it("acepta el código sin importar mayúsculas ni espacios", () => {
    expect(revisarCodigo(" bienvenido ", 500_000, hoy, lista)).toMatchObject({ ok: true, monto: 50_000 });
  });
  it("rechaza códigos que no existen, fuera de fecha o por debajo del mínimo", () => {
    expect(revisarCodigo("OTRO", 500_000, hoy, lista).ok).toBe(false);
    expect(revisarCodigo("MENOS50", 500_000, hoy, lista).ok).toBe(false);
    expect(revisarCodigo("BIENVENIDO", 200_000, hoy, lista).ok).toBe(false);
    expect(revisarCodigo("BIENVENIDO", 500_000, new Date(2027, 0, 1), lista).ok).toBe(false);
  });
  it("un valor fijo nunca deja el pedido en negativo", () => {
    expect(revisarCodigo("MENOS50", 30_000, new Date(2026, 11, 5), lista)).toMatchObject({ ok: true, monto: 30_000 });
  });
  it("un código que no está publicado no sirve", () => {
    expect(revisarCodigo("BIENVENIDO", 500_000).ok).toBe(false);
  });
});
