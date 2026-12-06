import { describe, expect, it } from "vitest";
import { cuerpoPedido, telefonoValido } from "./pedidoWeb";
import type { LineaCarrito } from "../types";

describe("pedido desde la página (05/12/2026)", () => {
  it("acepta celulares colombianos con o sin espacios e indicativo", () => {
    expect(telefonoValido("322 326 2404")).toBe(true);
    expect(telefonoValido("+57 322 326 2404")).toBe(true);
    expect(telefonoValido("3223262404")).toBe(true);
  });
  it("rechaza números cortos o vacíos", () => {
    expect(telefonoValido("")).toBe(false);
    expect(telefonoValido("12345")).toBe(false);
  });
  it("envía los productos por id, versión y cantidad, y el celular solo con números", () => {
    const linea = { producto: { id: "ip17" }, opcion: { nombre: "256 GB", precio: 3800000 }, indice: 0, cantidad: 2, clave: "ip17|0" } as unknown as LineaCarrito;
    const c = cuerpoPedido([linea], { nombre: " Laura ", tel: "322 326 2404", entrega: "bogota", dir: "Calle 1", pago: "Transferencia", nota: "" }, "RF-ABC23", 7600000, 7220000);
    expect(c.items).toEqual([{ id: "ip17", opcion: 0, cantidad: 2 }]);
    expect(c.tel).toBe("3223262404");
    expect(c.nombre).toBe("Laura");
    expect(c.zona).toBe("bogota");
    expect(c.subtotal).toBe(7600000);
  });
});
