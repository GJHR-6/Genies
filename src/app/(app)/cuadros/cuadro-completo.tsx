import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/types";
import { formatoLargo } from "@/lib/fechas";
import { compararProductos } from "@/lib/orden-productos";
import type { SugeridosDelDia } from "@/lib/sugeridos";
import { ChipColorDia } from "@/components/color-dia";
import { HojaCuadro, type DatosBatidas } from "./hoja-cuadro";

/**
 * Lo escrito en DEC / PROD y las libras de un día, para el cuadro completo.
 * Lo usan Cuadros, las hojas de despacho y el Historial de Principal.
 */
export async function cargarDatosBatidas(
  supabase: SupabaseClient<Database>,
  fecha: string,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _dia: SugeridosDelDia
): Promise<DatosBatidas> {
  const [librasRes, ajustesRes] = await Promise.all([
    supabase.from("productos").select("id, libras").eq("activo", true),
    supabase.from("batidas_ajuste").select("producto_id, tipo, tanda, cantidad").eq("fecha", fecha),
  ]);
  const error = librasRes.error ?? ajustesRes.error;
  if (error) throw new Error(error.message);
  const tipo = (t: string) => (t === "decoracion" ? ("decoracion" as const) : ("produccion" as const));
  return {
    // PROD lo escribe la dueña (1 dic): los sugeridos no mueven la
    // producción, solo se muestran de referencia (`prodAutomatico` en
    // batidas.ts queda por si vuelve a usarse).
    prodAutomatico: {},
    ajustes: (ajustesRes.data ?? []).map((a) => ({ ...a, tipo: tipo(a.tipo) })),
    libras: Object.fromEntries(
      (librasRes.data ?? [])
        .filter((p) => p.libras !== null && Number(p.libras) > 0)
        .map((p) => [p.id, Number(p.libras)])
    ),
  };
}

/**
 * El cuadro completo de un día (como INVENTARIO DIARIO del Excel), editable:
 * DECO · SIN DECO · INV/TOTAL · tiendas + CM · SALDO · DEC/PROD por batida.
 */
export function CuadroCompleto({
  fecha,
  dia,
  batidas,
}: {
  fecha: string;
  dia: SugeridosDelDia;
  batidas: DatosBatidas;
}) {
  const ordenExcel = [...dia.productos].sort(compararProductos);
  if (ordenExcel.length === 0) return null;
  return (
    <article className="hoja-cuadro break-after-page rounded-lg border bg-card p-4 print:rounded-none print:border-0 print:p-0">
      <header className="mb-3 flex items-baseline justify-between gap-2 border-b pb-2 print:border-black">
        <h2 className="text-lg font-bold">Cuadro completo (como el Excel)</h2>
        <div className="flex items-center gap-3">
          <p className="text-sm text-muted-foreground print:text-black">
            Gennie&apos;s · {formatoLargo(fecha)}
          </p>
          <ChipColorDia fecha={fecha} conEtiqueta />
        </div>
      </header>
      <HojaCuadro
        fecha={fecha}
        productos={ordenExcel}
        sucursales={dia.sucursales}
        celdas={dia.celdas}
        principal={{
          id: dia.principalId,
          sinDecorar: dia.sinDecorar,
          decorado: dia.decorado,
          restante: dia.restante,
          noDecorarUltima: dia.noDecorarUltima,
          saldo: dia.saldoPrincipal,
          cambios: dia.cambios,
        }}
        batidas={batidas}
        pedidos={dia.pedidos}
        mandarOverride={dia.mandarOverride}
        arrastre={dia.arrastre}
      />
    </article>
  );
}
