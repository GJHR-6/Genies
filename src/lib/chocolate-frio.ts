/**
 * Hoja de producción de cada área (10 dic, pedido de la dueña): los pasteles
 * de chocolate de repostería fría (chocoalemán, chococrema, selva negra y
 * chocoalmendra) son la misma masa, así que en la hoja de la pastelera salen
 * juntos por tamaño: «CHOCOLATE FRÍO 6» y «CHOCOLATE FRÍO 8», con sus
 * batidas y su mínimo sumados. En el cuadro completo siguen por separado.
 */

const CHOCOLATE_FRIO = /^(CHOCOALEMAN|CHOCOCREMA|SELVA NEGRA|CHOCOALMENDRA)\s+(\d+)$/i;

/** Tamaño (6, 8…) si el producto es de chocolate frío; si no, null. */
export function tamanoChocolateFrio(nombre: string): string | null {
  const m = nombre.trim().match(CHOCOLATE_FRIO);
  return m ? m[2] : null;
}

type FilaHoja<P> = {
  producto: P;
  cantidad: number;
  batidas: readonly number[];
  minimo?: number | null;
  seccion?: string;
  /** Fila de suma (no es un producto): se ve resaltada. */
  total?: boolean;
};

/**
 * Junta las filas de chocolate frío por tamaño, en el lugar del primero de
 * cada tamaño. El resto de las filas queda igual y en el mismo orden.
 * `minimoDe` da el mínimo de cada producto (se suman).
 */
export function agruparChocolateFrio<P extends { id: number; nombre: string; tamano?: string | null }>(
  filas: readonly FilaHoja<P>[],
  minimoDe: (id: number) => number | null
): FilaHoja<P>[] {
  const grupos = new Map<string, FilaHoja<P>>();
  const resultado: FilaHoja<P>[] = [];
  for (const f of filas) {
    const tamano = tamanoChocolateFrio(f.producto.nombre);
    if (tamano === null) {
      resultado.push(f);
      continue;
    }
    const grupo = grupos.get(tamano);
    const minimo = minimoDe(f.producto.id) ?? 0;
    if (!grupo) {
      const nuevo: FilaHoja<P> = {
        ...f,
        // Id negativo y propio del grupo (no choca con productos reales).
        producto: { ...f.producto, id: -1000 - Number(tamano), nombre: `CHOCOLATE FRÍO ${tamano}`, tamano: null },
        batidas: [...f.batidas],
        minimo,
      };
      grupos.set(tamano, nuevo);
      resultado.push(nuevo);
    } else {
      const largo = Math.max(grupo.batidas.length, f.batidas.length);
      grupo.batidas = Array.from({ length: largo }, (_, i) => (grupo.batidas[i] ?? 0) + (f.batidas[i] ?? 0));
      grupo.cantidad += f.cantidad;
      grupo.minimo = (grupo.minimo ?? 0) + minimo;
    }
  }
  return resultado;
}

const VAINILLA_FRIO = /^(COOKIES|DURAZNO CHANTILLY)\s+(\d+)$/i;

/**
 * Vainilla frío (10 dic): COOKIES y DURAZNO CHANTILLY quedan cada uno en su
 * fila, pero debajo del último sale «Total vainilla frío 6» (y 8…), con las
 * batidas y el mínimo sumados por tamaño.
 */
export function sumarVainillaFrio<P extends { id: number; nombre: string; tamano?: string | null }>(
  filas: readonly FilaHoja<P>[],
  minimoDe: (id: number) => number | null
): FilaHoja<P>[] {
  const totales = new Map<string, FilaHoja<P>>();
  let ultimo = -1;
  filas.forEach((f, i) => {
    const m = f.producto.nombre.trim().match(VAINILLA_FRIO);
    if (!m) return;
    ultimo = i;
    const tamano = m[2];
    const minimo = minimoDe(f.producto.id) ?? 0;
    const t = totales.get(tamano);
    if (!t) {
      totales.set(tamano, {
        producto: { ...f.producto, id: -2000 - Number(tamano), nombre: `Total vainilla frío ${tamano}`, tamano: null },
        cantidad: f.cantidad,
        batidas: [...f.batidas],
        minimo,
        seccion: f.seccion,
        total: true,
      });
    } else {
      const largo = Math.max(t.batidas.length, f.batidas.length);
      t.batidas = Array.from({ length: largo }, (_, j) => (t.batidas[j] ?? 0) + (f.batidas[j] ?? 0));
      t.cantidad += f.cantidad;
      t.minimo = (t.minimo ?? 0) + minimo;
    }
  });
  if (ultimo < 0) return [...filas];
  const sumas = [...totales.entries()].sort(([a], [b]) => Number(a) - Number(b)).map(([, t]) => t);
  return [...filas.slice(0, ultimo + 1), ...sumas, ...filas.slice(ultimo + 1)];
}
