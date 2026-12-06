// 06/12/2026: «Sigue tu pedido» consulta el panel de Rocket Fix con el número y el celular
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { CONFIG } from "../data/catalogo";
import { Info } from "./Info";

describe("sigue tu pedido", () => {
  it("con número y celular muestra en qué va el pedido, la guía y los productos", async () => {
    const usuario = userEvent.setup();
    const pedidos: { url: string; cuerpo: Record<string, unknown> }[] = [];
    const original = globalThis.fetch;
    globalThis.fetch = (async (u: RequestInfo | URL, o?: RequestInit) => {
      pedidos.push({ url: String(u), cuerpo: JSON.parse(String(o?.body ?? "{}")) as Record<string, unknown> });
      return new Response(JSON.stringify({
        numero: "RF-ABC23", estado: "Enviado", recibido: "2026-12-06T15:00:00Z", entrega: "Envío a otra ciudad", total: 4160000, envio: 0,
        lineas: [{ nombre: "iPhone 17 · 256 GB", cantidad: 1 }], historial: [{ estado: "Nuevo", fecha: "2026-12-06T15:00:00Z" }, { estado: "Enviado", fecha: "2026-12-07T15:00:00Z" }],
        transportadora: "Interrapidísimo", guia: "700123456789"
      }), { status: 200, headers: { "Content-Type": "application/json" } });
    }) as typeof fetch;
    try {
      render(<Info id="sigue-tu-pedido" />);
      // Sin datos no consulta
      await usuario.click(screen.getByRole("button", { name: "Ver en qué va mi pedido" }));
      expect(await screen.findByRole("alert")).toHaveTextContent(/número de pedido/i);
      expect(pedidos).toHaveLength(0);

      await usuario.type(screen.getByLabelText("Número de pedido"), "rf-abc23");
      await usuario.type(screen.getByLabelText("Tu celular"), "322 326 2404");
      await usuario.click(screen.getByRole("button", { name: "Ver en qué va mi pedido" }));
      expect(await screen.findByText("RF-ABC23")).toBeInTheDocument();
      expect(pedidos[0]?.url).toBe(`${CONFIG.resenas?.url}seguimiento`);
      expect(pedidos[0]?.cuerpo).toEqual({ numero: "rf-abc23", tel: "3223262404" });
      expect(screen.getByText("Enviado").closest("li")).toHaveAttribute("aria-current", "step");
      expect(screen.getByText("700123456789")).toBeInTheDocument();
      expect(screen.getByText(/1 × iPhone 17/)).toBeInTheDocument();
    } finally { globalThis.fetch = original; }
  });

  it("desde el enlace del correo (?n=…&c=…) muestra el pedido solo, sin pedir el celular", async () => {
    const pedidos: Record<string, unknown>[] = [];
    const original = globalThis.fetch;
    globalThis.fetch = (async (_u: RequestInfo | URL, o?: RequestInit) => {
      pedidos.push(JSON.parse(String(o?.body ?? "{}")) as Record<string, unknown>);
      return new Response(JSON.stringify({ numero: "RF-ABC23", estado: "Confirmado", recibido: "2026-12-06T15:00:00Z", entrega: "Domicilio en Bogotá y alrededores", total: 180000, envio: 15000,
        lineas: [{ nombre: "JBL Go 5", cantidad: 1 }], historial: [{ estado: "Nuevo", fecha: "2026-12-06T15:00:00Z" }, { estado: "Confirmado", fecha: "2026-12-06T16:00:00Z" }] }), { status: 200 });
    }) as typeof fetch;
    history.replaceState(null, "", "/sigue-tu-pedido/?n=RF-ABC23&c=0123456789abcdef");
    try {
      render(<Info id="sigue-tu-pedido" />);
      expect(await screen.findByText("1 × JBL Go 5")).toBeInTheDocument();
      expect(pedidos[0]).toEqual({ numero: "RF-ABC23", c: "0123456789abcdef" });
      expect(screen.getByLabelText("Número de pedido")).toHaveValue("RF-ABC23");
    } finally { globalThis.fetch = original; history.replaceState(null, "", "/"); }
  });

  it("si el número o el celular no coinciden, lo dice sin mostrar nada", async () => {
    const usuario = userEvent.setup();
    const original = globalThis.fetch;
    globalThis.fetch = (async () => new Response(JSON.stringify({ error: "No encontramos un pedido con ese número y ese celular." }), { status: 404 })) as typeof fetch;
    try {
      render(<Info id="sigue-tu-pedido" />);
      await usuario.type(screen.getByLabelText("Número de pedido"), "RF-ZZZZZ");
      await usuario.type(screen.getByLabelText("Tu celular"), "3000000000");
      await usuario.click(screen.getByRole("button", { name: "Ver en qué va mi pedido" }));
      expect(await screen.findByRole("alert")).toHaveTextContent("No encontramos un pedido con ese número y ese celular.");
    } finally { globalThis.fetch = original; }
  });
});
