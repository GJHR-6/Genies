import { totalesPorProducto, type SugeridosDelDia } from "./sugeridos";
import { esPorcion } from "./porciones";

/**
 * Batidas (reunión 16 oct y mensaje del 21 oct 2026).
 *
 * En el Excel de la dueña, las columnas DEC y PROD dicen cuánto se decora
 * y cuánto se hornea de cada producto en cada batida, separadas por "*":
 * "39*2" = 39 en la primera batida y 2 en la segunda. En la app cada
 * batida es una tanda del reparto (T1–T4).
 *
 * Los pasteles que se controlan por libras (vainilla, chocolate, mixto…)
 * tienen `productos.libras` = libras de masa por unidad. Se suman las
 * libras de lo que se hornea de cada masa (la categoría del producto) en
 * cada batida; una batida no puede pasar de 100 lb.
 */

export const MAX_LIBRAS_BATIDA = 100;
/** Tandas del reparto de las pasteleras (T1–T4). */
export const NUM_TANDAS = 4;
/**
 * Batidas del cuadro completo: en temporada alta se escriben a mano hasta
 * la 10 (el reparto llena solo las primeras 4).
 */
export const MAX_BATIDAS = 10;

/** Cantidades por tanda (índice 0 = T1) → "39*2", "0*10", "4" o "". */
export function formatoTandas(cantidades: readonly number[]): string {
  let ultima = -1;
  cantidades.forEach((c, i) => {
    if (c > 0) ultima = i;
  });
  if (ultima < 0) return "";
  return cantidades.slice(0, ultima + 1).join("*");
}

type Asignacion = {
  producto_id: number;
  tipo: "produccion" | "decoracion";
  tanda: number;
  cantidad: number;
};

/** Por producto: cantidades por tanda de un tipo (sumando pasteleras). */
export function tandasPorProducto(
  asignaciones: readonly Asignacion[],
  tipo: Asignacion["tipo"],
  tandas = NUM_TANDAS
): Map<number, number[]> {
  const resultado = new Map<number, number[]>();
  for (const a of asignaciones) {
    if (a.tipo !== tipo || a.tanda < 1 || a.tanda > tandas) continue;
    let fila = resultado.get(a.producto_id);
    if (!fila) {
      fila = Array(tandas).fill(0);
      resultado.set(a.producto_id, fila);
    }
    fila[a.tanda - 1] += a.cantidad;
  }
  return resultado;
}

export type BatidasMasa = {
  /** La masa: categoría del producto (VAINILLA, CHOCOLATE, MIXTO…). */
  masa: string;
  /** Libras por tanda (índice 0 = T1), redondeadas a 2 decimales. */
  libras: number[];
  /** Tandas (1–4) que pasan del máximo. */
  excedidas: number[];
};

/**
 * Libras por batida de cada masa, con lo que se hornea (producción).
 * Solo cuentan los productos con libras; las masas sin libras no salen.
 * El orden de las masas es el de la lista de productos (orden del Excel).
 */
export function librasPorBatida(
  asignaciones: readonly Asignacion[],
  productos: readonly {
    id: number;
    categoria: string | null;
    libras: number | null;
  }[],
  maximo = MAX_LIBRAS_BATIDA,
  tandas = NUM_TANDAS
): BatidasMasa[] {
  const porProducto = tandasPorProducto(asignaciones, "produccion", tandas);
  const masas = new Map<string, number[]>();
  for (const p of productos) {
    if (p.libras === null || !(p.libras > 0)) continue;
    const masa = p.categoria ?? "OTROS";
    let libras = masas.get(masa);
    if (!libras) {
      libras = Array(tandas).fill(0);
      masas.set(masa, libras);
    }
    const cantidades = porProducto.get(p.id);
    if (!cantidades) continue;
    cantidades.forEach((c, i) => {
      libras[i] += c * p.libras!;
    });
  }
  return [...masas].map(([masa, libras]) => {
    const redondeadas = libras.map((l) => Math.round(l * 100) / 100);
    return {
      masa,
      libras: redondeadas,
      excedidas: redondeadas
        .map((l, i) => (l > maximo ? i + 1 : 0))
        .filter((t) => t > 0),
    };
  });
}

