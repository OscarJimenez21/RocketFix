import { describe, expect, it } from "vitest";
import { enlaceComparar, filaIgual, leerCompararCompartido } from "./comparar";

const existe = (id: string) => ["sa07", "ip17", "x-1"].includes(id);

describe("comparación compartida", () => {
  it("arma el enlace y lo vuelve a leer", () => {
    const url = enlaceComparar(["sa07", "ip17"], "https://rocketfix.com.co", "/");
    expect(url).toBe("https://rocketfix.com.co/?comparar=sa07,ip17");
    expect(leerCompararCompartido(new URL(url).search, existe)).toEqual(["sa07", "ip17"]);
  });
  it("ignora lo que no existe, lo repetido y lo mal formado, y deja máximo 3", () => {
    expect(leerCompararCompartido("?comparar=sa07,nada,sa07,<b>,ip17,x-1,otro", existe)).toEqual(["sa07", "ip17", "x-1"]);
    expect(leerCompararCompartido("?q=algo", existe)).toEqual([]);
  });
});

describe("filas iguales", () => {
  it("compara sin importar mayúsculas, tildes ni espacios", () => {
    expect(filaIgual(["8 GB", "8gb", "8 GB."])).toBe(true);
    expect(filaIgual(["Bluetooth 5.3", "Bluetooth 5.4"])).toBe(false);
    expect(filaIgual(["Sí", "si"])).toBe(true);
  });
  it("si a uno le falta el dato, la fila cuenta como diferente", () => {
    expect(filaIgual(["USB-C", ""])).toBe(false);
  });
});
