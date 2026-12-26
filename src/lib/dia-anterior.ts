import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/types";
import { diaAnterior } from "./fechas";

/**
 * El último día anterior a `fecha` en que alguien anotó algo. Normalmente es
 * ayer; si ayer fue feriado (nadie anotó) es el día de antes, y ese día
 * pasa a ser «el domingo» de hoy: de ahí salen lo de Principal, lo que no
 * se mandó y el saldo. Sin ningún día anterior, ayer.
 */
export async function ultimoDiaConDatos(
  supabase: SupabaseClient<Database>,
  fecha: string
): Promise<string> {
  const { data } = await supabase
    .from("movimientos_diarios")
    .select("fecha")
    .lt("fecha", fecha)
    .order("fecha", { ascending: false })
    .limit(1);
  return data?.[0]?.fecha ?? diaAnterior(fecha);
}
