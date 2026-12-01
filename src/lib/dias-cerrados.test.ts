import { describe, expect, it } from "vitest";
import { noAbre } from "./dias-cerrados";

describe("noAbre", () => {
  it("el domingo no abren Principal ni Chalets", () => {
    expect(noAbre({ nombre: "Principal", es_principal: true }, "2026-11-29")).toBe(true);
    expect(noAbre({ nombre: "Chalets" }, "2026-11-29")).toBe(true);
    expect(noAbre({ nombre: "Cypress" }, "2026-11-29")).toBe(false);
  });

  it("de lunes a sábado abren todas", () => {
    expect(noAbre({ nombre: "Chalets" }, "2026-11-28")).toBe(false);
    expect(noAbre({ nombre: "Principal", es_principal: true }, "2026-11-30")).toBe(false);
  });
});