/** "84*60 lb" (hasta la última tanda con libras) o "". */
export function formatoLibras(libras: readonly number[]): string {
  const texto = formatoTandas(libras.map((l) => Math.round(l * 10) / 10));
  return texto ? `${texto} lb` : "";
}

/** Casilla de DEC o PROD cambiada a mano en el cuadro completo. */
export type AjusteBatida = {
  producto_id: number;
  tipo: "produccion" | "decoracion";
  tanda: number;
  cantidad: number;
};

/** Clave de una casilla: `${productoId}-${tipo}-${tanda}`. */
export const claveBatida = (
  productoId: number,
  tipo: AjusteBatida["tipo"],
  tanda: number
) => `${productoId}-${tipo}-${tanda}`;

/**
 * DEC y PROD por batida del cuadro completo (27 oct 2026; hasta la
 * batida 10 desde el 3 nov):
 * - PROD = lo del reparto.
 * - DEC batida 1 = lo que Principal anotó sin decorar (se decora primero).
 * - Si el producto lleva decoración, lo de PROD de cada batida se decora en
 *   la siguiente: DEC 2 = PROD 1, DEC 3 = PROD 2… (1 dic 2026; antes DEC 2
 *   era la suma de todo el PROD).
 * Cualquier casilla cambiada a mano manda sobre lo automático (un 0 = esa
 * batida no se decora); DEC usa el PROD ya ajustado. Solo salen los productos con algún número.
 */
export function batidasDelCuadro(params: {
  productos: readonly { id: number; lleva_decoracion: boolean }[];
  prodAutomatico: ReadonlyMap<number, readonly number[]>;
  sinDecorar: Readonly<Record<number, number>>;
  ajustes: readonly AjusteBatida[];
  /**
   * Productos en los que la dueña eligió que la última producción NO se
   * decore (10 dic): lo de su última batida con PROD no pasa a DEC y queda
   * en RESTANTE.
   */
  noDecorarUltima?: ReadonlySet<number>;
}): {
  dec: Map<number, number[]>;
  prod: Map<number, number[]>;
  ajustadas: Set<string>;
} {
  const ajuste = new Map(
    params.ajustes.map((a) => [claveBatida(a.producto_id, a.tipo, a.tanda), a.cantidad])
  );
  const conAjuste = (id: number, tipo: AjusteBatida["tipo"], base: readonly number[]) =>
    Array.from({ length: MAX_BATIDAS }, (_, i) => ajuste.get(claveBatida(id, tipo, i + 1)) ?? base[i] ?? 0);
  const dec = new Map<number, number[]>();
  const prod = new Map<number, number[]>();
  for (const p of params.productos) {
    const prodFila = conAjuste(p.id, "produccion", params.prodAutomatico.get(p.id) ?? []);
    // Lo de cada batida de PROD se decora en la batida siguiente (1 dic:
    // si se agrega PROD en la batida 2, se decora en la 3, no se suma a la
    // DEC 2). Lo de la última batida posible se decora en esa misma.
    // DEC automático solo en los que llevan decoración (10 dic: los demás,
    // como pie de pollo o miga/choco, no se decoran; si alguien escribe un
    // DEC a mano, igual manda).
    const decBase = [
      p.lleva_decoracion ? Math.max(params.sinDecorar[p.id] ?? 0, 0) : 0,
      ...Array(MAX_BATIDAS - 1).fill(0),
    ];
    if (p.lleva_decoracion) {
      // Última batida con algo producido (si la dueña eligió no decorarla).
      const ultima = params.noDecorarUltima?.has(p.id)
        ? prodFila.reduce((u, c, i) => (c > 0 ? i : u), -1)
        : -1;
      prodFila.forEach((c, i) => {
        if (i === ultima) return;
        decBase[Math.min(i + 1, MAX_BATIDAS - 1)] += c;
      });
    }
    const decFila = conAjuste(p.id, "decoracion", decBase);
    if (prodFila.some((c) => c > 0)) prod.set(p.id, prodFila);
    if (decFila.some((c) => c > 0)) dec.set(p.id, decFila);
  }
  return { dec, prod, ajustadas: new Set(ajuste.keys()) };
}

