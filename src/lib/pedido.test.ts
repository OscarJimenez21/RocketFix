import { describe, expect, it } from "vitest";
import { CONFIG, PRODUCTOS } from "../data/catalogo";
import type { LineaCarrito } from "../types";
import { dinero } from "./formato";
import { docValido, envioDe, leerDatosPedido, mensajePedido, subtotalDe } from "./pedido";

const producto = PRODUCTOS.find(p => !p.consultar);
if (!producto) throw new Error("El catálogo no tiene productos con precio");
const [opcion] = producto.opciones;
if (!opcion) throw new Error("El producto de prueba no tiene versiones");
const linea = (cantidad: number): LineaCarrito => ({ producto, opcion, indice: 0, clave: `${producto.id}~0`, cantidad });

describe("costo del envío", () => {
  for (const zona of ["bogota", "nacional"] as const) {
    const { costo, gratisDesde } = CONFIG.envios[zona];
    it(`${zona}: cobra un peso por debajo del tope`, () => expect(envioDe(zona, gratisDesde - 1)).toBe(costo));
    it(`${zona}: es gratis justo en el tope`, () => expect(envioDe(zona, gratisDesde)).toBe(0));
    it(`${zona}: es gratis por encima del tope`, () => expect(envioDe(zona, gratisDesde + 1)).toBe(0));
  }
});

describe("totales del pedido", () => {
  it("el subtotal es precio por cantidad, sumando las líneas", () => {
    expect(subtotalDe([])).toBe(0);
    expect(subtotalDe([linea(1)])).toBe(opcion.precio);
    expect(subtotalDe([linea(2), linea(3)])).toBe(opcion.precio * 5);
  });

  it("el mensaje de WhatsApp lleva productos, envío y el mismo total que ve el cliente", () => {
    const lineas = [linea(2)];
    const subtotal = subtotalDe(lineas);
    const envio = envioDe("nacional", subtotal);
    const mensaje = mensajePedido(lineas, { nombre: "Laura", entrega: "nacional", dir: "Medellín, calle 1", pago: "Daviplata", nota: "" });
    expect(mensaje).toContain(`2 × ${producto.nombre}`);
    expect(mensaje).toContain(`Productos: ${dinero(subtotal)}`);
    expect(mensaje).toContain(`Envío: ${envio ? dinero(envio) : "gratis"}`);
    // 05/12/2026: ya no hay 5 % automático por transferencia (solo con el código ROCKETFIX5)
    expect(mensaje).not.toContain("Descuento 5%");
    expect(mensaje).toContain(`Total: ${dinero(subtotal + envio)}`);
    expect(mensaje).toContain("Nombre: Laura");
    expect(mensaje).toContain("Pago: Daviplata");
    expect(mensaje).not.toContain("Nota:");
  });

  it("con pago en línea, el mensaje dice la referencia en vez del medio de pago", () => {
    const mensaje = mensajePedido([linea(1)], { nombre: "A", entrega: "bogota", dir: "B", pago: "Efectivo", nota: "" }, "Pagado en línea con Bold · referencia RFABC123");
    expect(mensaje).toContain("Pago: Pagado en línea con Bold · referencia RFABC123");
    expect(mensaje).not.toContain("Pago: Efectivo");
  });
});

describe("datos del pedido guardados en el navegador", () => {
  const vacio = { nombre: "", entrega: "bogota", dir: "", pago: CONFIG.pagos.bogota[0], nota: "" };

  it("sin nada guardado, empieza vacío", () => expect(leerDatosPedido(null)).toEqual(vacio));
  it("con texto que no es JSON, empieza vacío", () => expect(leerDatosPedido("{dañado")).toEqual(vacio));
  it("con una lista o un número, empieza vacío", () => {
    expect(leerDatosPedido("[1,2]")).toEqual({ ...vacio });
    expect(leerDatosPedido("7")).toEqual(vacio);
  });
  it("conserva lo que sí sirve", () => {
    const guardado = JSON.stringify({ nombre: "Laura", entrega: "nacional", dir: "Cali", pago: "Daviplata", nota: "Azul" });
    expect(leerDatosPedido(guardado)).toEqual({ nombre: "Laura", entrega: "nacional", dir: "Cali", pago: "Daviplata", nota: "Azul" });
  });
  it("un campo con otra forma no rompe el carrito: queda vacío", () => {
    const d = leerDatosPedido(JSON.stringify({ nombre: 42, entrega: "marte", dir: null, nota: { a: 1 } }));
    expect(d).toEqual(vacio);
  });
  it("recorta textos exagerados", () => {
    expect(leerDatosPedido(JSON.stringify({ nombre: "x".repeat(5000) })).nombre).toHaveLength(120);
  });
});

// 15/12/2026: documento obligatorio en el carrito para hacer la factura
describe("docValido", () => {
  it("cédula: solo números (con o sin puntos), de 5 a 10 cifras", () => {
    expect(docValido("Cédula de ciudadanía", "1.020.304.050")).toBe(true);
    expect(docValido("Cédula de ciudadanía", "52 123 456")).toBe(true);
    expect(docValido("Cédula de ciudadanía", "123")).toBe(false);
    expect(docValido("Cédula de ciudadanía", "10203AB")).toBe(false);
  });
  it("NIT con o sin dígito de verificación", () => {
    expect(docValido("NIT", "902.132.481-8")).toBe(true);
    expect(docValido("NIT", "9021324818")).toBe(true);
    expect(docValido("NIT", "12-3")).toBe(false);
  });
  it("pasaporte y cédula de extranjería aceptan letras", () => {
    expect(docValido("Pasaporte", "AB123456")).toBe(true);
    expect(docValido("Cédula de extranjería", "E-12345")).toBe(true);
    expect(docValido("Pasaporte", "A1")).toBe(false);
  });
  it("el documento viaja en el mensaje del pedido y se guarda en el navegador", () => {
    const d = { ...leerDatosPedido(null), nombre: "Ana", dir: "Calle 1", tipoDoc: "NIT", doc: "902.132.481-8" };
    expect(mensajePedido([linea(1)], d)).toContain("Documento: NIT 902132481-8");
    expect(leerDatosPedido(JSON.stringify(d))).toMatchObject({ tipoDoc: "NIT", doc: "902.132.481-8" });
    expect(leerDatosPedido(JSON.stringify({ tipoDoc: "Carné" })).tipoDoc).toBeUndefined();
  });
});