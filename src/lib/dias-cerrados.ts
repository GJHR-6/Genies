import { diaSemana } from "./sugeridos";

/**
 * Sucursales que no abren ese día (1 dic 2026): el domingo no abren
 * Principal ni Chalets. No cuentan como «falta terminar» en los avisos.
 * Está en código, como el orden de las sucursales.
 */
const NO_ABREN_DOMINGO = ["chalets"];

export function noAbre(
  sucursal: { nombre: string; es_principal?: boolean | null },
  fecha: string
): boolean {
  if (diaSemana(fecha) !== 0) return false;
  return Boolean(sucursal.es_principal) || NO_ABREN_DOMINGO.includes(sucursal.nombre.trim().toLowerCase());
}
