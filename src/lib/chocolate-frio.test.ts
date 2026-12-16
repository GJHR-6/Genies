import { describe, expect, it } from "vitest";
import { agruparChocolateFrio, sumarVainillaFrio, tamanoChocolateFrio } from "./chocolate-frio";

describe("tamanoChocolateFrio", () => {
  it("reconoce los de chocolate frío por tamaño", () => {
    expect(tamanoChocolateFrio("CHOCOCREMA 6")).toBe("6");
    expect(tamanoChocolateFrio("SELVA NEGRA 8")).toBe("8");
    expect(tamanoChocolateFrio("Porciones CHOCOCREMA")).toBeNull();
    expect(tamanoChocolateFrio("ECLIPSE 6")).toBeNull();
    // Chocoalmendra va aparte (16 dic).
    expect(tamanoChocolateFrio("CHOCOALMENDRA 6")).toBeNull();
  });
});

describe("agruparChocolateFrio", () => {
  const fila = (id: number, nombre: string, batidas: number[]) => ({
    producto: { id, nombre, tamano: null },
    cantidad: batidas.reduce((t, c) => t + c, 0),
    batidas,
  });
  it("junta por tamaño, en el lugar del primero, y suma batidas y mínimos", () => {
    const filas = [
      fila(1, "3 LECHES GRANDE", [4]),
      fila(2, "CHOCOALEMAN 6", [1, 0]),
      fila(3, "CHOCOALEMAN 8", [2]),
      fila(4, "CHOCOCREMA 6", [3, 1]),
      fila(5, "SELVA NEGRA 8", [0, 5]),
      fila(6, "ECLIPSE 6", [1]),
    ];
    const minimos: Record<number, number> = { 2: 2, 3: 1, 4: 2, 5: 2 };
    const r = agruparChocolateFrio(filas, (id) => minimos[id] ?? null);
    expect(r.map((f) => f.producto.nombre)).toEqual([
      "3 LECHES GRANDE",
      "CHOCOLATE FRÍO 6",
      "CHOCOLATE FRÍO 8",
      "ECLIPSE 6",
    ]);
    expect(r[1].batidas).toEqual([4, 1]);
    expect(r[1].cantidad).toBe(5);
    expect(r[1].minimo).toBe(4);
    expect(r[2].batidas).toEqual([2, 5]);
    expect(r[2].minimo).toBe(3);
  });
});

describe("sumarVainillaFrio", () => {
  const fila = (id: number, nombre: string, batidas: number[]) => ({
    producto: { id, nombre, tamano: null },
    cantidad: batidas.reduce((t, c) => t + c, 0),
    batidas,
  });
  it("deja cada producto en su fila y agrega el total por tamaño debajo del último", () => {
    const filas = [
      fila(1, "ECLIPSE 6", [1]),
      fila(2, "COOKIES 6", [2, 1]),
      fila(3, "COOKIES 8", [1]),
      fila(4, "DURAZNO CHANTILLY 6", [3]),
      fila(5, "PROFITEROLES", [9]),
    ];
    const r = sumarVainillaFrio(filas, (id) => ({ 2: 1, 3: 1, 4: 1 })[id] ?? null);
    expect(r.map((f) => f.producto.nombre)).toEqual([
      "ECLIPSE 6",
      "COOKIES 6",
      "COOKIES 8",
      "DURAZNO CHANTILLY 6",
      "Total vainilla frío 6",
      "Total vainilla frío 8",
      "PROFITEROLES",
    ]);
    expect(r[4].batidas).toEqual([5, 1]);
    expect(r[4].minimo).toBe(2);
    expect(r[4].total).toBe(true);
  });
});
