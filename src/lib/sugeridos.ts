import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/types";
import { ordenarSucursales } from "./orden-sucursales";
import { arrastre as sumarArrastre } from "./no-enviados";
import { ultimoDiaConDatos } from "./dia-anterior";
import { diaAnterior } from "./fechas";

export type CeldaSugerido = {
  objetivo: number;
  saldo: number | null;
  sugerido: number;
  esOverride: boolean;
  conCaptura: boolean;
};

export type ProductoSugerido = {
  id: number;
  nombre: string;
  tamano: string | null;
  categoria: string | null;
  departamento_id: number | null;
  area_id: number | null;
  /** Quién lo decora (área); null = cuadro general de Decoración. */
  area_decoracion_id: number | null;
  orden_area: number | null;
  /** Posición en el Excel (manda el orden en todas las pantallas). */
  orden: number | null;
  lleva_decoracion: boolean;
};

export type SucursalDia = { id: number; nombre: string };

export type SugeridosDelDia = {
  productos: ProductoSugerido[];
  sucursales: SucursalDia[];
  /** Clave `${productoId}-${sucursalId}`; sin entrada = sin regla de sugerido. */
  celdas: Record<string, CeldaSugerido>;
  /**
   * Pasteles sin decorar que Principal anotó hoy en su inventario
   * (producto → unidades). Ya están hechos: solo falta decorarlos.
   */
  sinDecorar: Record<number, number>;
  /** Decorados que Principal anotó hoy (producto → unidades). */
  decorado: Record<number, number>;
  /** RESTANTE (sobrantes) que se anotó a mano en el cuadro completo. */
  restante: Record<number, number>;
  /** Productos en los que la última producción no se decora (fila de Principal). */
  noDecorarUltima: number[];
  /** Cambios de hoy por tienda: clave `${productoId}-${sucursalId}`. */
  cambios: Record<string, number>;
  /** Pedido que anotó cada tienda hoy (misma clave; solo > 0). */
  pedidos: Record<string, number>;
  /** Ajuste del admin a lo que se manda (misma clave); manda sobre el pedido. */
  mandarOverride: Record<string, number>;
  /**
   * Lo que no salió el día con producción anterior (misma clave): se suma a
   * lo que se manda hoy y a lo que hay que producir (19 nov).
   */
  arrastre: Record<string, number>;
  /** Saldo de Principal hoy (producto → unidades), si ya lo anotó. */
  saldoPrincipal: Record<number, number>;
  /** Id de la sucursal Principal (no sale como columna de tienda). */
  principalId: number | null;
};

export type TotalProducto = {
  /** Suma de sugeridos de todas las sucursales (lo que hay que mandar). */
  total: number;
  /** Sin decorar en Principal (solo productos que llevan decoración). */
  sinDecorar: number;
  /** Lo que falta hornear: total − sin decorar (nunca negativo). */
  aProducir: number;
  /** Lo que hay que decorar: el total, si el producto lleva decoración. */
  aDecorar: number;
};

/**
 * Totales del día por producto. Lo que ya está sin decorar en Principal se
 * descuenta de la producción (se hornea solo la diferencia), lleve o no
 * decoración; la decoración es el total de los que llevan decoración. Lo
 * que no salió el día anterior se suma (hay que mandarlo hoy).
 */
export function totalesPorProducto(
  dia: Pick<SugeridosDelDia, "productos" | "sucursales" | "celdas" | "sinDecorar"> &
    Partial<Pick<SugeridosDelDia, "arrastre">>
): Map<number, TotalProducto> {
  const resultado = new Map<number, TotalProducto>();
  for (const p of dia.productos) {
    let total = 0;
    for (const s of dia.sucursales) {
      total += (dia.celdas[`${p.id}-${s.id}`]?.sugerido ?? 0) + (dia.arrastre?.[`${p.id}-${s.id}`] ?? 0);
    }
    const sinDecorar = Math.max(dia.sinDecorar[p.id] ?? 0, 0);
    resultado.set(p.id, {
      total,
      sinDecorar,
      aProducir: Math.max(total - sinDecorar, 0),
      aDecorar: p.lleva_decoracion ? total : 0,
    });
  }
  return resultado;
}

/** Lo de Principal que se está viendo hoy (el domingo puede venir del sábado). */
export type VistaPrincipal = Pick<
  SugeridosDelDia,
  "principalId" | "decorado" | "sinDecorar" | "restante" | "noDecorarUltima"
>;

/**
 * Datos con los que nace la fila de un producto que todavía no existe. La de
 * Principal tiene que nacer con lo que se ve en pantalla: el domingo eso
 * viene de la fila del sábado, y una fila nueva en 0 la taparía.
 */
