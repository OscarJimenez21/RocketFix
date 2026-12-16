import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { CONFIG, PRODUCTOS } from "../data/catalogo";
import { TiendaProvider, claveLinea, useTienda } from "../estado/TiendaContext";
import { dinero } from "../lib/formato";
import { Carrito } from "./Carrito";

const producto = PRODUCTOS.find(p => !p.consultar && p.stock == null);
if (!producto) throw new Error("El catálogo no tiene productos con precio");
const precio = producto.opciones[0]?.precio ?? 0;
const CLAVE = "rocketfix-carrito-v3-" + CONFIG.whatsapp;
const espera = (ms: number) => new Promise(r => setTimeout(r, ms));

function BotonAbrir() {
  const { abrirCarrito, unidades } = useTienda();
  return <button type="button" onClick={abrirCarrito}>Abrir carrito ({unidades})</button>;
}
const montar = (carrito: Record<string, number>) => {
  localStorage.setItem(CLAVE, JSON.stringify(carrito));
  return render(<TiendaProvider><div id="pagina"><BotonAbrir /></div><Carrito /></TiendaProvider>);
};

describe("carrito", () => {
  it("lo guardado con cantidades raras o productos que ya no existen se descarta", () => {
    montar({ [claveLinea(producto.id, 0)]: 2, [claveLinea(producto.id, 99)]: 1, "no-existe~0": 3, [claveLinea(PRODUCTOS[1]?.id ?? "x", 0)]: 1.5 });
    expect(screen.getByRole("button", { name: "Abrir carrito (2)" })).toBeInTheDocument();
  });

  it("al sumar o restar una unidad con el teclado, el foco se queda en el botón", async () => {
    const usuario = userEvent.setup();
    montar({ [claveLinea(producto.id, 0)]: 2 });
    await usuario.click(screen.getByRole("button", { name: /abrir carrito/i }));
    // Al abrir, el foco entra al panel (botón de cerrar)
    await waitFor(() => expect(screen.getByRole("button", { name: "Cerrar carrito" })).toHaveFocus());

    const mas = screen.getByRole("button", { name: "Agregar una unidad" });
    mas.focus();
    await usuario.keyboard("{Enter}");
    await espera(80); // el error viejo movía el foco 30 ms después
    expect(mas).toHaveFocus();
    expect(screen.getByRole("button", { name: /abrir carrito \(3\)/i })).toBeInTheDocument();

    const menos = screen.getByRole("button", { name: "Quitar una unidad" });
    menos.focus();
    await usuario.keyboard("{Enter}");
    await espera(80);
    expect(menos).toHaveFocus();
  });

  it("Esc cierra el carrito y devuelve el foco al botón que lo abrió", async () => {
    const usuario = userEvent.setup();
    montar({ [claveLinea(producto.id, 0)]: 1 });
    const abrir = screen.getByRole("button", { name: /abrir carrito/i });
    await usuario.click(abrir);
    await waitFor(() => expect(screen.getByRole("button", { name: "Cerrar carrito" })).toHaveFocus());
    await usuario.keyboard("{Escape}");
    await waitFor(() => expect(abrir).toHaveFocus());
  });

  // 05/12/2026 (usuario): el pedido se envía solo por la página al panel de Rocket Fix; ya no hay enlace de WhatsApp
  it("«Enviar pedido» pide nombre, celular y dirección, y manda al panel los productos con el total", async () => {
    const usuario = userEvent.setup();
    const enviados: { url: string; cuerpo: Record<string, unknown> }[] = [];
    const original = globalThis.fetch;
    globalThis.fetch = (async (u: RequestInfo | URL, o?: RequestInit) => {
      enviados.push({ url: String(u), cuerpo: JSON.parse(String(o?.body ?? "{}")) as Record<string, unknown> });
      return new Response(JSON.stringify({ ok: true, numero: "RF-ABC23" }), { status: 200, headers: { "Content-Type": "application/json" } });
    }) as typeof fetch;
    try {
      montar({ [claveLinea(producto.id, 0)]: 1 });
      await usuario.click(screen.getByRole("button", { name: /abrir carrito/i }));
      expect(screen.queryByRole("link", { name: /whatsapp/i })).toBeNull();
      const enviar = screen.getByRole("button", { name: "Enviar pedido" });

      // Los campos obligatorios lo dicen desde el principio
      expect(screen.getByLabelText("Tu nombre")).toHaveAttribute("aria-required", "true");
      expect(screen.getByLabelText(/dirección y barrio/i)).toHaveAttribute("aria-required", "true");

      // Sin datos: avisa qué falta (también el celular), y los campos marcados apuntan al aviso; no envía nada
      await usuario.click(enviar);
      const aviso = await screen.findByRole("alert");
      expect(aviso).toHaveTextContent(/completa .*tu celular.*tu correo.*tu número de documento/i);
      expect(screen.getByLabelText("Número de documento")).toHaveAttribute("aria-required", "true");
      expect(screen.getByLabelText(/tu correo/i)).toHaveAttribute("aria-required", "true");
      expect(screen.getByLabelText("Tu nombre")).toHaveAccessibleDescription(aviso.textContent ?? "");
      expect(enviados).toHaveLength(0);

      await usuario.type(screen.getByLabelText("Tu nombre"), "Laura Gómez");
      await usuario.type(screen.getByLabelText(/tu celular/i), "322 326 2404");
      await usuario.type(screen.getByLabelText(/dirección y barrio/i), "Calle 1 # 2-3");
      // 15/12/2026: el documento es obligatorio y una cédula con letras no vale
      await usuario.type(screen.getByLabelText("Número de documento"), "1.020.304AB");
      await usuario.type(screen.getByLabelText(/tu correo/i), "laura@gmail.com");
      await usuario.click(enviar);
      expect(await screen.findByRole("alert")).toHaveTextContent(/número de documento válido/i);
      expect(enviados).toHaveLength(0);
      await usuario.clear(screen.getByLabelText("Número de documento"));
      await usuario.type(screen.getByLabelText("Número de documento"), "1.020.304.050");
      await usuario.clear(screen.getByLabelText(/tu correo/i));
      // El correo es obligatorio y, si está mal escrito, lo avisa
      await usuario.type(screen.getByLabelText(/tu correo/i), "laura@gmail");
      await usuario.click(enviar);
      expect(await screen.findByRole("alert")).toHaveTextContent(/correo válido/i);
      expect(enviados).toHaveLength(0);
      await usuario.type(screen.getByLabelText(/tu correo/i), ".com");
      await usuario.click(enviar);
      await screen.findByText("¡Recibimos tu pedido!");
      expect(screen.getByText("RF-ABC23")).toBeInTheDocument();
      const envio = precio >= CONFIG.envios.bogota.gratisDesde ? 0 : CONFIG.envios.bogota.costo;
      const c = enviados[0]?.cuerpo ?? {};
      expect(enviados[0]?.url).toBe(`${CONFIG.resenas?.url}pedido`);
      expect(c.items).toEqual([{ id: producto.id, opcion: 0, cantidad: 1 }]);
      expect(c.tel).toBe("3223262404");
      expect(c.nombre).toBe("Laura Gómez");
      expect(c.correo).toBe("laura@gmail.com");
      expect(c.tipoDoc).toBe("Cédula de ciudadanía");
      expect(c.doc).toBe("1020304050");
      expect(screen.getByText("laura@gmail.com")).toBeInTheDocument();
      // Sin 5 % automático: el total es productos + envío
      expect(c.total).toBe(precio + envio);
      expect(dinero(Number(c.subtotal))).toBe(dinero(precio));
    } finally { globalThis.fetch = original; }
  });
});
