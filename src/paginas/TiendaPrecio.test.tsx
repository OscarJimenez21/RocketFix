/* 01/12/2026: el rango de precio «Desde – Hasta» de cada sección filtra los productos mientras la persona escribe */
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { TiendaProvider } from "../estado/TiendaContext";
import { Tienda } from "./Tienda";

class Observador {
  observe() {}
  unobserve() {}
  disconnect() {}
}
beforeEach(() => {
  vi.stubGlobal("IntersectionObserver", Observador);
  history.replaceState(null, "", "/celulares/");
});

describe("rango de precio en una sección", () => {
  it("con «Desde» y «Hasta» solo quedan los productos en ese rango, y la dirección lo guarda", async () => {
    render(<TiendaProvider><Tienda vista="celulares" tienda="cel" /></TiendaProvider>);
    const resumen = () => screen.getByText(/productos?$/i, { selector: "p, span" }).textContent ?? "";
    const antes = resumen();
    const grupo = screen.getByRole("group", { name: "Rango de precio" });
    await userEvent.type(within(grupo).getByLabelText("Precio desde en pesos"), "1000000");
    await userEvent.type(within(grupo).getByLabelText("Precio hasta en pesos"), "2000000");
    expect(within(grupo).getByLabelText("Precio desde en pesos")).toHaveValue("1.000.000");
    expect(location.search).toContain("desde=1000000");
    expect(location.search).toContain("hasta=2000000");
    expect(resumen()).not.toBe(antes);
    await userEvent.click(within(grupo).getByRole("button", { name: "Quitar el rango de precio" }));
    expect(within(grupo).getByLabelText("Precio desde en pesos")).toHaveValue("");
  });
});