export function datosDeFilaNueva(sucursalId: number, productoId: number, vista: VistaPrincipal) {
  if (sucursalId !== vista.principalId) return { decorado: 0, sin_decorar: 0 };
  return {
    decorado: vista.decorado[productoId] ?? 0,
    sin_decorar: vista.sinDecorar[productoId] ?? 0,
    restante: vista.restante[productoId] ?? null,
    no_decorar_ultima: vista.noDecorarUltima.includes(productoId),
  };
}

export type ReglaSugerido = {
  producto_id: number;
  sucursal_id: number;
  dia_semana: number | null;
  objetivo: number;
};

const PAGINA_REGLAS = 1000;

/**
 * Todas las reglas de sugerido, por páginas: PostgREST corta cada respuesta
 * en 1000 filas y sin paginar los objetivos se perderían sin aviso.
 */
export async function cargarReglas(
  supabase: SupabaseClient<Database>
): Promise<ReglaSugerido[]> {
  const filas: ReglaSugerido[] = [];
  for (let desde = 0; ; desde += PAGINA_REGLAS) {
    const { data, error } = await supabase
      .from("reglas_sugerido")
      .select("producto_id, sucursal_id, dia_semana, objetivo")
      .order("id")
      .range(desde, desde + PAGINA_REGLAS - 1);
    if (error) throw new Error(error.message);
    filas.push(...data);
    if (data.length < PAGINA_REGLAS) return filas;
  }
}

function principalSucursalId(data: { id: number; es_principal: boolean }[] | null): number | null {
  return (data ?? []).find((s) => s.es_principal)?.id ?? null;
}

/** Día de la semana (0=domingo … 6=sábado) de una fecha ISO. */
export function diaSemana(fechaIso: string): number {
  return new Date(`${fechaIso}T12:00:00Z`).getUTCDay();
}

/**
 * Sugeridos del día por producto × sucursal: objetivo según regla
 * (la específica del día de semana pesa más que la general), saldo y
 * override desde v_sugeridos. Sin captura, el sugerido es el objetivo.
 */
