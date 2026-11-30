import { describe, expect, it } from "vitest";
import { describir } from "./registro-cambios";

describe("describir", () => {
  it("un cambio de inventario: campo, antes y después", () => {
    expect(
      describir({
        tabla: "movimientos_diarios",
        accion: "cambio",
        cambios: { pedido: [8, 10], saldo_final: [null, 4] },
      })
    ).toEqual(["Pedido: 8 → 10", "Inventario final: vacío → 4"]);
  });

  it("de qué día es el ingreso, en palabras", () => {
    expect(
      describir({
        tabla: "movimientos_diarios",
        accion: "cambio",
        cambios: { ingreso_anterior: [null, { "2026-11-14": 2 }] },
      })
    ).toEqual(["Ingreso de otro día: vacío → 2 del 14/11"]);
  });

  it("terminar y reabrir el día", () => {
    expect(describir({ tabla: "cierres_dia", accion: "alta", cambios: { estado: "cerrado" } })).toEqual([
      "Terminó el día",
    ]);
    expect(describir({ tabla: "cierres_dia", accion: "baja", cambios: { estado: "cerrado" } })).toEqual([
      "Reabrió el día",
    ]);
  });

  it("batidas y lo que no se mandó", () => {
    expect(
      describir({ tabla: "batidas_ajuste", accion: "alta", cambios: { tipo: "produccion", tanda: 2, cantidad: 5 } })
    ).toEqual(["PROD batida 2: 5"]);
    expect(describir({ tabla: "no_enviados", accion: "alta", cambios: { cantidad: 3 } })).toEqual([
      "No salieron 3",
    ]);
  });

  it("un objetivo nuevo", () => {
    expect(
      describir({ tabla: "reglas_sugerido", accion: "alta", cambios: { objetivo: 12, dia_semana: 6, sucursal_id: 3 } })
    ).toEqual(["Anotó · Objetivo: 12 · Día de la semana: sábado"]);
  });
});
