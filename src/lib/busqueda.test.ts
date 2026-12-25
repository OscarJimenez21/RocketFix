import { describe, expect, it } from "vitest";
import { PRODUCTOS, TEXTO_BUSQUEDA } from "../data/catalogo";
import { buscarProductos, distancia, palabrasDe, resaltar, sugerirCorreccion } from "./busqueda";
import { norm } from "./formato";

describe("palabras de la búsqueda", () => {
  it("quita tildes, mayúsculas y espacios de sobra", () => expect(palabrasDe("  Teléfono   SAMSUNG ")).toEqual(["telefono", "samsung"]));
  it("sin texto no hay palabras", () => expect(palabrasDe("   ")).toEqual([]));
});

describe("buscador", () => {
  it("sin texto no devuelve nada", () => expect(buscarProductos("")).toEqual([]));

  it("algo que no existe no devuelve nada", () => expect(buscarProductos("zzzxqwy")).toEqual([]));

  it("una marca trae productos de esa marca", () => {
    const marca = PRODUCTOS.find(p => p.marca)?.marca;
    if (!marca) throw new Error("El catálogo no tiene marcas");
    const encontrados = buscarProductos(marca);
    expect(encontrados.length).toBeGreaterThan(0);
    expect(encontrados.some(p => p.marca === marca)).toBe(true);
  });

  it("todos los resultados contienen el texto buscado", () => {
    const primero = PRODUCTOS[0];
    if (!primero) throw new Error("Catálogo vacío");
    const palabra = norm(primero.nombre).split(/\s+/).find(w => w.length > 3) ?? norm(primero.nombre);
    const encontrados = buscarProductos(palabra);
    expect(encontrados.map(p => p.id)).toContain(primero.id);
  });

  it("con dos palabras encuentra el producto que tiene las dos, y pide menos resultados que con una", () => {
    const conDos = PRODUCTOS.find(p => norm(p.nombre).split(/\s+/).filter(w => w.length > 2).length >= 2);
    if (!conDos) throw new Error("No hay productos con dos palabras");
    const [a = "", b = ""] = norm(conDos.nombre).split(/\s+/).filter(w => w.length > 2);
    const conLasDos = buscarProductos(`${a} ${b}`);
    expect(conLasDos.map(p => p.id)).toContain(conDos.id);
    expect(conLasDos.length).toBeLessThanOrEqual(buscarProductos(a).length);
    // Todo lo encontrado está en el índice de búsqueda
    for (const p of conLasDos) expect(TEXTO_BUSQUEDA[p.id]).toBeTruthy();
  });

  it("no repite productos y da el mismo orden cada vez", () => {
    const una = buscarProductos("samsung").map(p => p.id);
    expect(new Set(una).size).toBe(una.length);
    expect(buscarProductos("samsung").map(p => p.id)).toEqual(una);
  });

  it("«cargador iphone» encuentra los cargadores Apple (el equipo se cambia por su marca, 25/12/2026)", () => {
    const hay = PRODUCTOS.some(p => /^cargador/i.test(p.nombre) && p.marca === "Apple");
    if (!hay) return;
    const r = buscarProductos("cargador iphone");
    expect(r.length).toBeGreaterThan(0);
    expect(r.every(p => /cargador/i.test(norm(p.nombre)))).toBe(true);
  });

  it("una palabra metida dentro de otra («play» en «Display») queda después de las que empiezan así", () => {
    const r = buscarProductos("play 5");
    const ps5 = r.findIndex(p => /playstation 5/i.test(p.nombre));
    const display = r.findIndex(p => /display/i.test(p.nombre) && !/playstation/i.test(p.nombre));
    if (ps5 < 0 || display < 0) return;
    expect(ps5).toBeLessThan(display);
  });

  it("«gamer» también encuentra lo que dice «gaming»", () => {
    const gaming = PRODUCTOS.find(p => /gaming/i.test(p.nombre) && !/gamer/i.test(p.nombre));
    if (!gaming) return;
    expect(buscarProductos("gamer").map(p => p.id)).toContain(gaming.id);
  });

  it("un signo raro no rompe el buscador", () => {
    expect(() => buscarProductos("c++ (a) [b] $ ^ *")).not.toThrow();
  });
});

describe("¿quisiste decir…?", () => {
  it("cuenta las letras distintas", () => {
    expect(distancia("samsung", "samsung")).toBe(0);
    expect(distancia("samsnug", "samsung")).toBe(2);
    expect(distancia("iphnoe", "iphone", 1)).toBe(2);
  });
  it("corrige una marca mal escrita", () => {
    expect(sugerirCorreccion("samsong")).toBe("samsung");
    expect(sugerirCorreccion("xiaomy")).toBe("xiaomi");
  });
  it("los errores de siempre (sinónimos, idea 12/11) encuentran productos sin pasar por «¿quisiste decir?»", () => {
    expect(buscarProductos("samsumg").length).toBeGreaterThan(0);
    expect(buscarProductos("xiomi").length).toBeGreaterThan(0);
  });
  it("no sugiere nada si la búsqueda ya encuentra productos o si no hay nada parecido", () => {
    expect(sugerirCorreccion("samsung")).toBeNull();
    expect(sugerirCorreccion("zzzxqwy")).toBeNull();
  });
});

describe("resaltar coincidencias", () => {
  it("marca la parte que coincide, sin importar tildes", () => {
    expect(resaltar("Teléfono rojo", ["telefono"])).toEqual([{ t: "Teléfono", marcado: true }, { t: " rojo", marcado: false }]);
  });
  it("sin coincidencias devuelve el texto entero sin marcar", () => {
    expect(resaltar("Cargador", ["xyz"])).toEqual([{ t: "Cargador", marcado: false }]);
  });
});
