/**
 * Registro de cambios (30 nov 2026): cada fila de `registro_cambios` dice
 * quién cambió qué y cuándo. Acá se traduce a palabras para la pantalla
 * («Pedido: 8 → 10», «Terminó el día»).
 */

export type FilaRegistro = {
  tabla: string;
  accion: "alta" | "cambio" | "baja";
  /** Cambio: {campo: [antes, después]}. Alta o baja: {campo: valor}. */
  cambios: Record<string, unknown>;
};

/** Qué es cada tabla, para la columna «Dónde». */
export const NOMBRE_TABLA: Record<string, string> = {
  movimientos_diarios: "Inventario",
  cierres_dia: "Día",
  no_enviados: "Lo que no se mandó",
  batidas_ajuste: "Batidas",
  productos: "Producto",
  reglas_sugerido: "Objetivo",
  pasteleras: "Pastelera",
  areas_produccion: "Área",
  perfiles: "Usuario",
};

const NOMBRE_CAMPO: Record<string, string> = {
  saldo_inicial: "Inicial",
  ingreso: "Ingreso",
  devolucion: "Devolución",
  pedido: "Pedido",
  cambio: "Cambio (CM)",
  saldo_final: "Inventario final",
  decorado: "Decorado",
  sin_decorar: "Sin decorar",
  restante: "Restante",
  mandar_override: "Lo que se manda (ajuste)",
  sugerido_override: "Sugerido (ajuste)",
  nota: "Nota",
  ingreso_anterior: "Ingreso de otro día",
  devolucion_anterior: "Devolución por día",
  cambio_anterior: "Cambio por día",
  cantidad: "Cantidad",
  enviado_at: "Salió después",
  objetivo: "Objetivo",
  dia_semana: "Día de la semana",
  nombre: "Nombre",
  tamano: "Tamaño",
  categoria: "Sección",
  area_id: "Área",
  area_decoracion_id: "Quién lo decora",
  lleva_decoracion: "Lleva decoración",
  activo: "Activo",
  activa: "Activa",
  orden: "Posición en la lista",
  temporada: "De temporada",
  libras: "Libras por unidad",
  rol: "Rol",
  sucursal_id: "Sucursal",
  porcentaje: "Porcentaje",
  encargadas: "Encargadas",
  trabajo_en_equipo: "En equipo",
};

/** Campos que no se muestran: ya están en las columnas o son internos. */
const OCULTOS = new Set(["fecha", "producto_id", "user_id", "tipo", "tanda", "cerrado_by", "cerrado_at"]);

const DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];

function valor(campo: string, v: unknown): string {
  if (v === null || v === undefined || v === "") return "vacío";
  if (typeof v === "boolean") return v ? "sí" : "no";
  if (campo === "dia_semana" && typeof v === "number") return DIAS[v] ?? String(v);
  if (campo === "enviado_at") return "sí";
  if (typeof v === "object") {
    // De qué día: {"2026-11-14": 2} → "2 del 14/11".
    return (
      Object.entries(v as Record<string, unknown>)
        .map(([f, n]) => `${n} del ${f.slice(8, 10)}/${f.slice(5, 7)}`)
        .join(", ") || "vacío"
    );
  }
  return String(v);
}

const nombreCampo = (campo: string) => NOMBRE_CAMPO[campo] ?? campo.replace(/_/g, " ");

/** Las líneas que describen un cambio, en palabras. */
export function describir(fila: FilaRegistro): string[] {
  const { tabla, accion, cambios } = fila;

  if (tabla === "cierres_dia") {
    if (accion === "baja") return ["Reabrió el día"];
    const estado = accion === "alta" ? cambios.estado : (cambios.estado as unknown[] | undefined)?.[1];
    return [estado === "cerrado" ? "Terminó el día" : "Reabrió el día"];
  }

  if (tabla === "batidas_ajuste") {
    const tipo = cambios.tipo === "decoracion" ? "DEC" : cambios.tipo === "produccion" ? "PROD" : "Batida";
    const tanda = cambios.tanda ? ` batida ${cambios.tanda}` : "";
    if (accion === "alta") return [`${tipo}${tanda}: ${valor("cantidad", cambios.cantidad)}`];
    if (accion === "baja") return [`${tipo}${tanda}: vuelve a lo automático`];
  }

  if (tabla === "no_enviados") {
    if (accion === "alta") return [`No salieron ${valor("cantidad", cambios.cantidad)}`];
    if (accion === "baja") return ["Salió todo (se borró lo que faltaba)"];
  }

  if (accion === "cambio") {
    return Object.entries(cambios)
      .filter(([campo]) => !OCULTOS.has(campo))
      .map(([campo, par]) => {
        const [antes, despues] = Array.isArray(par) ? par : [undefined, par];
        if (campo === "enviado_at") return despues ? "Marcó que sí salió" : "Deshizo «sí salió»";
        return `${nombreCampo(campo)}: ${valor(campo, antes)} → ${valor(campo, despues)}`;
      });
  }

  const campos = Object.entries(cambios)
    .filter(([campo]) => !OCULTOS.has(campo) && campo !== "sucursal_id")
    .map(([campo, v]) => `${nombreCampo(campo)}: ${valor(campo, v)}`);
  const verbo = accion === "alta" ? "Anotó" : "Borró";
  return campos.length ? [`${verbo} · ${campos.join(" · ")}`] : [verbo];
}
