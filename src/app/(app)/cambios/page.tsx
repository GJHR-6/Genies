import { createClient } from "@/lib/supabase/server";
import { hoyTegucigalpa, formatoLargo } from "@/lib/fechas";
import { ordenarSucursales } from "@/lib/orden-sucursales";
import { describir, NOMBRE_TABLA, type FilaRegistro } from "@/lib/registro-cambios";
import { Aviso } from "@/components/encabezado-seccion";

export const dynamic = "force-dynamic";

type Params = { fecha?: string; usuario?: string; sucursal?: string };

/** Cuántas filas se muestran como máximo (las más nuevas primero). */
const TOPE = 500;

const NOMBRE_ROL: Record<string, string> = {
  admin: "Administración",
  supervisor: "Supervisión",
  despacho: "Despacho",
  principal: "Principal",
  tienda: "Tienda",
};

/**
 * Registro de cambios (30 nov 2026): quién anotó o cambió qué y cuándo.
 * Lo escribe la base misma (trigger `registrar_cambio`); solo
 * administración lo ve (RLS).
 */
export default async function CambiosPage({ searchParams }: { searchParams: Promise<Params> }) {
  const params = await searchParams;
  const hoy = hoyTegucigalpa();
  const fecha = /^\d{4}-\d{2}-\d{2}$/.test(params.fecha ?? "") && params.fecha! <= hoy ? params.fecha! : hoy;
  const usuarioId = params.usuario || null;
  const sucursalId = Number.parseInt(params.sucursal ?? "", 10);

  const supabase = await createClient();
  // El día en hora de Honduras (UTC−6, sin horario de verano).
  let consulta = supabase
    .from("registro_cambios")
    .select("id, cuando, usuario_id, usuario, rol, tabla, accion, fecha, sucursal_id, producto_id, cambios")
    .gte("cuando", `${fecha}T00:00:00-06:00`)
    .lte("cuando", `${fecha}T23:59:59.999-06:00`)
    .order("cuando", { ascending: false })
    .limit(TOPE);
  if (usuarioId) consulta = consulta.eq("usuario_id", usuarioId);
  if (Number.isFinite(sucursalId)) consulta = consulta.eq("sucursal_id", sucursalId);

  const [registroRes, sucursalesRes, productosRes, personasRes] = await Promise.all([
    consulta,
    supabase.from("sucursales").select("id, nombre").eq("activa", true).order("id"),
    supabase.from("productos").select("id, nombre, tamano"),
    // Quiénes cambiaron algo ese día (para el filtro).
    supabase
      .from("registro_cambios")
      .select("usuario_id, usuario")
      .gte("cuando", `${fecha}T00:00:00-06:00`)
      .lte("cuando", `${fecha}T23:59:59.999-06:00`)
      .not("usuario_id", "is", null)
      .limit(2000),
  ]);

  const sucursales = ordenarSucursales(sucursalesRes.data ?? []);
  const nombreSucursal = new Map(sucursales.map((s) => [s.id, s.nombre]));
  const nombreProducto = new Map(
    (productosRes.data ?? []).map((p) => [p.id, `${p.nombre}${p.tamano ? ` · ${p.tamano}` : ""}`])
  );
  const personas = [
    ...new Map((personasRes.data ?? []).map((p) => [p.usuario_id!, p.usuario ?? "Sin nombre"])).entries(),
  ].sort((a, b) => a[1].localeCompare(b[1], "es"));
  const filas = registroRes.data ?? [];
  const hora = new Intl.DateTimeFormat("es-HN", {
    hour: "numeric",
    minute: "2-digit",
    timeZone: "America/Tegucigalpa",
  });

  return (
    <section className="flex flex-col gap-4">
      <div>
        <h1 className="text-2xl font-bold">Registro de cambios</h1>
        <p className="text-sm text-muted-foreground">
          Quién anotó o cambió qué, y cuándo. Lo guarda el sistema solo; nadie lo puede editar.
        </p>
      </div>

      <form method="get" className="flex flex-wrap items-end gap-2 rounded-lg border bg-card p-3 print:hidden">
        <label className="flex flex-col gap-1 text-xs text-muted-foreground">
          Día
          <input
            type="date"
            name="fecha"
            defaultValue={fecha}
            max={hoy}
            className="h-10 rounded-md border bg-background px-2 text-sm text-foreground"
          />
        </label>
        <label className="flex flex-col gap-1 text-xs text-muted-foreground">
          Persona
          <select
            name="usuario"
            defaultValue={usuarioId ?? ""}
            className="h-10 rounded-md border bg-background px-2 text-sm text-foreground"
          >
            <option value="">Todas</option>
            {personas.map(([id, nombre]) => (
              <option key={id} value={id}>
                {nombre}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-xs text-muted-foreground">
          Sucursal
          <select
            name="sucursal"
            defaultValue={Number.isFinite(sucursalId) ? sucursalId : ""}
            className="h-10 rounded-md border bg-background px-2 text-sm text-foreground"
          >
            <option value="">Todas</option>
            {sucursales.map((s) => (
              <option key={s.id} value={s.id}>
                {s.nombre}
              </option>
            ))}
          </select>
        </label>
        <button
          type="submit"
          className="h-10 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
        >
          Ver
        </button>
      </form>

      <p className="text-sm text-muted-foreground first-letter:uppercase">
        {formatoLargo(fecha)} · {filas.length === TOPE ? `los últimos ${TOPE} cambios` : `${filas.length} cambios`}
      </p>

      {registroRes.error ? (
        <Aviso tipo="error">No se pudo cargar el registro. Revisá que haya internet y recargá la página.</Aviso>
      ) : filas.length === 0 ? (
        <p className="rounded-md border border-dashed p-4 text-sm text-muted-foreground">
          Ese día no hubo cambios con estos filtros.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="border-b bg-muted/50 text-left text-xs text-muted-foreground">
                <th className="px-3 py-2 font-semibold">Hora</th>
                <th className="px-3 py-2 font-semibold">Quién</th>
                <th className="px-3 py-2 font-semibold">Dónde</th>
                <th className="px-3 py-2 font-semibold">Producto</th>
                <th className="px-3 py-2 font-semibold">Qué cambió</th>
              </tr>
            </thead>
            <tbody>
              {filas.map((f) => (
                <tr key={f.id} className="border-b align-top last:border-b-0">
                  <td className="whitespace-nowrap px-3 py-1.5 tabular-nums">{hora.format(new Date(f.cuando))}</td>
                  <td className="px-3 py-1.5">
                    <span className="font-medium">{f.usuario ?? "Sistema"}</span>
                    {f.rol && (
                      <span className="block text-xs text-muted-foreground">{NOMBRE_ROL[f.rol] ?? f.rol}</span>
                    )}
                  </td>
                  <td className="px-3 py-1.5">
                    {NOMBRE_TABLA[f.tabla] ?? f.tabla}
                    {f.sucursal_id !== null && (
                      <span className="block text-xs text-muted-foreground">
                        {nombreSucursal.get(f.sucursal_id) ?? `Sucursal ${f.sucursal_id}`}
                        {f.fecha && f.fecha !== fecha ? ` · día ${f.fecha.slice(8, 10)}/${f.fecha.slice(5, 7)}` : ""}
                      </span>
                    )}
                  </td>
                  <td className="px-3 py-1.5">{f.producto_id ? (nombreProducto.get(f.producto_id) ?? `#${f.producto_id}`) : ""}</td>
                  <td className="px-3 py-1.5">
                    {describir({
                      tabla: f.tabla,
                      accion: f.accion as FilaRegistro["accion"],
                      cambios: (f.cambios ?? {}) as Record<string, unknown>,
                    }).map((linea, i) => (
                      <span key={i} className="block">
                        {linea}
                      </span>
                    ))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
