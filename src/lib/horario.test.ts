import { describe, expect, it } from "vitest";
import { ahoraEnBogota, duracion, entregaMismoDia, minutosDeTexto } from "./horario";

// Fechas con campos locales = hora de Bogotá (así las devuelve ahoraEnBogota)
const en = (a: number, m: number, d: number, h: number, min = 0) => new Date(a, m - 1, d, h, min);

describe("entrega el mismo día en Bogotá (25/12/2026)", () => {
  it("lee la hora de corte de la configuración", () => {
    expect(minutosDeTexto("3:00 p. m.")).toBe(900);
    expect(minutosDeTexto("12:30 p. m.")).toBe(750);
    expect(minutosDeTexto("9:15 a. m.")).toBe(555);
  });

  it("un martes a las 12:45 llega hoy, faltan 2 h 15 min", () => {
    expect(entregaMismoDia(en(2026, 12, 29, 12, 45))).toEqual({ hoy: true, faltan: 135 });
    expect(duracion(135)).toBe("2 h 15 min");
    expect(duracion(45)).toBe("45 min");
    expect(duracion(120)).toBe("2 h");
  });

  it("después del corte del viernes, la próxima es la del sábado (mañana)", () => {
    expect(entregaMismoDia(en(2027, 1, 15, 16))).toEqual({ hoy: false, dia: "de mañana" });
  });

  it("el sábado tarde salta el domingo y el lunes festivo de Reyes", () => {
    // Sábado 9/01/2027; lunes 11/01/2027 es festivo (Reyes, pasado a lunes) → martes
    expect(entregaMismoDia(en(2027, 1, 9, 17))).toEqual({ hoy: false, dia: "del martes" });
  });

  it("en Navidad (festivo) no promete entrega hoy", () => {
    expect(entregaMismoDia(en(2026, 12, 25, 10))).toEqual({ hoy: false, dia: "de mañana" });
  });

  it("usa la hora de Bogotá aunque el equipo esté en otra zona", () => {
    // 17:00 UTC = 12:00 en Bogotá
    const b = ahoraEnBogota(new Date(Date.UTC(2026, 11, 29, 17, 0)));
    expect(b.getHours()).toBe(12);
    expect(b.getDate()).toBe(29);
  });
});
