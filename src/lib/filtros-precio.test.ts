/* 01/12/2026: rango de precio «desde – hasta» que escribe la persona en cada sección */
import { describe, expect, it } from "vitest";
import { FILTROS_VACIOS, enRango, filtrosDeUrl, leerPrecio, urlDeFiltros } from "./filtros";

describe("rango de precio", () => {
  it("lee lo que escribe la persona en pesos", () => {
    expect(leerPrecio("$ 1.250.000")).toBe(1_250_000);
    expect(leerPrecio("100000")).toBe(100_000);
    expect(leerPrecio("")).toBeNull();
    expect(leerPrecio("0")).toBeNull();
  });
  it("filtra con mínimo, máximo o ambos (y los toma al revés si vienen cruzados)", () => {
    expect(enRango(500_000, 100_000, 1_000_000)).toBe(true);
    expect(enRango(50_000, 100_000, 1_000_000)).toBe(false);
    expect(enRango(2_000_000, 100_000, 1_000_000)).toBe(false);
    expect(enRango(2_000_000, 1_500_000, null)).toBe(true);
    expect(enRango(2_000_000, null, 1_500_000)).toBe(false);
    expect(enRango(500_000, 1_000_000, 100_000)).toBe(true);
  });
  it("queda en la dirección para compartir la búsqueda", () => {
    const url = urlDeFiltros({ ...FILTROS_VACIOS, piso: 100_000, tope: 1_000_000 });
    expect(url).toBe("?desde=100000&hasta=1000000");
    expect(filtrosDeUrl(url)).toMatchObject({ piso: 100_000, tope: 1_000_000 });
  });
});
