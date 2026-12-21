import { describe, expect, it } from "vitest";
import { datosDeFilaNueva, totalesPorProducto, type ProductoSugerido } from "./sugeridos";

const producto = (id: number, lleva_decoracion: boolean): ProductoSugerido => ({
  id,
  nombre: `P${id}`,
  tamano: null,
  categoria: null,
  departamento_id: null,
  area_id: 1,
  area_decoracion_id: null,
  orden_area: id,
  orden: id,
  lleva_decoracion,
});

const celda = (sugerido: number) => ({
  objetivo: sugerido,
  saldo: 0,
  sugerido,
  esOverride: false,
  conCaptura: true,
});

describe("totalesPorProducto", () => {
  const dia = {
    productos: [producto(1, true), producto(2, false), producto(3, true)],
    sucursales: [
      { id: 10, nombre: "Principal" },
      { id: 20, nombre: "Cypress" },
    ],
    celdas: {
      "1-10": celda(6),
      "1-20": celda(4),
      "2-10": celda(3),
      "3-20": celda(2),
    },
    // 2 no lleva decoración: su sin decorar igual se descuenta de lo que se hornea
    sinDecorar: { 1: 7, 2: 5, 3: 9 },
  };

  it("descuenta lo sin decorar de la producción, no de la decoración", () => {
    const t = totalesPorProducto(dia);
    expect(t.get(1)).toEqual({ total: 10, sinDecorar: 7, aProducir: 3, aDecorar: 10 });
  });

  it("sin decoración: descuenta lo sin decorar y no decora", () => {
    const t = totalesPorProducto(dia);
    expect(t.get(2)).toEqual({ total: 3, sinDecorar: 5, aProducir: 0, aDecorar: 0 });
  });

  it("si sobra sin decorar, no produce nada (nunca negativo)", () => {
    const t = totalesPorProducto(dia);
    expect(t.get(3)).toEqual({ total: 2, sinDecorar: 9, aProducir: 0, aDecorar: 2 });
  });

  it("lo que no salió ayer se suma a lo que hay que producir", () => {
    const t = totalesPorProducto({
      productos: [producto(1, false)],
      sucursales: [{ id: 10, nombre: "A" }],
      celdas: { "1-10": celda(5) },
      sinDecorar: {},
      arrastre: { "1-10": 2 },
    });
    expect(t.get(1)?.total).toBe(7);
    expect(t.get(1)?.aProducir).toBe(7);
  });
});

describe("datosDeFilaNueva", () => {
  // Domingo: lo que se ve de Principal viene de la fila del sábado.
  const vista = {
    principalId: 1,
    decorado: { 10: 17 },
    sinDecorar: { 10: 21 },
    restante: { 10: 4 },
    noDecorarUltima: [10],
  };

  it("la fila nueva de Principal nace con lo que se está viendo", () => {
    expect(datosDeFilaNueva(1, 10, vista)).toEqual({
      decorado: 17,
      sin_decorar: 21,
      restante: 4,
      no_decorar_ultima: true,
    });
  });

  it("sin nada anotado nace vacía", () => {
    expect(datosDeFilaNueva(1, 11, vista)).toEqual({
      decorado: 0,
      sin_decorar: 0,
      restante: null,
      no_decorar_ultima: false,
    });
  });

  it("una tienda no hereda lo de Principal", () => {
    expect(datosDeFilaNueva(2, 10, vista)).toEqual({ decorado: 0, sin_decorar: 0 });
  });
});
