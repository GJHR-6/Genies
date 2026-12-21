import { cn } from "@/lib/utils";
import { createClient } from "@/lib/supabase/server";
import { hoyTegucigalpa, fechaElegida, formatoLargo } from "@/lib/fechas";
import { ElegirDia } from "@/components/elegir-dia";
import {
  cargarSugeridosDelDia,
  diaSemana,
  type ProductoSugerido,
  type SugeridosDelDia,
} from "@/lib/sugeridos";
import { colorDelDia } from "@/lib/color-dia";
import { noAbre } from "@/lib/dias-cerrados";
import { ChipColorDia } from "@/components/color-dia";
import { Aviso, EncabezadoSeccion } from "@/components/encabezado-seccion";
import { GRUPO_HOY } from "@/lib/grupos";
import { Fragment } from "react";
import Link from "next/link";
import { Truck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { compararProductos } from "@/lib/orden-productos";
import { OpcionesImpresion } from "./opciones-impresion";
import { MAX_BATIDAS, batidasDelCuadro } from "@/lib/batidas";
import type { DatosBatidas } from "./hoja-cuadro";
import { CuadroCompleto, cargarDatosBatidas } from "./cuadro-completo";
import { esPorcion } from "@/lib/porciones";
import { agruparChocolateFrio, sumarVainillaFrio } from "@/lib/chocolate-frio";

export const dynamic = "force-dynamic";

type Cuadro = {
  titulo: string;
  /** Va en la página compartida (Carolina y Silvia, Silvia y Audry). */
  juntas?: boolean;
  encargadas: string | null;
  /** Productos del cuadro con lo de hoy (PROD o DEC; 0 = nada) y sus batidas. */
  filas: {
    producto: ProductoSugerido;
    cantidad: number;
    batidas: readonly number[];
    /** Sección propia (si no, la del producto): «PARA DECORAR». */
    seccion?: string;
    /** Mínimo ya calculado (filas agrupadas, como «CHOCOLATE FRÍO 6»). */
    minimo?: number | null;
    /** Fila de suma (como «Total vainilla frío 6»). */
    total?: boolean;
  }[];
};

/**
 * Hoja de Decoración (15 dic, pedido de la dueña): llega hasta QUEQUITOS
 * CHOCOLATE (6); lo que va después en la lista no sale ahí (lo de repostería
 * fría y demás lo decora una pastelera en su hoja).
 */
const ULTIMO_DE_DECORACION = 42;
/**
 * Al imprimir, Carolina y Silvia (4B / 5B), Silvia (5B) y Audry (5) van juntas
 * en una página (15 dic, pedido de la dueña), en dos columnas: son hojas
 * chicas y angostas.
 */
const AREAS_JUNTAS = new Set([10, 8, 6]);

/** Junta en un grupo las hojas seguidas que van en la página compartida. */
function gruposDeHojas(cuadros: Cuadro[]): Cuadro[][] {
  const grupos: Cuadro[][] = [];
  for (const c of cuadros) {
    const ultimo = grupos[grupos.length - 1];
    if (c.juntas && ultimo?.[0].juntas) ultimo.push(c);
    else grupos.push([c]);
  }
  return grupos;
}

/** Columnas de la semana, como la hoja de papel (1 = lunes … 6 = sábado). */
const DIAS_SEMANA = [
  [1, "Lunes"],
  [2, "Martes"],
  [3, "Miércoles"],
  [4, "Jueves"],
  [5, "Viernes"],
  [6, "Sábado"],
] as const;
/** Renglones vacíos al final, para anotar a mano. */
const RENGLONES_EXTRA = 2;

/** Qué se ve (y se imprime): el cuadro completo, las hojas por área o todo. */
type Ver = "todo" | "completo" | "areas";
const OPCIONES_VER: { valor: Ver; etiqueta: string }[] = [
  { valor: "completo", etiqueta: "Cuadro completo" },
  { valor: "areas", etiqueta: "Hoja de cada pastelera" },
  { valor: "todo", etiqueta: "Todo" },
];

export default async function CuadrosPage({
  searchParams,
}: {
  searchParams: Promise<{ fecha?: string; ver?: string }>;
}) {
  const supabase = await createClient();
  const params = await searchParams;
  // Hoy, o un día anterior para revisarlo o reimprimirlo (?fecha=).
  const hoy = hoyTegucigalpa();
  const fecha = fechaElegida(params.fecha, hoy);
  const ver: Ver = params.ver === "completo" || params.ver === "areas" ? params.ver : "todo";
  // El domingo no lleva color (7 dic) pero sí tiene cuadro: se prepara lo
  // del lunes.
  const color = colorDelDia(fecha);

  let dia: SugeridosDelDia;
  let areas: { id: number; nombre: string; encargadas: string }[];
  let areaDecoracionId: number | null = null;
  let cerradas = new Set<number>();
  let batidas: DatosBatidas;
  try {
    const [diaCargado, areasRes, cierresRes] = await Promise.all([
      cargarSugeridosDelDia(supabase, fecha),
      supabase
        .from("areas_produccion")
        .select("id, nombre, encargadas, es_decoracion, pasteleras(nombre, activa, orden)")
        .eq("activa", true)
        .order("orden"),
      supabase
        .from("cierres_dia")
        .select("sucursal_id")
        .eq("fecha", fecha)
        .eq("estado", "cerrado"),
    ]);
    if (areasRes.error) throw new Error(areasRes.error.message);
    if (cierresRes.error) throw new Error(cierresRes.error.message);
    dia = diaCargado;
    batidas = await cargarDatosBatidas(supabase, fecha, dia);
    // Encargadas = pasteleras activas del área (si no hay, el texto original).
    // El área Decoración no tiene cuadro de producción: sus productos solo
    // se decoran (salen en el cuadro de Decoración).
    areaDecoracionId = areasRes.data.find((a) => a.es_decoracion)?.id ?? null;
    areas = areasRes.data.filter((a) => !a.es_decoracion).map((a) => {
      const activas = [...(a.pasteleras ?? [])]
        .filter((p) => p.activa)
        .sort((x, y) => x.orden - y.orden)
        .map((p) => p.nombre);
      return {
        id: a.id,
        nombre: a.nombre,
        encargadas:
          activas.length > 0
            ? activas.join(activas.length === 2 ? " y " : ", ")
            : a.encargadas,
      };
    });
    cerradas = new Set((cierresRes.data ?? []).map((c) => c.sucursal_id));
  } catch {
    return (
      <section className="flex flex-col gap-4">
        <EncabezadoSeccion grupo={GRUPO_HOY} actual="cuadros" />
        <Aviso tipo="error">
          No se pudieron cargar los cuadros. Revisá que haya internet y recargá
          la página.
        </Aviso>
      </section>
    );
  }

  const { productos, sucursales, celdas } = dia;
  // El domingo no cuentan las que no abren (Principal y Chalets).
  const pendientes = sucursales.filter(
    (s) => !cerradas.has(s.id) && !noAbre({ ...s, es_principal: s.id === dia.principalId }, fecha)
  ).length;

  // Solo para avisar si todavía no hay objetivos cargados.
  const conRegla = productos.filter((p) =>
    sucursales.some((s) => celdas[`${p.id}-${s.id}`] !== undefined)
  );
  // Primero el cuadro completo (HojaCuadro): todos los productos en el
  // orden del Excel, como INVENTARIO DIARIO, para llenar y revisar el
  // SALDO. Después, uno por área.
  const ordenExcel = [...productos].sort(compararProductos);

  // Cuadros por área (3 nov 2026), como la hoja de papel de las pasteleras:
  // MÍNIMO (objetivo de Principal) · PRODUCTO · lunes a sábado con PROD.
  // para llenar a mano (el SALDO solo va en Decoración: 10 nov). En el día de hoy, PROD. ya trae lo que se
  // manda a hacer = PROD de las batidas del cuadro completo (automático en
  // la batida 1 + lo cambiado a mano); en Decoración, el DEC.
  const efectivas = batidasDelCuadro({
    productos,
    prodAutomatico: new Map(
      Object.entries(batidas.prodAutomatico).map(([id, fila]) => [Number(id), fila])
    ),
    sinDecorar: dia.sinDecorar,
    ajustes: batidas.ajustes,
    noDecorarUltima: new Set(dia.noDecorarUltima),
  });
  const suma = (fila: readonly number[] | undefined) =>
    (fila ?? []).reduce((t, c) => t + c, 0);
  const filasDe = (
    lista: ProductoSugerido[],
    porProducto: ReadonlyMap<number, readonly number[]>,
    soloConCantidad = false
  ) =>
    lista
      // Las porciones solo las ve administración (cuadro completo).
      .filter((producto) => !esPorcion(producto))
      .map((producto) => ({
        producto,
        cantidad: suma(porProducto.get(producto.id)),
        batidas: porProducto.get(producto.id) ?? [],
      }))
      .filter((f) => !soloConCantidad || f.cantidad > 0);
  const minimoDe = (id: number) =>
    dia.principalId === null ? null : (celdas[`${id}-${dia.principalId}`]?.objetivo ?? null);
  // El domingo se prepara lo del lunes (sin color): va en la columna Lunes.
  const hoySemana = diaSemana(fecha) || 1;
  // Al imprimir, solo el día de hoy (26 nov: ahorrar papel); en pantalla,
  // toda la semana.
  const OTRO_DIA = "print:hidden";
  // Columna final con un cuadrito para marcar al confirmar (10 dic): solo al imprimir.
  const CHECK = "hidden w-8 text-center print:table-cell";

  // Lo que decora una pastelera (Catálogos → Productos → «¿Quién lo
  // decora?», 17 nov) sale al final de su hoja, en «Para decorar», con el
  // DEC por batida; no en el cuadro general de Decoración.
  const idsAreas = new Set(areas.map((a) => a.id));
  const ordenTopeDecoracion =
    ordenExcel.find((p) => p.id === ULTIMO_DE_DECORACION)?.orden ?? Number.POSITIVE_INFINITY;
  const decoraPastelera = (p: ProductoSugerido) =>
    p.area_decoracion_id !== null && idsAreas.has(p.area_decoracion_id);
  const cuadros: Cuadro[] = areas.map((a) => ({
    titulo: a.nombre,
    juntas: AREAS_JUNTAS.has(a.id),
    encargadas: a.encargadas,
    filas: [
      // Chocolate frío (chocoalemán, chococrema, selva negra, chocoalmendra)
      // junto por tamaño: misma masa (10 dic).
      // Vainilla frío (cookies, durazno chantilly): cada uno en su fila y
      // su total por tamaño debajo.
      ...sumarVainillaFrio(
        agruparChocolateFrio(
          filasDe(
            ordenExcel.filter((p) => p.area_id === a.id),
            efectivas.prod
          ),
          minimoDe
        ),
        minimoDe
      ),
      ...filasDe(
        ordenExcel.filter((p) => p.lleva_decoracion && p.area_decoracion_id === a.id),
        efectivas.dec
      ).map((f) => ({ ...f, seccion: "PARA DECORAR" })),
    ],
  }));

  // Decoración no es un área: los productos que llevan decoración y lo que
  // haya en DEC (salvo lo que decora una pastelera en su hoja).
  cuadros.push({
    titulo: "Decoración",
    encargadas: null,
    filas: filasDe(
      ordenExcel.filter((p) => !decoraPastelera(p) && (p.orden ?? 0) <= ordenTopeDecoracion),
      efectivas.dec
    ).filter((f) => f.producto.lleva_decoracion || f.cantidad > 0),
  });

  // Incluye los de un área desactivada en Catálogos, para que no se pierdan.
  const idsPorArea = new Set(areas.map((a) => a.id));
  cuadros.push({
    titulo: "Sin área asignada",
    encargadas: null,
    filas: filasDe(
      ordenExcel.filter(
        (p) => (p.area_id === null || !idsPorArea.has(p.area_id)) && p.area_id !== areaDecoracionId
      ),
      efectivas.prod,
      true
    ),
  });
  const conTrabajo = cuadros.filter((c) => c.filas.length > 0);
  const hayBatidas = efectivas.prod.size > 0;

  /** La hoja (cuadro) de un área, como la hoja de papel. */
  const hoja = (cuadro: Cuadro) => {
        const esDecoracion = cuadro.titulo === "Decoración";
        // Secciones (VAINILLA, CHOCOLATE…) en el orden del Excel.
        const secciones: { nombre: string; filas: Cuadro["filas"] }[] = [];
        for (const f of cuadro.filas) {
          const nombre = f.seccion ?? f.producto.categoria ?? "OTROS";
          const ultima = secciones[secciones.length - 1];
          if (ultima?.nombre === nombre) ultima.filas.push(f);
          else secciones.push({ nombre, filas: [f] });
        }
        const borde = "border border-border print:border-black";
        const hoyClase = "bg-primary/10 print:bg-black/10";
        // Una casilla por batida (12 nov), tantas como se usan hoy en el
        // cuadro (mínimo 2): PROD en producción, DEC en decoración, que
        // además lleva SALDO al final de cada día.
        const usadas = Math.max(
          0,
          ...cuadro.filas.map((f) => {
            let ultima = 0;
            f.batidas.forEach((c, i) => {
              if (c > 0) ultima = i + 1;
            });
            return ultima;
          })
        );
        const numBatidas = Math.min(Math.max(usadas, 2), MAX_BATIDAS);
        const porDia = esDecoracion ? numBatidas + 1 : numBatidas;
        const sumaBatidas = (filas: Cuadro["filas"]) =>
          Array.from({ length: MAX_BATIDAS }, (_, i) =>
            // Las filas de suma (Total vainilla frío) no se cuentan dos veces.
            filas.reduce((t, f) => t + (f.total ? 0 : (f.batidas[i] ?? 0)), 0)
          );
        // Lo que va hoy en las casillas del día.
        const deHoy = (batidas: readonly number[]): React.ReactNode[] =>
          // La casilla SALDO (decoración) se llena a mano.
          // Hoy, nada = 0 (nunca vacío); los demás días quedan en blanco
          // para anotar a mano.
          [...Array.from({ length: numBatidas }, (_, i) => batidas[i] || 0), ...(esDecoracion ? [null] : [])];
        const celdasDias = (hoy: React.ReactNode[] | null, clase = "") =>
          DIAS_SEMANA.map(([n]) => (
            <Fragment key={n}>
              {Array.from({ length: porDia }, (_, i) => (
                <td
                  key={i}
                  className={`${borde} h-8 w-10 print:h-5 px-1 text-right tabular-nums ${n === hoySemana ? `${hoyClase} ${clase}` : OTRO_DIA}`}
                >
                  {n === hoySemana && hoy ? hoy[i] : null}
                </td>
              ))}
            </Fragment>
          ));
        return (
        <article
          key={cuadro.titulo}
          // Al imprimir, varias hojas por página si caben (10 dic: ahorrar
          // papel); una hoja no se corta salvo que no quepa en una página.
          className={cn(
            "hoja-pastelera break-inside-avoid rounded-lg border bg-card p-4 print:mb-4 print:rounded-none print:border-0 print:p-0",
            cuadro.juntas && "print:mb-4 print:break-inside-avoid-column"
          )}
        >
          <header
            className={cn(
              "mb-3 flex items-baseline justify-between gap-2 border-b pb-2 print:mb-2 print:border-black print:pb-1",
              // En la página compartida (dos columnas) el día va debajo del título.
              cuadro.juntas && "print:flex-col print:gap-0"
            )}
          >
            <h2 className="text-lg font-bold">
              {esDecoracion
                ? "Cuadro de decoración"
                : `Cuadro de producción — ${cuadro.titulo}`}
              {cuadro.encargadas && (
                <span className="ml-2 text-base font-medium text-muted-foreground print:text-black/70">
                  {cuadro.encargadas}
                </span>
              )}
            </h2>
            <div className="flex items-center gap-3">
              <p className="text-sm text-muted-foreground print:text-black">
                Gennie&apos;s · {formatoLargo(fecha)}
              </p>
              <ChipColorDia fecha={fecha} conEtiqueta />
            </div>
          </header>
          <div className="overflow-x-auto print:overflow-visible">
          <table className="w-full min-w-[900px] border-collapse text-sm print:w-auto print:min-w-0 print:text-xs print:[&_tbody_td]:leading-5">
            <thead>
              <tr>
                <th rowSpan={2} className={`${borde} w-16 px-1 py-1 text-center font-semibold uppercase`}>
                  Mínimo
                </th>
                <th rowSpan={2} className={`${borde} px-2 py-1 text-left font-semibold uppercase`}>
                  Producto
                </th>
                {DIAS_SEMANA.map(([n, nombre]) => (
                  <th
                    key={n}
                    colSpan={porDia}
                    className={`${borde} px-1 py-1 text-center font-semibold uppercase ${n === hoySemana ? hoyClase : OTRO_DIA}`}
                  >
                    {nombre}
                    {n === hoySemana && <span className="sr-only"> (hoy)</span>}
                  </th>
                ))}
                {/* Check al confirmar (10 dic): solo al imprimir. */}
                <th rowSpan={2} className={`${borde} ${CHECK}`}>✓</th>
              </tr>
              <tr>
                {DIAS_SEMANA.map(([n]) => (
                  <Fragment key={n}>
                    {[
                      ...Array.from({ length: numBatidas }, (_, i) => `B${i + 1}`),
                      ...(esDecoracion ? ["SALDO"] : []),
                    ].map((titulo) => (
                      <th
                        key={titulo}
                        title={titulo.startsWith("B") ? `Batida ${titulo.slice(1)}` : undefined}
                        className={`${borde} px-1 py-0.5 text-center text-[11px] font-semibold ${n === hoySemana ? hoyClase : OTRO_DIA}`}
                      >
                        {titulo}
                      </th>
                    ))}
                  </Fragment>
                ))}
              </tr>
            </thead>
            <tbody>
              {secciones.map((seccion) => (
                <Fragment key={seccion.nombre}>
                  <tr className="bg-muted print:bg-black/25 [print-color-adjust:exact]">
                    <td colSpan={3 + DIAS_SEMANA.length * porDia} className={`${borde} py-0.5 print:py-0 px-2 text-xs font-bold uppercase tracking-wide`}>
                      {seccion.nombre}
                    </td>
                  </tr>
                  {/* Filas alternadas (11 dic, pedido de la dueña): una blanca y
                      una gris, para seguir la línea sin regla. */}
                  {seccion.filas.map(({ producto: p, batidas, minimo, total }, i) => (
                    <tr
                      key={p.id}
                      className={cn(
                        "[print-color-adjust:exact]",
                        total
                          ? "bg-muted/60 font-semibold print:hidden"
                          : i % 2 === 1 && "bg-secondary/40 print:bg-black/[0.12]"
                      )}
                    >
                      <td className={`${borde} px-1 text-right tabular-nums`}>
                        {(minimo !== undefined ? minimo : minimoDe(p.id)) || 0}
                      </td>
                      <td className={`${borde} px-2 font-bold print:whitespace-nowrap`}>
                        {p.nombre}
                        {p.tamano ? ` · ${p.tamano}` : ""}
                      </td>
                      {celdasDias(deHoy(batidas), "text-base font-bold whitespace-nowrap")}
                      <td className={`${borde} ${CHECK}`}>
                        <span aria-hidden className="inline-block size-3.5 border border-black align-middle" />
                      </td>
                    </tr>
                  ))}
                  {secciones.length > 1 && seccion.filas.length > 1 && (
                    <tr className="print:hidden">
                      <td className={borde} />
                      <td className={`${borde} px-2 text-xs font-bold first-letter:uppercase`}>
                        Total {seccion.nombre.toLowerCase()}
                      </td>
                      {celdasDias(
                        deHoy(sumaBatidas(seccion.filas)),
                        "font-semibold whitespace-nowrap"
                      )}
                      <td className={`${borde} ${CHECK}`} />
                    </tr>
                  )}
                </Fragment>
              ))}
              {Array.from({ length: RENGLONES_EXTRA }, (_, i) => (
                // Decoración no los imprime: con ellos se pasaba a otra hoja.
                <tr key={`extra-${i}`} className={cn(esDecoracion && "print:hidden")}>
                  <td className={`${borde} h-8 print:h-5`} />
                  <td className={borde} />
                  {celdasDias(null)}
                  <td className={`${borde} ${CHECK}`} />
                </tr>
              ))}
            </tbody>
            {/* Los totales (por sección y del cuadro) solo se ven en pantalla:
                impresos gastaban hojas (21 dic, pedido de la dueña). */}
            <tfoot className="print:hidden">
              <tr className="font-bold">
                <td className={borde} />
                <td className={`${borde} px-2 py-1`}>Total</td>
                {celdasDias(
                  deHoy(sumaBatidas(cuadro.filas)),
                  "text-base whitespace-nowrap"
                )}
                <td className={`${borde} ${CHECK}`} />
              </tr>
            </tfoot>
          </table>
          </div>
          <p className="mt-2 text-xs text-muted-foreground print:hidden">
            Mínimo = lo que Principal debe tener. Hoy{color ? ` (${color.nombre.toLowerCase()})` : ""}
            ya trae lo que hay que {esDecoracion ? "decorar" : "producir"}
, en una casilla por batida (B1, B2…){esDecoracion ? " y el SALDO al final" : ""}.
            <span className="print:hidden"> Los demás días se llenan a mano; al imprimir sale solo hoy.</span>
          </p>
        </article>
        );
  };

  return (
    <section className="flex flex-col gap-4 print:block">
      <EncabezadoSeccion
        grupo={GRUPO_HOY}
        actual="cuadros"
        detalle={
          <>
            <span className="first-letter:uppercase">{formatoLargo(fecha)}</span>
            <ChipColorDia fecha={fecha} />
          </>
        }
      >
        <Button asChild size="lg" variant="outline" className="print:hidden">
          <Link href={fecha === hoy ? "/cuadros/despacho" : `/cuadros/despacho?fecha=${fecha}`}>
            <Truck />
            Hoja de cada tienda
          </Link>
        </Button>
        <OpcionesImpresion
          texto="Imprimir…"
          partes={{ completo: ver !== "areas", areas: ver !== "completo" }}
        />
      </EncabezadoSeccion>

      <div className="flex flex-col gap-1.5 print:hidden">
        <p className="text-sm font-medium">¿Qué querés ver?</p>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Qué cuadros ver">
          {OPCIONES_VER.map((o) => {
            const query = new URLSearchParams();
            if (o.valor !== "todo") query.set("ver", o.valor);
            if (fecha !== hoy) query.set("fecha", fecha);
            const href = query.size ? `/cuadros?${query}` : "/cuadros";
            return (
              <Link
                key={o.valor}
                href={href}
                aria-current={ver === o.valor ? "page" : undefined}
                className={`inline-flex min-h-11 items-center rounded-full border px-4 text-sm font-medium transition-colors ${
                  ver === o.valor
                    ? "border-primary bg-primary text-primary-foreground"
                    : "bg-background hover:bg-accent"
                }`}
              >
                {o.etiqueta}
              </Link>
            );
          })}
        </div>
      </div>

      <ElegirDia
        fecha={fecha}
        hoy={hoy}
        ruta="/cuadros"
        conservar={ver === "todo" ? {} : { ver }}
      />
      {fecha !== hoy && (
        <Aviso tipo="info" className="print:hidden">
          Estás viendo un día anterior. Lo que cambies acá se guarda en ese día.
        </Aviso>
      )}

      {pendientes > 0 && (
        <Aviso tipo="aviso" className="print:hidden">
          {pendientes === 1
            ? "1 tienda todavía no termina su inventario"
            : `${pendientes} tiendas todavía no terminan su inventario`}
          : sus números pueden cambiar. Si imprimís ahora, revisalos después.
        </Aviso>
      )}

      {conRegla.length === 0 && (
        <Aviso tipo="info">
          Todavía no hay productos con objetivos. Agregalos en Catálogos →
          Objetivos por tienda.
        </Aviso>
      )}

      <p className="text-sm text-muted-foreground print:hidden">
        El cuadro completo es igual a INVENTARIO DIARIO del Excel: ahí se llena
        lo que hay en Principal, lo que va a cada tienda y las batidas. La hoja
        de cada pastelera es el cuadro de su área. Para imprimir, tocá
        «Imprimir…» y elegí qué.
      </p>

      {ver !== "areas" && <CuadroCompleto fecha={fecha} dia={dia} batidas={batidas} />}

      {ver !== "completo" && !hayBatidas && (
        <Aviso tipo="info" className="print:hidden">
          Los cuadros de cada área salen con lo que se manda a producir (PROD
          de las batidas del cuadro completo). Todavía no hay nada que producir
          hoy: se llena a medida que las tiendas anotan su inventario.
        </Aviso>
      )}

      {gruposDeHojas(ver === "completo" ? [] : conTrabajo).map((grupo) =>
        grupo.length === 1 ? (
          hoja(grupo[0])
        ) : (
          <div
            key={grupo[0].titulo}
            className="flex flex-col gap-4 print:block print:break-before-page print:columns-2 print:gap-x-6"
          >
            {grupo.map(hoja)}
          </div>
        )
      )}
    </section>
  );
}