/**
 * RESTANTE automático (1 dic 2026): lo que queda sin decorar al final del
 * día = lo sin decorar de Principal + lo que se produce − lo que se decora.
 * Ej.: 8 sin decorar y DEC 1 = 2 → 6; PROD 19*20*20 con DEC 11*19*20*0
 * (la batida 3 no se decora) → 20. En los que no llevan decoración lo
 * producido no cuenta (no se decora). Lo escrito a mano en RESTANTE manda.
 */
export function restanteAutomatico(params: {
  sinDecorar: number;
  dec: readonly number[];
  prod: readonly number[];
  llevaDecoracion: boolean;
}): number {
  // Lo que no lleva decoración no tiene restante (10 dic).
  if (!params.llevaDecoracion) return 0;
  const suma = (l: readonly number[]) => l.reduce((t, c) => t + c, 0);
  return Math.max(params.sinDecorar + suma(params.prod) - suma(params.dec), 0);
}

/**
 * PROD automático (16 nov, sin reparto): lo que hay que producir de cada
 * producto (sugeridos − sin decorar) va entero en la batida 1; se reparte
 * en más batidas a mano en el cuadro completo. Los que solo se decoran
 * (área Decoración) y las porciones (se cortan de pasteles completos, 19
 * nov) no se producen.
 */
export function prodAutomatico(
  dia: Pick<SugeridosDelDia, "productos" | "sucursales" | "celdas" | "sinDecorar">,
  areaDecoracionId: number | null
): Map<number, number[]> {
  const totales = totalesPorProducto(dia);
  const resultado = new Map<number, number[]>();
  for (const p of dia.productos) {
    if (areaDecoracionId !== null && p.area_id === areaDecoracionId) continue;
    if (esPorcion(p)) continue;
    const aProducir = totales.get(p.id)?.aProducir ?? 0;
    if (aProducir > 0) resultado.set(p.id, [aProducir]);
  }
  return resultado;
}

/**
 * Cuántas batidas se usan hoy: hasta la última con algún número en DEC o
 * PROD (mínimo 1).
 */
export function batidasUsadas(...porProducto: ReadonlyMap<number, readonly number[]>[]): number {
  let ultima = 1;
  for (const mapa of porProducto) {
    for (const fila of mapa.values()) {
      fila.forEach((c, i) => {
        if (c > 0 && i + 1 > ultima) ultima = i + 1;
      });
    }
  }
  return ultima;
}

/** Por producto y batida → filas tipo asignación (para `librasPorBatida`). */
export function comoAsignaciones(
  porProducto: ReadonlyMap<number, readonly number[]>,
  tipo: AjusteBatida["tipo"]
): AjusteBatida[] {
  return [...porProducto].flatMap(([producto_id, fila]) =>
    fila.map((cantidad, i) => ({ producto_id, tipo, tanda: i + 1, cantidad }))
  );
}

/**
 * PROD escrito a mano por batida en el cuadro completo (producto → batidas
 * 1–10). Solo los productos con algo escrito; el reparto y la pantalla de
 * Reparto los usan en vez del total del sugerido.
 */
export function prodEscritoPorBatida(
  ajustes: readonly AjusteBatida[]
): Map<number, number[]> {
  const porProducto = new Map<number, number[]>();
  for (const a of ajustes) {
    if (a.tipo !== "produccion" || a.tanda < 1 || a.tanda > MAX_BATIDAS) continue;
    let fila = porProducto.get(a.producto_id);
    if (!fila) {
      fila = Array(MAX_BATIDAS).fill(0);
      porProducto.set(a.producto_id, fila);
    }
    fila[a.tanda - 1] = a.cantidad;
  }
  return porProducto;
}