export async function cargarSugeridosDelDia(
  supabase: SupabaseClient<Database>,
  fecha: string
): Promise<SugeridosDelDia> {
  const dow = diaSemana(fecha);
  // Domingo (1 dic 2026): Principal no abre; lo suyo sale de lo que anotó
  // el sábado (si ese domingo no tiene fila propia del producto).
  // Feriado (25 dic 2026): si ayer nadie anotó, el último día con datos hace
  // de «sábado» y hoy se ve como un lunes después de domingo.
  const anterior = await ultimoDiaConDatos(supabase, fecha);
  const sabado = dow === 0 || anterior !== diaAnterior(fecha) ? anterior : null;
  const fechasPrincipal = sabado ? [fecha, sabado] : [fecha];

  const [productosRes, sucursalesRes, reglasRes, sugeridosRes, principalRes, cambiosRes, arrastreRes] =
    await Promise.all([
      supabase
        .from("productos")
        .select(
          "id, nombre, tamano, categoria, departamento_id, area_id, area_decoracion_id, orden_area, orden, lleva_decoracion"
        )
        .eq("activo", true)
        .order("orden", { nullsFirst: false })
        .order("categoria")
        .order("nombre")
        .order("tamano"),
      supabase
        .from("sucursales")
        .select("id, nombre, es_principal")
        .eq("activa", true)
        .order("id"),
      cargarReglas(supabase).then(
        (data) => ({ data, error: null }),
        (e: Error) => ({ data: null, error: e })
      ),
      supabase
        .from("v_sugeridos")
        .select("fecha, producto_id, sucursal_id, saldo, sugerido, es_override")
        .in("fecha", fechasPrincipal),
      supabase
        .from("movimientos_diarios")
        .select(
          "fecha, producto_id, saldo_inicial, ingreso, devolucion, saldo_final, decorado, sin_decorar, restante, no_decorar_ultima, sucursales!inner(es_principal)"
        )
        .in("fecha", fechasPrincipal)
        .eq("sucursales.es_principal", true),
      supabase
        .from("movimientos_diarios")
        .select("producto_id, sucursal_id, cambio, pedido, mandar_override")
        .eq("fecha", fecha)
        .or("cambio.gt.0,pedido.gt.0,mandar_override.not.is.null"),
      supabase
        .from("no_enviados")
        .select("producto_id, sucursal_id, cantidad, enviado_at")
        .eq("fecha", anterior)
        .is("enviado_at", null),
    ]);

  const error =
    productosRes.error ??
    sucursalesRes.error ??
    reglasRes.error ??
    sugeridosRes.error ??
    principalRes.error ??
    cambiosRes.error ??
    arrastreRes.error;
  if (error) throw new Error(error.message);

  const objetivos = new Map<string, number>();
  for (const r of reglasRes.data ?? []) {
    const clave = `${r.producto_id}-${r.sucursal_id}`;
    if (r.dia_semana === null && !objetivos.has(clave)) {
      objetivos.set(clave, r.objetivo);
    }
  }
  for (const r of reglasRes.data ?? []) {
    if (r.dia_semana === dow) {
      objetivos.set(`${r.producto_id}-${r.sucursal_id}`, r.objetivo);
    }
  }
  // Domingo: lo que se hace es para el lunes, así que Principal usa su
  // objetivo del lunes.
  const objetivoLunes = new Map<number, number>();
  if (dow === 0) {
    for (const r of reglasRes.data ?? []) {
      if (r.dia_semana === 1 && r.sucursal_id === principalSucursalId(sucursalesRes.data)) {
        objetivoLunes.set(r.producto_id, r.objetivo);
      }
    }
  }

  const principalId =
    (sucursalesRes.data ?? []).find((s) => s.es_principal)?.id ?? null;
  const capturas = new Map(
    (sugeridosRes.data ?? [])
      .filter((s) => s.fecha === fecha)
      .map((s) => [`${s.producto_id}-${s.sucursal_id}`, s])
  );
  // Domingo: el saldo de Principal del sábado (para su sugerido de hoy).
  const saldoSabado = new Map(
    (sugeridosRes.data ?? [])
      .filter((s) => s.fecha === sabado && s.sucursal_id === principalId)
      .map((s) => [s.producto_id, s.saldo])
  );
  const principalRows = (principalRes.data ?? []).filter(
    (m) =>
      m.fecha === fecha ||
      !(principalRes.data ?? []).some((h) => h.fecha === fecha && h.producto_id === m.producto_id)
  );

  const productos = productosRes.data ?? [];
  // Orden del Excel (Cypress, Chalets, Century, Altara, Palenque).
  const sucursales = ordenarSucursales(sucursalesRes.data ?? []).map(({ id, nombre }) => ({
    id,
    nombre,
  }));
  const sinDecorar: Record<number, number> = {};
  const decorado: Record<number, number> = {};
  const restante: Record<number, number> = {};
  const noDecorarUltima: number[] = [];
  const saldoPrincipal: Record<number, number> = {};
  for (const m of principalRows) {
    if (m.sin_decorar > 0) sinDecorar[m.producto_id] = m.sin_decorar;
    if (m.decorado > 0) decorado[m.producto_id] = m.decorado;
    if (m.restante !== null) restante[m.producto_id] = m.restante;
    if (m.no_decorar_ultima) noDecorarUltima.push(m.producto_id);
    saldoPrincipal[m.producto_id] =
      m.saldo_final ?? m.saldo_inicial + m.ingreso - m.devolucion;
  }
  const cambios: Record<string, number> = {};
  const pedidos: Record<string, number> = {};
  const mandarOverride: Record<string, number> = {};
  for (const m of cambiosRes.data ?? []) {
    const clave = `${m.producto_id}-${m.sucursal_id}`;
    if (m.cambio > 0) cambios[clave] = m.cambio;
    if (m.pedido > 0) pedidos[clave] = m.pedido;
    if (m.mandar_override !== null) mandarOverride[clave] = m.mandar_override;
  }
  const celdas: Record<string, CeldaSugerido> = {};
  for (const p of productos) {
    for (const s of sucursales) {
      const clave = `${p.id}-${s.id}`;
      const objetivo = objetivos.get(clave);
      if (objetivo === undefined) continue;
      const captura = capturas.get(clave);
      const saldoSab = s.id === principalId && !captura ? saldoSabado.get(p.id) : undefined;
      if (saldoSab !== undefined && saldoSab !== null) {
        const objetivoPrincipal = objetivoLunes.get(p.id) ?? objetivo;
        celdas[clave] = {
          objetivo: objetivoPrincipal,
          saldo: saldoSab,
          sugerido: Math.max(objetivoPrincipal - saldoSab, 0),
          esOverride: false,
          conCaptura: true,
        };
        continue;
      }
      celdas[clave] = {
        objetivo,
        saldo: captura?.saldo ?? null,
        sugerido: captura?.sugerido ?? Math.max(objetivo, 0),
        esOverride: captura?.es_override ?? false,
        conCaptura: captura !== undefined,
      };
    }
  }

  return {
    productos,
    sucursales,
    celdas,
    sinDecorar,
    decorado,
    restante,
    noDecorarUltima,
    cambios,
    pedidos,
    mandarOverride,
    arrastre: sumarArrastre(arrastreRes.data ?? []),
    saldoPrincipal,
    principalId,
  };
}
