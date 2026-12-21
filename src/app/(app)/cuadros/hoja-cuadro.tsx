"use client";

import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Aviso } from "@/components/encabezado-seccion";
import { datosDeFilaNueva, type CeldaSugerido, type ProductoSugerido } from "@/lib/sugeridos";
import {
  SECCIONES_CON_TOTAL,
  cuentaEnTotalSeccion,
  filaHojaCompleta,
  sumarFilas,
  type FilaHojaCompleta,
} from "@/lib/hoja-completa";
import {
  MAX_BATIDAS,
  MAX_LIBRAS_BATIDA,
  batidasDelCuadro,
  batidasUsadas,
  claveBatida,
  restanteAutomatico,
  type AjusteBatida,
} from "@/lib/batidas";
import { cn } from "@/lib/utils";
import { esPorcion } from "@/lib/porciones";

/**
 * Lo que se ve en lugar de "nada": 0, nunca una casilla vacía (16 nov). La
 * raya "—" queda solo para "la tienda no lleva ese producto".
 */
const CERO = "0";

/**
 * Fila separadora de cada sección: amarillo fuerte en todas (26 nov, pedido
 * de la clienta), para revisar el cuadro sección por sección. También se
 * imprime con color.
 */
const FILA_SECCION =
  "bg-yellow-300 text-black dark:bg-yellow-500/50 dark:text-foreground print:bg-yellow-200 [print-color-adjust:exact]";

type Sucursal = { id: number; nombre: string };

/*
 * Columnas de cada tienda (7 dic, la dueña ve con dificultad): cada tienda
 * es un bloque con línea gruesa del color de la marca a la izquierda y
 * fondo rosado suave en una sí y otra no; entre lo que se manda y el CM,
 * una línea punteada. Lo que se manda va en negrita, el CM en el rosado
 * oscuro de la marca y el sugerido en una etiqueta chica aparte.
 */
// `col-tienda`: columnas de cada tienda y su CM; al imprimir «Todo» en
// vertical se ocultan para que entre el resto del cuadro (10 dic).
const SEP_TIENDA = "col-tienda border-l-2 border-l-primary/35 print:border-l-black";
const SEP_CM = "col-tienda border-l border-dashed border-l-primary/25 print:border-l-black/40";
const franjaTienda = (i: number) => (i % 2 === 1 ? "bg-secondary/45 print:bg-transparent" : "");
const TEXTO_CM = "text-secondary-foreground";
/** DECO, SIN DECO e INV/TOTAL más grandes y gruesos (10 dic, pedido de la dueña). */
const NUM_PRINCIPAL = "celda-principal text-base font-extrabold";
/** TOTAL A ENVIAR más chico, para no confundirlo con el SALDO de al lado. */
const NUM_TOTAL_ENVIAR = "celda-total-enviar text-xs font-semibold";
/*
 * Libras por batida (7 dic: quedaban pegadas): cada batida con ancho mínimo
 * y línea punteada entre ellas; el bloque empieza con línea gruesa y fondo
 * suave. El ancho no lo achica la vista compacta de «Todo».
 */
const COL_LIBRAS =
  "col-sin-empaque min-w-[3.25rem] border-l border-dashed border-l-primary/25 bg-muted/50 print:min-w-0 print:border-l-black/40 print:bg-transparent";
/*
 * Al imprimir «Empaque» (10 dic) no salen TOTAL A ENVIAR, SALDO, RESTANTE,
 * SUGERIDO ni las libras (además de las tiendas y su CM).
 */
const SIN_EMPAQUE = "col-sin-empaque";
/** Columna final para marcar con un check al confirmar (solo al imprimir). */
const COL_CHECK = "hidden w-8 border-l text-center print:table-cell print:border-l-black";
function CasillaCheck() {
  return <span aria-hidden className="inline-block size-3.5 border border-black align-middle" />;
}
const SEP_LIBRAS = "border-l-2 border-solid border-l-primary/35 print:border-l-black";
/** «Total a enviar», en el rosado de la marca (antes amarillo). */
// Casilla angosta (10 dic): más chica que la del SALDO de al lado.
const COL_TOTAL_ENVIAR =
  "col-sin-empaque w-12 max-w-12 border-l-2 border-l-primary/35 bg-secondary !px-1 print:border-l-black print:bg-transparent";

/** Lo que Principal anotó hoy, para DECO / SIN DECO / INV/TOTAL y CM. */
export type DatosPrincipal = {
  id: number | null;
  sinDecorar: Record<number, number>;
  decorado: Record<number, number>;
  /** RESTANTE escrito a mano; si no hay, se calcula (`restanteDe`). */
  restante: Record<number, number>;
  /** Productos en los que la última producción no se decora. */
  noDecorarUltima: number[];
  saldo: Record<number, number>;
  cambios: Record<string, number>;
};

/**
 * Para DEC / PROD por batida (1–10): lo que se hornea (automático en la batida 1)
 * (T1–T4), las casillas cambiadas a mano y las libras de masa por unidad.
 */
export type DatosBatidas = {
  prodAutomatico: Record<number, number[]>;
  ajustes: AjusteBatida[];
  libras: Record<number, number>;
};

const indices = (n: number) => Array.from({ length: n }, (_, i) => i);

/** Libras de cada batida de un producto: lo que se hornea × libras por unidad. */
function librasProducto(
  libras: Record<number, number>,
  prodPorProducto: ReadonlyMap<number, number[]>,
  productoId: number
): number[] | null {
  const lb = libras[productoId];
  if (!lb) return null;
  const prod = prodPorProducto.get(productoId) ?? [];
  return indices(MAX_BATIDAS).map((i) => Math.round((prod[i] ?? 0) * lb * 100) / 100);
}

/** Suma batida por batida. */
function sumarTandas(listas: (readonly number[] | null | undefined)[]): number[] {
  return indices(MAX_BATIDAS).map((i) =>
    Math.round(listas.reduce((t, l) => t + (l?.[i] ?? 0), 0) * 100) / 100
  );
}

/**
 * Qué columnas se ven: Despacho (lo que hay en Principal y lo que va a
 * cada tienda), Producción (sin deco, sugerido, DEC / PROD y libras) o
 * Todo. Al imprimir siempre sale la hoja completa, como el Excel.
 */
type Vista = "despacho" | "produccion" | "todo";
const VISTAS: { valor: Vista; etiqueta: string }[] = [
  { valor: "despacho", etiqueta: "Despacho" },
  { valor: "produccion", etiqueta: "Producción" },
  { valor: "todo", etiqueta: "Todo" },
];
const CLAVE_VISTA = "genies:cuadro-vista";
/** Batidas que se ven aunque no se usen (un día normal). */
const MIN_BATIDAS_VISIBLES = 2;

type Props = {
  fecha: string;
  /** Ya vienen en el orden del Excel. */
  productos: ProductoSugerido[];
  sucursales: Sucursal[];
  celdas: Record<string, CeldaSugerido>;
  principal: DatosPrincipal;
  batidas: DatosBatidas;
  /** Pedido que anotó cada tienda hoy (`${productoId}-${sucursalId}`). */
  pedidos: Record<string, number>;
  /** Ajustes del admin a lo que se manda a cada tienda. */
  mandarOverride: Record<string, number>;
  /** Lo que no salió el día anterior (se suma a lo que se manda hoy). */
  arrastre?: Record<string, number>;
};

/**
 * Qué casilla se está escribiendo: lo que se manda a una tienda (ajuste
 * sobre su pedido), el CM de una tienda, el sugerido de Principal o
 * DECO / SIN DECO. DEC / PROD se escriben en sus casillas, una por batida.
 */
type Edicion =
  | { tipo: "enviar"; clave: string; valor: string }
  | { tipo: "cambio"; clave: string; valor: string }
  | { tipo: "mandar"; clave: string; valor: string }
  | { tipo: "decorado" | "sin_decorar" | "restante"; productoId: number; valor: string }
  | null;

const CAMPO_NUMERO = "h-8 w-16 text-right tabular-nums";

/**
 * Cuadro completo, igual que INVENTARIO DIARIO del Excel:
 * PRODUCTO · DECO · SIN DECO · INV/TOTAL · (tienda · CM)… · SALDO ·
 * DEC · PROD · Restante · Sugerido. DECO y SIN DECO se guardan en el inventario de
 * Principal de hoy; lo de cada tienda es su sugerido (override). El SALDO
 * se recalcula al instante.
 */
export function HojaCuadro({ fecha, productos, sucursales, celdas: celdasProp, principal, batidas, pedidos, mandarOverride: ajustesProp, arrastre = {} }: Props) {
  const supabase = useMemo(() => createClient(), []);
  const router = useRouter();
  const [celdas, setCeldas] = useState(celdasProp);
  const [decorado, setDecorado] = useState(principal.decorado);
  const [sinDecorar, setSinDecorar] = useState(principal.sinDecorar);
  const [restante, setRestante] = useState(principal.restante);
  const [noDecorarUltima, setNoDecorarUltima] = useState(() => new Set(principal.noDecorarUltima));
  const [mandarOverride, setMandarOverride] = useState(ajustesProp);
  const [cambios, setCambios] = useState(principal.cambios);
  const [ajustesBatida, setAjustesBatida] = useState(batidas.ajustes);
  const [edicion, setEdicion] = useState<Edicion>(null);
  const [errorGuardado, setErrorGuardado] = useState(false);
  const [batidasAgregadas, setBatidasAgregadas] = useState(0);
  // Pestaña Todo: DEC / PROD se ven como texto; al tocarlo se abren las
  // casillas de esa fila (y Enter baja a la de abajo).
  const [abiertaTodo, setAbiertaTodo] = useState<{
    productoId: number;
    tipo: AjusteBatida["tipo"];
    tanda: number;
  } | null>(null);

  // Cada tablet o computadora recuerda la pestaña (si falla, Despacho).
  const [vista, setVista] = useState<Vista>("despacho");
  useEffect(() => {
    try {
      const guardada = localStorage.getItem(CLAVE_VISTA);
      if (VISTAS.some((v) => v.valor === guardada)) {
        setVista(guardada as Vista);
      }
    } catch {
      /* sin almacenamiento: Despacho */
    }
  }, []);
  const cambiarVista = (v: Vista) => {
    setVista(v);
    try {
      localStorage.setItem(CLAVE_VISTA, v);
    } catch {
      /* sin almacenamiento: vale solo para esta visita */
    }
  };
  /**
   * Clases de una columna: escondida en pantalla si no es de la pestaña.
   * Al imprimir manda lo elegido en «Imprimir…» (10 dic): cada columna lleva
   * su grupo (`col-despacho`, `col-produccion`; las de solo «Todo»,
   * `col-todo`) y `globals.css` esconde los grupos que no se imprimen.
   */
  const col = (...grupos: Exclude<Vista, "todo">[]) =>
    cn(
      vista === "todo" || grupos.includes(vista as Exclude<Vista, "todo">) ? "" : "hidden",
      "print:table-cell",
      grupos.length > 0 ? grupos.map((g) => `col-${g}`).join(" ") : "col-todo"
    );

  // Al recargar (router.refresh) llegan los datos frescos del servidor.
  useEffect(() => setCeldas(celdasProp), [celdasProp]);
  useEffect(() => setDecorado(principal.decorado), [principal.decorado]);
  useEffect(() => setSinDecorar(principal.sinDecorar), [principal.sinDecorar]);
  useEffect(() => setRestante(principal.restante), [principal.restante]);
  useEffect(() => setNoDecorarUltima(new Set(principal.noDecorarUltima)), [principal.noDecorarUltima]);
  useEffect(() => setMandarOverride(ajustesProp), [ajustesProp]);
  useEffect(() => setCambios(principal.cambios), [principal.cambios]);
  useEffect(() => setAjustesBatida(batidas.ajustes), [batidas.ajustes]);

  // DEC 1 = sin decorar, DEC n+1 = PROD n; PROD = lo que se escribe; lo
  // cambiado a mano manda.
  const efectivas = useMemo(
    () =>
      batidasDelCuadro({
        productos,
        prodAutomatico: new Map(
          Object.entries(batidas.prodAutomatico).map(([id, fila]) => [Number(id), fila])
        ),
        sinDecorar,
        ajustes: ajustesBatida,
        noDecorarUltima,
      }),
    [productos, batidas.prodAutomatico, sinDecorar, ajustesBatida, noDecorarUltima]
  );
  /**
   * RESTANTE de cada producto: lo escrito a mano o, si no, lo que queda sin
   * decorar (sin decorar + PROD − DEC; ver `restanteAutomatico`).
   */
  const restanteDe = (productoId: number): { valor: number; automatico: boolean } =>
    restante[productoId] !== undefined
      ? { valor: restante[productoId], automatico: false }
      : {
          valor: restanteAutomatico({
            sinDecorar: sinDecorar[productoId] ?? 0,
            dec: efectivas.dec.get(productoId) ?? [],
            prod: efectivas.prod.get(productoId) ?? [],
            llevaDecoracion: productos.find((x) => x.id === productoId)?.lleva_decoracion ?? false,
          }),
          automatico: true,
        };
  const librasDe = (productoId: number) =>
    librasProducto(batidas.libras, efectivas.prod, productoId);
  // Se ven las batidas que se usan hoy (mínimo 2) más las agregadas con
  // «Agregar batida», hasta 10.
  // Una batida con algo escrito a mano (también un 0) sigue a la vista.
  const ultimaEscrita = ajustesBatida.reduce((m, a) => Math.max(m, a.tanda), 0);
  const numBatidas = Math.min(
    Math.max(
      batidasUsadas(efectivas.dec, efectivas.prod),
      MIN_BATIDAS_VISIBLES,
      batidasAgregadas,
      ultimaEscrita
    ),
    MAX_BATIDAS
  );
  const BATIDAS = indices(numBatidas);
  const agregarBatida = () => setBatidasAgregadas(Math.min(numBatidas + 1, MAX_BATIDAS));

  const usuario = async () => (await supabase.auth.getUser()).data.user?.id ?? null;

  /** Actualiza la fila de hoy; si no existe todavía, la crea con ese dato. */
  const guardarFila = async (
    sucursalId: number,
    productoId: number,
    cambios: {
      sugerido_override?: number | null;
      mandar_override?: number | null;
      cambio?: number;
      decorado?: number;
      sin_decorar?: number;
      restante?: number | null;
      no_decorar_ultima?: boolean;
    }
  ) => {
    const updated_by = await usuario();
    const updated_at = new Date().toISOString();
    const { data, error } = await supabase
      .from("movimientos_diarios")
      .update({ ...cambios, updated_at, updated_by })
      .eq("fecha", fecha)
      .eq("sucursal_id", sucursalId)
      .eq("producto_id", productoId)
      .select("id");
    if (error) throw new Error(error.message);
    if ((data ?? []).length > 0) return;
    // Quitar un ajuste que no existe: no hay nada que crear.
    if (cambios.sugerido_override === null || cambios.mandar_override === null) return;
    // La sucursal aún no capturó ese producto: crear la fila con el dato.
    const { error: errInserta } = await supabase.from("movimientos_diarios").insert({
      fecha,
      sucursal_id: sucursalId,
      producto_id: productoId,
      saldo_inicial: 0,
      ingreso: 0,
      devolucion: 0,
      pedido: 0,
      ...datosDeFilaNueva(sucursalId, productoId, {
        principalId: principal.id,
        decorado,
        sinDecorar,
        restante,
        noDecorarUltima: [...noDecorarUltima],
      }),
      ...cambios,
      updated_at,
      updated_by,
    });
    if (errInserta) throw new Error(errInserta.message);
  };

  /**
   * «Decorar la última» (10 dic): desmarcada = lo de la última batida de
   * PROD de ese producto no pasa a DEC (queda en RESTANTE). Se ve al
   * instante y se guarda en la fila de Principal; si falla, vuelve atrás.
   */
  const cambiarUltima = useMutation({
    mutationFn: async (c: { productoId: number; noDecorar: boolean }) => {
      if (principal.id === null) throw new Error("Sin Principal");
      await guardarFila(principal.id, c.productoId, { no_decorar_ultima: c.noDecorar });
    },
    onMutate: (c) => {
      setNoDecorarUltima((prev) => {
        const nuevo = new Set(prev);
        if (c.noDecorar) nuevo.add(c.productoId);
        else nuevo.delete(c.productoId);
        return nuevo;
      });
    },
    onError: (_e, c) => {
      setErrorGuardado(true);
      setNoDecorarUltima((prev) => {
        const nuevo = new Set(prev);
        if (c.noDecorar) nuevo.delete(c.productoId);
        else nuevo.add(c.productoId);
        return nuevo;
      });
    },
    onSuccess: () => setErrorGuardado(false),
  });

  const mutacion = useMutation({
    mutationFn: async (e: NonNullable<Edicion> & { numero: number | null }) => {
      if (e.tipo === "cambio") {
        const [productoId, sucursalId] = e.clave.split("-").map(Number);
        await guardarFila(sucursalId, productoId, { cambio: e.numero ?? 0 });
      } else if (e.tipo === "mandar" || e.tipo === "enviar") {
        const [productoId, sucursalId] = e.clave.split("-").map(Number);
        await guardarFila(
          sucursalId,
          productoId,
          e.tipo === "enviar" ? { mandar_override: e.numero } : { sugerido_override: e.numero }
        );
      } else {
        if (principal.id === null) throw new Error("Sin Principal");
        await guardarFila(
          principal.id,
          e.productoId,
          // RESTANTE vacío = null (no se anotó); DECO / SIN DECO vacío = 0.
          e.tipo === "restante" ? { restante: e.numero } : { [e.tipo]: e.numero ?? 0 }
        );
      }
    },
    onSuccess: (_d, e) => {
      setErrorGuardado(false);
      if (e.tipo === "cambio") {
        setCambios((prev) => {
          const { [e.clave]: _quitado, ...resto } = prev;
          void _quitado;
          return e.numero ? { ...resto, [e.clave]: e.numero } : resto;
        });
      } else if (e.tipo === "enviar") {
        setMandarOverride((prev) => {
          const { [e.clave]: _quitado, ...resto } = prev;
          void _quitado;
          return e.numero === null ? resto : { ...resto, [e.clave]: e.numero };
        });
      } else if (e.tipo === "mandar") {
        setCeldas((prev) => {
          const celda = prev[e.clave];
          if (!celda) return prev;
          return {
            ...prev,
            [e.clave]: {
              ...celda,
              esOverride: e.numero !== null,
              conCaptura: celda.conCaptura || e.numero !== null,
              sugerido: e.numero ?? Math.max(celda.objetivo - (celda.saldo ?? 0), 0),
            },
          };
        });
      } else if (e.tipo === "restante") {
        setRestante((prev) => {
          const { [e.productoId]: _quitado, ...resto } = prev;
          void _quitado;
          return e.numero === null ? resto : { ...resto, [e.productoId]: e.numero };
        });
      } else {
        const poner = e.tipo === "decorado" ? setDecorado : setSinDecorar;
        poner((prev) => {
          const { [e.productoId]: _quitado, ...resto } = prev;
          void _quitado;
          return e.numero ? { ...resto, [e.productoId]: e.numero } : resto;
        });
      }
      // Los cuadros por área (Hornear) salen del servidor.
      router.refresh();
    },
    onError: () => setErrorGuardado(true),
  });

  /**
   * Una casilla de DEC o PROD (1 dic: se escriben directo en la tabla y se
   * guardan al dar Enter o al salir). Número = a mano; null = vuelve a lo
   * automático (se borra el ajuste). Se ve al instante; si falla, aviso.
   */
  const guardarBatida = useMutation({
    mutationFn: async (c: { productoId: number; tipo: AjusteBatida["tipo"]; tanda: number; cantidad: number | null }) => {
      if (c.cantidad === null) {
        const { error } = await supabase
          .from("batidas_ajuste")
          .delete()
          .eq("fecha", fecha)
          .eq("producto_id", c.productoId)
          .eq("tipo", c.tipo)
          .eq("tanda", c.tanda);
        if (error) throw new Error(error.message);
        return;
      }
      const { error } = await supabase.from("batidas_ajuste").upsert(
        {
          fecha,
          producto_id: c.productoId,
          tipo: c.tipo,
          tanda: c.tanda,
          cantidad: c.cantidad,
          updated_at: new Date().toISOString(),
          updated_by: await usuario(),
        },
        { onConflict: "fecha,producto_id,tipo,tanda" }
      );
      if (error) throw new Error(error.message);
    },
    retry: 2,
    onMutate: (c) => {
      setAjustesBatida((prev) => [
        ...prev.filter((a) => !(a.producto_id === c.productoId && a.tipo === c.tipo && a.tanda === c.tanda)),
        ...(c.cantidad === null
          ? []
          : [{ producto_id: c.productoId, tipo: c.tipo, tanda: c.tanda, cantidad: c.cantidad }]),
      ]);
    },
    onSuccess: () => setErrorGuardado(false),
    onError: () => setErrorGuardado(true),
  });

  const confirmar = () => {
    if (!edicion) return;
    const texto = edicion.valor.trim();
    const numero = texto === "" ? null : parseInt(texto, 10);
    setEdicion(null);
    if (numero !== null && (!Number.isFinite(numero) || numero < 0)) return;
    if (edicion.tipo === "cambio") {
      if ((numero ?? 0) === (cambios[edicion.clave] ?? 0)) return;
    } else if (edicion.tipo === "enviar") {
      // Sin cambios: mismo ajuste, o se limpió sin haber ajuste.
      const ajuste = mandarOverride[edicion.clave];
      if (numero === null && ajuste === undefined) return;
      if (numero !== null && numero === ajuste) return;
    } else if (edicion.tipo === "mandar") {
      const celda = celdas[edicion.clave];
      if (!celda) return;
      // Sin cambios: mismo override, o se limpió sin haber override.
      if (numero === null && !celda.esOverride) return;
      if (numero !== null && celda.esOverride && numero === celda.sugerido) return;
    } else if (edicion.tipo === "restante") {
      if (numero === (restante[edicion.productoId] ?? null)) return;
    } else {
      const actual = (edicion.tipo === "decorado" ? decorado : sinDecorar)[edicion.productoId] ?? 0;
      if ((numero ?? 0) === actual) return;
    }
    mutacion.mutate({ ...edicion, numero });
  };

  // Principal no es columna de tienda (es DECO / SIN DECO / INV/TOTAL).
  // Su sugerido ya no se ve aparte (7 dic): solo suma en SUGERIDO.
  const tiendas = sucursales.filter((x) => x.id !== principal.id);

  const grupos = useMemo(() => {
    const porCategoria = new Map<string, ProductoSugerido[]>();
    for (const p of productos) {
      const cat = p.categoria ?? "OTROS";
      const lista = porCategoria.get(cat);
      if (lista) lista.push(p);
      else porCategoria.set(cat, [p]);
    }
    return [...porCategoria.entries()];
  }, [productos]);

  const edicionProps = { edicion, setEdicion, confirmar };
  // Orden de las filas, para que Enter baje al producto de abajo en Todo.
  const ordenFilas = grupos.flatMap(([, lista]) => lista.map((p) => p.id));
  /**
   * Filas que van al total de masa CHOCOLATE + MIXTO (10 dic, pedido de la
   * dueña): se juntan al pasar por esas dos secciones y el total sale
   * debajo de «Total MIXTO». Se rearma en cada render.
   */
  const masaChocoMixto: { p: ProductoSugerido; fila: FilaHojaCompleta; total: number }[] = [];
  // + 1: la columna del check (solo al imprimir).
  const columnas = 4 + tiendas.length * 2 + 5 + 1 + numBatidas + 1;
  /** Lo escrito a mano en cada casilla de DEC / PROD (clave de `claveBatida`). */
  const escritoBatida = new Map(
    ajustesBatida.map((a) => [claveBatida(a.producto_id, a.tipo, a.tanda), a.cantidad])
  );

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2 print:hidden">
        <div role="tablist" aria-label="Qué columnas ver" className="inline-flex rounded-lg border bg-muted/40 p-1">
          {VISTAS.map((v) => (
            <button
              key={v.valor}
              type="button"
              role="tab"
              aria-selected={vista === v.valor}
              onClick={() => cambiarVista(v.valor)}
              className={cn(
                "min-h-10 rounded-md px-4 text-sm font-semibold",
                vista === v.valor ? "bg-background text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground"
              )}
            >
              {v.etiqueta}
            </button>
          ))}
        </div>
        {vista !== "despacho" && (
          <div className="flex items-center gap-2 text-sm">
            <span className="text-muted-foreground">
              Batidas hoy: <span className="font-semibold text-foreground">{numBatidas}</span>
            </span>
            {numBatidas < MAX_BATIDAS && (
              <Button type="button" variant="outline" size="sm" onClick={agregarBatida}>
                + Batida
              </Button>
            )}
          </div>
        )}
      </div>

      <div className="rounded-2xl border bg-muted/40 p-4 text-sm print:hidden">
        {vista === "despacho" ? (
          <div className="grid gap-3 sm:grid-cols-2">
            <p className="sm:col-span-2">
              <span className="font-semibold">¿Para qué es esta pestaña?</span>{" "}
              <span className="text-muted-foreground">
                Para armar los envíos: muestra solo lo que va a cada tienda,
                sin las columnas de producción. Sirve para revisar o ajustar los
                pedidos antes de empacar.
              </span>
            </p>
            <p>
              <span className="font-semibold">Lo que va a cada tienda.</span>{" "}
              <span className="text-muted-foreground">
                Es el pedido que anotó la tienda (más lo que no salió ayer); abajo,
                en chico, su sugerido. Tocá un número para cambiarlo y presioná
                Enter; vacío = vuelve al pedido. CM = cambio de la tienda.
              </span>
            </p>
            <p>
              <span className="font-semibold">Total a enviar.</span>{" "}
              <span className="text-muted-foreground">
                La suma de lo que se manda a las cinco tiendas, sin los cambios.
                Deco, Sin deco y Saldo de Principal están en la pestaña Todo.
              </span>
            </p>
          </div>
        ) : vista === "todo" ? (
          <div className="grid gap-3 sm:grid-cols-3">
            <p>
              <span className="font-semibold">1. Lo que hay en Principal.</span>{" "}
              <span className="text-muted-foreground">
                Escribí DECO y SIN DECO (se guardan en el inventario de Principal
                de hoy). INV/TOTAL = DECO + SIN DECO.
              </span>
            </p>
            <p>
              <span className="font-semibold">2. Lo que va a cada tienda.</span>{" "}
              <span className="text-muted-foreground">
                Es el pedido que anotó la tienda; abajo, en chico, su sugerido.
                Tocá un número para cambiarlo y presioná Enter; vacío = vuelve al
                pedido. CM = cambio de la tienda (también se puede cambiar).
              </span>
            </p>
            <p>
              <span className="font-semibold">3. Revisá el SALDO.</span>{" "}
              <span className="text-muted-foreground">
                INV/TOTAL − lo que se manda (el CM no suma). En{" "}
                <span className="font-semibold text-destructive">rojo</span>,
                falta producto: hay que hornear o mandar menos.
              </span>
            </p>
          </div>
        ) : (
          <p className="text-muted-foreground">
            <span className="font-semibold text-foreground">DEC y PROD por batida</span>{" "}
            (una casilla por batida). En gris, lo automático: Dec 1 = lo que está sin
            decorar; lo de cada Prod se decora en la batida siguiente. PROD lo
            escribís vos (el Sugerido es solo de referencia). Escribí el número y dale Enter: se guarda y
            baja al producto de abajo. 0 en Dec = esa batida no se decora; borralo
            para volver a lo automático. «+ Batida» agrega otra (hasta {MAX_BATIDAS}). Las libras
            salen de Prod; en rojo, la batida que pasa de {MAX_LIBRAS_BATIDA} lb.
          </p>
        )}
        <p className="mt-2 text-xs text-muted-foreground">
          <span className="font-semibold text-primary">• 12</span> = cambiado a
          mano · <span className="italic">12</span> en cursiva = la tienda aún no
          anota ese producto · — = la tienda no lleva ese producto.
        </p>
      </div>

      {errorGuardado && (
        <Aviso tipo="error" className="print:hidden">
          No se pudo guardar el cambio. Revisá que haya internet e intentá de
          nuevo.
        </Aviso>
      )}

      {/* La tabla se desplaza dentro de su marco (alto de la pantalla) para que
          los títulos queden fijos arriba al bajar y la columna Producto a la
          izquierda al moverse de lado. Al imprimir, todo normal. */}
      <div className="max-h-[80vh] overflow-auto rounded-lg border print:max-h-none print:overflow-visible print:rounded-none print:border-0">
        <table
          className={cn(
            "tabla-cuadro w-full border-collapse text-sm print:min-w-0",
            // «Todo» tiene muchas columnas: más compacto para que entre en
            // pantalla sin mover de lado (26 nov). Al imprimir, igual que antes.
            vista === "todo" &&
              "text-[11px] [&_td]:px-1 [&_th]:px-1 [&_td_button]:min-w-8 [&_td_button]:px-0.5"
          )}
        >
          <thead className="sticky top-0 z-[2] bg-muted shadow-[0_1px_0_var(--border)] print:static print:bg-transparent print:shadow-none">
            <tr className="border-b bg-muted text-xs uppercase print:border-black print:bg-transparent">
              <th className="sticky left-0 z-[3] shadow-[1px_0_0_var(--border)] bg-muted px-3 py-2 text-left font-semibold print:static print:bg-transparent">
                Producto
              </th>
              <th className={cn("border-l px-2 py-2 text-right font-semibold", col())}>Deco</th>
              <th className={cn("px-2 py-2 text-right font-semibold", col("produccion"))}>Sin deco</th>
              <th className={cn("px-2 py-2 text-right font-semibold", col())}>Inv/Total</th>
              {tiendas.map((t, i) => (
                <Fragment key={t.id}>
                  <th className={cn(SEP_TIENDA, franjaTienda(i), "px-2 py-2 text-right font-bold", col("despacho"))}>
                    {t.nombre}
                  </th>
                  <th
                    className={cn(SEP_CM, franjaTienda(i), TEXTO_CM, "px-2 py-2 text-right font-semibold", col("despacho"))}
                    title={`Cambio de ${t.nombre}`}
                  >
                    CM
                  </th>
                </Fragment>
              ))}
              <th
                className={cn(COL_TOTAL_ENVIAR, "py-2 text-right text-[10px] font-bold leading-tight text-secondary-foreground", col("despacho"))}
                title="Suma de lo que se manda a las tiendas (sin los cambios)"
              >
                Total a enviar
              </th>
              <th
                className={cn(
                  COL_SALDO,
                  "bg-primary px-1.5 py-2 text-right font-bold uppercase text-primary-foreground print:bg-black/20 print:text-black",
                  col()
                )}
              >
                Saldo
              </th>
              <th
                className={cn("border-l px-2 py-2 text-left font-semibold", col("produccion"))}
                title="Cuánto se decora en cada batida: 1 = lo sin decorar; lo de cada PROD se decora en la batida siguiente"
              >
                Dec
                <span className="block font-normal normal-case">por batida</span>
              </th>
              <th
                className={cn("border-l px-2 py-2 text-left font-semibold", col("produccion"))}
                title="Cuánto se hornea en cada batida"
              >
                Prod
                <span className="block font-normal normal-case">por batida</span>
              </th>
              <th
                className={cn("border-l px-2 py-2 text-right font-semibold", SIN_EMPAQUE, col("produccion"))}
                title="Sobrantes. Se anota a mano (la fórmula está pendiente)"
              >
                Restante
              </th>
              <th
                className={cn("border-l px-2 py-2 text-right font-semibold", SIN_EMPAQUE, col("produccion"))}
                title="Lo que hay que tener listo: lo que se manda a las tiendas + lo que le falta a Principal. Solo de referencia: no cambia la producción."
              >
                Sugerido
              </th>
              {BATIDAS.map((i) => (
                <th
                  key={i}
                  className={cn(COL_LIBRAS, "px-2 py-2 text-right font-semibold", i === 0 && SEP_LIBRAS, col("produccion"))}
                  title={`Libras de masa en la batida ${i + 1} (máximo ${MAX_LIBRAS_BATIDA} lb)`}
                >
                  B{i + 1}
                  <span className="block font-normal normal-case">lb</span>
                </th>
              ))}
              <th className={cn(COL_CHECK, "py-2 font-semibold")} title="Para marcar al confirmar">
                ✓
              </th>
            </tr>
          </thead>
          <tbody>
            {grupos.map(([categoria, lista]) => {
              const filas = lista.map((p) => ({
                p,
                fila: filaHojaCompleta(
                  {
                    celdas,
                    sinDecorar,
                    decorado,
                    cambios,
                    pedidos,
                    mandarOverride,
                    arrastre,
                    saldoPrincipal: principal.saldo,
                    principalId: principal.id,
                  },
                  p,
                  tiendas
                ),
              }));
              // SUGERIDO (1 dic, solo de referencia): lo que hay que tener
              // listo = lo que se manda a las tiendas + lo que le falta a
              // Principal. No mueve la producción.
              const conTotal = filas.map((f) => ({
                ...f,
                total:
                  f.fila.tiendas.reduce((t, x) => t + (x.mandar ?? 0), 0) +
                  (celdas[`${f.p.id}-${principal.id}`]?.sugerido ?? 0),
              }));
              // Total de la sección de masa, sin porciones (como en el Excel).
              const paraTotal = SECCIONES_CON_TOTAL.includes(categoria.toUpperCase())
                ? conTotal.filter((f) => cuentaEnTotalSeccion(f.p))
                : [];
              const cat = categoria.toUpperCase();
              if (cat === "CHOCOLATE" || cat === "MIXTO") masaChocoMixto.push(...paraTotal);
              return (
                <Fragment key={categoria}>
                  <tr className={cn("border-y-2 border-yellow-500 print:border-black/60", FILA_SECCION)}>
                    <td colSpan={columnas} className="px-3 py-1.5 text-xs font-bold uppercase">
                      {/* El nombre de la sección queda a la vista al mover la tabla de lado. */}
                      <span className="sticky left-3 print:static">{categoria}</span>
                    </td>
                  </tr>
                  {conTotal.map(({ p, fila, total }) => {
                    const nombre = `${p.nombre}${p.tamano ? ` ${p.tamano}` : ""}`;
                    const editablePrincipal = principal.id !== null;
                    return (
                      <tr
                        key={p.id}
                        className={cn(
                          "border-b last:border-b-0 hover:bg-muted/20 print:border-black/40",
                          // Porciones (10 dic): color llamativo solo cuando hay
                          // que tener porciones listas; si no, sin color.
                          esPorcion(p) && total > 0 && "fila-porcion"
                        )}
                      >
                        <td className="sticky left-0 z-[1] shadow-[1px_0_0_var(--border)] bg-background px-3 py-1.5 font-bold print:static">
                          {p.nombre}
                          {p.tamano ? ` · ${p.tamano}` : ""}
                        </td>
                        {editablePrincipal ? (
                          <>
                            <CeldaPrincipal
                              campo="decorado"
                              producto={p.id}
                              // Sin nada anotado, los que no llevan decoración muestran su saldo.
                              valor={fila.deco ?? 0}
                              etiqueta={`Deco de ${nombre}`}
                              className={cn("border-l", NUM_PRINCIPAL, col())}
                              {...edicionProps}
                            />
                            <CeldaPrincipal
                              campo="sin_decorar"
                              producto={p.id}
                              valor={sinDecorar[p.id] ?? 0}
                              etiqueta={`Sin deco de ${nombre}`}
                              className={cn(NUM_PRINCIPAL, col("produccion"))}
                              {...edicionProps}
                            />
                          </>
                        ) : (
                          <>
                            <Numero
                              valor={fila.deco}
                              className={cn("border-l", NUM_PRINCIPAL, col())}
                              titulo="Saldo de Principal (sale de su inventario)"
                            />
                            <Numero valor={null} className={col("produccion")} />
                          </>
                        )}
                        <Numero valor={fila.invTotal} className={cn(NUM_PRINCIPAL, col())} />
                        {tiendas.map((t, i) => (
                          <Fragment key={t.id}>
                            <CeldaEnviar
                              clave={`${p.id}-${t.id}`}
                              tienda={fila.tiendas[i]}
                              etiqueta={`Lo que se manda de ${nombre} a ${t.nombre}`}
                              className={cn(SEP_TIENDA, franjaTienda(i), col("despacho"))}
                              {...edicionProps}
                            />
                            <CeldaEditable
                              editando={edicion?.tipo === "cambio" && edicion.clave === `${p.id}-${t.id}`}
                              valorEdicion={edicion?.valor ?? ""}
                              alEscribir={(v) => setEdicion({ tipo: "cambio", clave: `${p.id}-${t.id}`, valor: v })}
                              alTocar={() =>
                                setEdicion({
                                  tipo: "cambio",
                                  clave: `${p.id}-${t.id}`,
                                  valor: fila.tiendas[i].cm ? String(fila.tiendas[i].cm) : "",
                                })
                              }
                              valor={fila.tiendas[i].cm ?? 0}
                              etiqueta={`CM de ${nombre} en ${t.nombre}`}
                              className={cn(SEP_CM, franjaTienda(i), TEXTO_CM, col("despacho"))}
                              confirmar={confirmar}
                              cancelar={() => setEdicion(null)}
                            />
                          </Fragment>
                        ))}
                        <td
                          className={cn(
                            COL_TOTAL_ENVIAR,
                            NUM_TOTAL_ENVIAR,
                            "px-2 py-1.5 text-right tabular-nums",
                            col("despacho")
                          )}
                          title="Suma de lo que se manda a las tiendas (sin los cambios)"
                        >
                          {fila.tiendas.reduce((t, x) => t + (x.mandar ?? 0), 0)}
                        </td>
                        <td
                          className={cn(
                            COL_SALDO,
                            "px-1.5 py-1.5 text-right text-sm font-extrabold tabular-nums",
                            fila.saldo < 0 ? SALDO_FALTA : SALDO_BIEN,
                            col()
                          )}
                          title={fila.saldo < 0 ? `Faltan ${-fila.saldo}` : "Alcanza con lo que hay en Principal"}
                        >
                          {fila.saldo}
                        </td>
                        {(["decoracion", "produccion"] as const).map((clase) => (
                          <CeldaBatidas
                            key={clase}
                            productoId={p.id}
                            tipo={clase}
                            valores={(clase === "decoracion" ? efectivas.dec : efectivas.prod).get(p.id) ?? []}
                            escritos={escritoBatida}
                            numBatidas={numBatidas}
                            soloTexto={vista === "todo"}
                            abierta={
                              abiertaTodo?.productoId === p.id && abiertaTodo.tipo === clase
                                ? abiertaTodo.tanda
                                : null
                            }
                            alAbrir={(tanda) => setAbiertaTodo({ productoId: p.id, tipo: clase, tanda })}
                            alCerrar={() =>
                              setAbiertaTodo((a) =>
                                a?.productoId === p.id && a.tipo === clase ? null : a
                              )
                            }
                            alBajar={(tanda) => {
                              const siguiente = ordenFilas[ordenFilas.indexOf(p.id) + 1];
                              setAbiertaTodo(
                                siguiente === undefined ? null : { productoId: siguiente, tipo: clase, tanda }
                              );
                            }}
                            etiqueta={`${clase === "decoracion" ? "Dec" : "Prod"} de ${nombre}`}
                            alGuardar={(tanda, cantidad) =>
                              guardarBatida.mutate({ productoId: p.id, tipo: clase, tanda, cantidad })
                            }
                            ultima={
                              clase === "produccion" &&
                              editablePrincipal &&
                              p.lleva_decoracion &&
                              (efectivas.prod.get(p.id) ?? []).some((c) => c > 0)
                                ? {
                                    decorar: !noDecorarUltima.has(p.id),
                                    alCambiar: (decorar) =>
                                      cambiarUltima.mutate({ productoId: p.id, noDecorar: !decorar }),
                                  }
                                : undefined
                            }
                            className={cn("border-l", col("produccion"))}
                          />
                        ))}
                        {editablePrincipal ? (
                          <CeldaPrincipal
                            campo="restante"
                            producto={p.id}
                            valor={restanteDe(p.id).valor}
                            automatico={restanteDe(p.id).automatico}
                            etiqueta={`Restante de ${nombre}`}
                            className={cn("border-l", SIN_EMPAQUE, col("produccion"))}
                            {...edicionProps}
                          />
                        ) : (
                          <Numero valor={null} className={cn("border-l", SIN_EMPAQUE, col("produccion"))} />
                        )}
                        <td className={cn("border-l px-2 py-1.5 text-right font-semibold tabular-nums", SIN_EMPAQUE, col("produccion"))}>
                          {total || CERO}
                        </td>
                        <CeldasLibras libras={librasDe(p.id)} numBatidas={numBatidas} className={col("produccion")} />
                        <td className={cn(COL_CHECK, "py-1.5")}>
                          <CasillaCheck />
                        </td>
                      </tr>
                    );
                  })}
                  {paraTotal.length > 0 && (
                    <FilaTotalSeccion
                      categoria={categoria}
                      fila={sumarFilas(paraTotal.map((f) => f.fila))}
                      total={paraTotal.reduce((t, f) => t + f.total, 0)}
                      dec={sumarTandas(paraTotal.map((f) => efectivas.dec.get(f.p.id)))}
                      prod={sumarTandas(paraTotal.map((f) => efectivas.prod.get(f.p.id)))}
                      restante={paraTotal.reduce((t, f) => t + restanteDe(f.p.id).valor, 0)}
                      libras={sumarTandas(paraTotal.map((f) => librasDe(f.p.id)))}
                      numBatidas={numBatidas}
                      col={col}
                    />
                  )}
                  {cat === "MIXTO" && masaChocoMixto.length > 0 && (
                    <FilaTotalSeccion
                      categoria="CHOCOLATE + MIXTO"
                      fila={sumarFilas(masaChocoMixto.map((f) => f.fila))}
                      total={masaChocoMixto.reduce((t, f) => t + f.total, 0)}
                      dec={sumarTandas(masaChocoMixto.map((f) => efectivas.dec.get(f.p.id)))}
                      prod={sumarTandas(masaChocoMixto.map((f) => efectivas.prod.get(f.p.id)))}
                      restante={masaChocoMixto.reduce((t, f) => t + restanteDe(f.p.id).valor, 0)}
                      libras={sumarTandas(masaChocoMixto.map((f) => librasDe(f.p.id)))}
                      numBatidas={numBatidas}
                      col={col}
                    />
                  )}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>

    </div>
  );
}

/** Total de la sección (sin porciones), al final de VAINILLA, CHOCOLATE y MIXTO. */
function FilaTotalSeccion({
  categoria,
  fila,
  total,
  dec,
  prod,
  restante,
  libras,
  numBatidas,
  col,
}: {
  categoria: string;
  fila: FilaHojaCompleta;
  total: number;
  dec: number[];
  prod: number[];
  restante: number;
  libras: number[];
  numBatidas: number;
  col: (...grupos: Exclude<Vista, "todo">[]) => string;
}) {
  return (
    <tr className="border-b-2 border-foreground/30 bg-muted/50 font-bold print:border-black print:bg-black/10">
      <td
        className="sticky left-0 z-[1] shadow-[1px_0_0_var(--border)] bg-muted px-3 py-1.5 print:static print:bg-transparent"
        title="Suma de la sección sin contar porciones"
      >
        Total {categoria}
        <span className="block text-xs font-normal text-muted-foreground">sin porciones</span>
      </td>
      <Numero valor={fila.deco} className={cn("border-l", NUM_PRINCIPAL, col())} />
      <Numero valor={fila.sinDeco} className={cn(NUM_PRINCIPAL, col("produccion"))} />
      <Numero valor={fila.invTotal} className={cn(NUM_PRINCIPAL, col())} />
      {fila.tiendas.map((t, i) => (
        <Fragment key={t.sucursalId}>
          <Numero valor={t.mandar} className={cn(SEP_TIENDA, franjaTienda(i), "font-bold", col("despacho"))} />
          <Numero valor={t.cm} className={cn(SEP_CM, franjaTienda(i), TEXTO_CM, col("despacho"))} />
        </Fragment>
      ))}
      <Numero
        valor={fila.tiendas.reduce((t, x) => t + (x.mandar ?? 0), 0)}
        className={cn(COL_TOTAL_ENVIAR, NUM_TOTAL_ENVIAR, col("despacho"))}
      />
      <td
        className={cn(
          COL_SALDO,
          "px-1.5 py-1.5 text-right text-sm font-extrabold tabular-nums",
          fila.saldo < 0 ? SALDO_FALTA : SALDO_BIEN,
          col()
        )}
      >
        {fila.saldo}
      </td>
      <Texto valor={tandasVisibles(dec, numBatidas)} className={cn("border-l", col("produccion"))} />
      <Texto valor={tandasVisibles(prod, numBatidas)} className={cn("border-l", col("produccion"))} />
      <Numero valor={restante || null} className={cn("border-l font-bold", SIN_EMPAQUE, col("produccion"))} />
      <td className={cn("border-l px-2 py-1.5 text-right tabular-nums", SIN_EMPAQUE, col("produccion"))}>{total || ""}</td>
      <CeldasLibras libras={libras} total numBatidas={numBatidas} className={col("produccion")} />
      <td className={COL_CHECK} />
    </tr>
  );
}

/** DEC / PROD por batida ("21*6"), como en el Excel. */
function Texto({ valor, className }: { valor: string; className?: string }) {
  return (
    <td className={cn("whitespace-nowrap px-2 py-1.5 text-left tabular-nums", className)}>
      {valor || CERO}
    </td>
  );
}

/** Cantidades de las batidas que se ven hoy, con sus ceros: "11*0", "0*20". */
function tandasVisibles(cantidades: readonly number[], numBatidas: number): string {
  return indices(numBatidas)
    .map((i) => cantidades[i] ?? 0)
    .join("*");
}

/**
 * DEC o PROD de un producto: una casilla por batida, directo en la tabla
 * (1 dic, pedido de la dueña: sin panel). En gris lo automático; lo escrito
 * a mano, en color. Enter guarda y baja a la misma batida del producto de
 * abajo; vacío = vuelve a lo automático. Al imprimir, "21*6" con sus ceros.
 */
function CeldaBatidas({
  productoId,
  tipo,
  valores,
  escritos,
  numBatidas,
  soloTexto = false,
  abierta = null,
  alAbrir,
  alCerrar,
  alBajar,
  etiqueta,
  alGuardar,
  ultima,
  className,
}: {
  productoId: number;
  tipo: AjusteBatida["tipo"];
  valores: readonly number[];
  escritos: ReadonlyMap<string, number>;
  numBatidas: number;
  /** En la pestaña Todo (no entra a lo ancho): "21*6"; al tocarlo se abren sus casillas. */
  soloTexto?: boolean;
  /** Todo: batida a enfocar si esta celda está abierta; null = cerrada. */
  abierta?: number | null;
  alAbrir?: (tanda: number) => void;
  alCerrar?: () => void;
  /** Todo: Enter en la última fila visible de casillas → abre la de abajo. */
  alBajar?: (tanda: number) => void;
  etiqueta: string;
  alGuardar: (tanda: number, cantidad: number | null) => void;
  /** Solo en PROD de los que llevan decoración: «Decorar la última» (10 dic). */
  ultima?: { decorar: boolean; alCambiar: (decorar: boolean) => void };
  className?: string;
}) {
  // Pestaña Todo: al abrir la celda, el cursor va a la batida pedida (una
  // sola vez; al guardar una casilla no vuelve a moverse).
  const caja = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (soloTexto && abierta !== null) {
      caja.current?.querySelectorAll<HTMLInputElement>("input")[abierta - 1]?.focus();
    }
  }, [soloTexto, abierta]);
  if (soloTexto && abierta === null) {
    return (
      <td className={cn("px-0.5 py-0.5 text-left", className)}>
        <button
          type="button"
          onClick={() => alAbrir?.(1)}
          title="Tocá para cambiar las batidas"
          aria-label={`${etiqueta}: ${tandasVisibles(valores, numBatidas)}. Tocá para cambiarlo`}
          className="w-full whitespace-nowrap rounded border border-dashed border-border/70 px-1.5 py-1 text-left tabular-nums hover:border-primary hover:bg-muted print:border-0"
        >
          {tandasVisibles(valores, numBatidas)}
        </button>
        {ultima && <DecorarUltima {...ultima} etiqueta={etiqueta} />}
      </td>
    );
  }
  return (
    <td className={cn("px-0.5 py-0.5", className)}>
      <div
        ref={caja}
        className="flex print:hidden"
        onBlur={(e) => {
          // Se cierra al salir de sus casillas (no al pasar de una a otra).
          if (soloTexto && !e.currentTarget.contains(e.relatedTarget as Node | null)) alCerrar?.();
        }}
      >
        {indices(numBatidas).map((i) => {
          const escrito = escritos.get(claveBatida(productoId, tipo, i + 1));
          return (
            <CasillaBatida
              key={`${i}-${escrito ?? ""}`}
              tipo={tipo}
              tanda={i + 1}
              escrito={escrito ?? null}
              automatico={valores[i] ?? 0}
              etiqueta={`${etiqueta}, batida ${i + 1}`}
              alGuardar={(cantidad) => alGuardar(i + 1, cantidad)}
              alNoHayAbajo={soloTexto ? () => alBajar?.(i + 1) : undefined}
              alEscape={soloTexto ? alCerrar : undefined}
            />
          );
        })}
      </div>
      <span className="hidden whitespace-nowrap tabular-nums print:inline">
        {tandasVisibles(valores, numBatidas)}
      </span>
      {ultima && <DecorarUltima {...ultima} etiqueta={etiqueta} />}
    </td>
  );
}

/**
 * Casilla «Decorar la última» debajo de PROD (10 dic, pedido de la dueña):
 * marcada (lo de siempre) = lo de la última batida se decora en la
 * siguiente; desmarcada = queda sin decorar (RESTANTE). Al imprimir no sale.
 */
function DecorarUltima({
  decorar,
  alCambiar,
  etiqueta,
}: {
  decorar: boolean;
  alCambiar: (decorar: boolean) => void;
  etiqueta: string;
}) {
  return (
    <label
      className={cn(
        "mt-0.5 flex cursor-pointer items-center gap-1 whitespace-nowrap text-[10px] leading-tight print:hidden",
        decorar ? "text-muted-foreground" : "font-semibold text-aviso"
      )}
      title="Desmarcala si lo de la última batida no se decora (queda en RESTANTE)"
    >
      <input
        type="checkbox"
        checked={decorar}
        onChange={(e) => alCambiar(e.target.checked)}
        className="size-3 accent-primary"
        aria-label={`${etiqueta}: decorar la última producción`}
      />
      {decorar ? "Decorar la última" : "Última sin decorar"}
    </label>
  );
}

function CasillaBatida({
  tipo,
  tanda,
  escrito,
  automatico,
  etiqueta,
  alGuardar,
  alNoHayAbajo,
  alEscape,
}: {
  tipo: AjusteBatida["tipo"];
  tanda: number;
  escrito: number | null;
  automatico: number;
  etiqueta: string;
  alGuardar: (cantidad: number | null) => void;
  /** Enter sin casilla abajo (pestaña Todo: abre la fila de abajo). */
  alNoHayAbajo?: () => void;
  alEscape?: () => void;
}) {
  const [texto, setTexto] = useState(escrito === null ? "" : String(escrito));
  // Lo último mandado a guardar: Enter guarda y el blur que sigue no repite.
  const guardado = useRef(escrito);
  const guardar = () => {
    const limpio = texto.trim();
    const cantidad = limpio === "" ? null : parseInt(limpio, 10);
    if (cantidad === guardado.current) return;
    guardado.current = cantidad;
    alGuardar(cantidad);
  };
  return (
    <input
      inputMode="numeric"
      value={texto}
      onChange={(e) => setTexto(e.target.value.replace(/\D/g, "").slice(0, 5))}
      onBlur={guardar}
      onFocus={(e) => e.target.select()}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          setTexto(escrito === null ? "" : String(escrito));
          alEscape?.();
          return;
        }
        if (e.key !== "Enter") return;
        e.preventDefault();
        // Se guarda ya (la casilla puede cerrarse al bajar) y baja a la
        // misma batida del producto de abajo, como en el Excel.
        guardar();
        const todas = [
          ...document.querySelectorAll<HTMLInputElement>(`input[data-batida="${tipo}-${tanda}"]`),
        ];
        const siguiente = todas[todas.indexOf(e.currentTarget) + 1];
        if (siguiente) siguiente.focus();
        else if (alNoHayAbajo) alNoHayAbajo();
        else e.currentTarget.blur();
      }}
      data-batida={`${tipo}-${tanda}`}
      // Vacío = automático: se ve en gris (con su 0, nunca vacío).
      placeholder={String(automatico)}
      title={escrito !== null ? "Cambiado a mano · borralo para volver a lo automático" : "Automático · escribí para cambiarlo"}
      aria-label={`${etiqueta}${escrito !== null ? " (cambiado a mano)" : ""}`}
      className={cn(
        "h-7 w-7 rounded border border-dashed border-border/70 bg-transparent px-0.5 text-right text-[inherit] tabular-nums",
        "placeholder:text-muted-foreground focus:border-primary focus:bg-background focus:outline-none",
        escrito !== null && "border-solid border-primary/50 font-semibold text-primary"
      )}
    />
  );
}

/**
 * Libras por batida (las que se ven hoy). En el total de la sección, la
 * batida que pasa de 100 lb sale en rojo; los productos sin libras quedan
 * vacíos.
 */
function CeldasLibras({
  libras,
  total,
  numBatidas,
  className,
}: {
  libras: number[] | null;
  total?: boolean;
  numBatidas: number;
  className?: string;
}) {
  return (
    <>
      {indices(numBatidas).map((i) => {
        const lb = libras?.[i] ?? 0;
        const excede = total && lb > MAX_LIBRAS_BATIDA;
        return (
          <td
            key={i}
            className={cn(
              COL_LIBRAS,
              "px-2 py-1.5 text-right tabular-nums",
              i === 0 && SEP_LIBRAS,
              excede && "bg-destructive/10 text-destructive print:bg-transparent print:text-black",
              className
            )}
            title={excede ? `Se pasa de ${MAX_LIBRAS_BATIDA} lb en la batida ${i + 1}` : undefined}
          >
            {libras === null ? CERO : total ? lb : lb || CERO}
            {excede ? " ⚠" : ""}
          </td>
        );
      })}
    </>
  );
}

/** Número de solo lectura; 0 si no hay dato (nunca vacío). */
function Numero({
  valor,
  className,
  apagado,
  titulo,
}: {
  valor: number | null;
  className?: string;
  apagado?: boolean;
  titulo?: string;
}) {
  return (
    <td
      className={cn("px-2 py-1.5 text-right tabular-nums", apagado && "text-muted-foreground", className)}
      title={titulo}
    >
      {valor ? valor : CERO}
    </td>
  );
}

type EdicionProps = {
  edicion: Edicion;
  setEdicion: (e: Edicion) => void;
  confirmar: () => void;
};

function CampoNumero({
  valor,
  onChange,
  etiqueta,
  confirmar,
  cancelar,
}: {
  valor: string;
  onChange: (v: string) => void;
  etiqueta: string;
  confirmar: () => void;
  cancelar: () => void;
}) {
  return (
    <Input
      autoFocus
      inputMode="numeric"
      value={valor}
      onChange={(e) => onChange(e.target.value.replace(/\D/g, "").slice(0, 5))}
      onBlur={confirmar}
      onKeyDown={(e) => {
        if (e.key === "Enter") confirmar();
        if (e.key === "Escape") cancelar();
      }}
      className={CAMPO_NUMERO}
      aria-label={etiqueta}
    />
  );
}

/**
 * SALDO resaltado (1 dic, pedido de la dueña: más que «Total a enviar"):
 * borde grueso a los lados, fondo del color de la marca y número grande.
 */
const COL_SALDO =
  "col-sin-empaque min-w-16 border-x-2 border-primary print:border-black [print-color-adjust:exact]";
const SALDO_BIEN = "bg-primary/15 text-exito print:bg-black/10 print:text-black";
const SALDO_FALTA =
  "bg-destructive/20 text-destructive print:bg-black/10 print:text-black";

const BOTON_CELDA =
  "w-full min-w-12 rounded border border-dashed border-border/70 px-2 py-1 text-right tabular-nums hover:border-primary hover:bg-muted print:border-0";

/** DECO o SIN DECO de Principal: se toca para escribirlo. */
function CeldaPrincipal({
  campo,
  producto,
  valor,
  automatico = false,
  etiqueta,
  className,
  edicion,
  setEdicion,
  confirmar,
}: EdicionProps & {
  campo: "decorado" | "sin_decorar" | "restante";
  producto: number;
  valor: number;
  /** Calculado por el sistema (se ve en gris); al tocarlo se escribe a mano. */
  automatico?: boolean;
  etiqueta: string;
  className?: string;
}) {
  const editando = edicion?.tipo === campo && edicion.productoId === producto;
  return (
    <td className={cn("px-1 py-0.5 text-right", className)}>
      {editando ? (
        <CampoNumero
          valor={edicion.valor}
          onChange={(v) => setEdicion({ tipo: campo, productoId: producto, valor: v })}
          etiqueta={etiqueta}
          confirmar={confirmar}
          cancelar={() => setEdicion(null)}
        />
      ) : (
        <button
          type="button"
          onClick={() =>
            setEdicion({ tipo: campo, productoId: producto, valor: valor && !automatico ? String(valor) : "" })
          }
          className={cn(BOTON_CELDA, "min-h-8", automatico && "text-muted-foreground print:text-black")}
          title={automatico ? "Automático: lo que queda sin decorar (sin decorar + PROD − DEC). Tocá para escribirlo a mano." : undefined}
          aria-label={`${etiqueta}: ${valor}${automatico ? " (automático)" : ""}`}
        >
          {valor ? valor : CERO}
        </button>
      )}
    </td>
  );
}

/** Casilla de número que se toca para escribirla (DEC / PROD por batida, CM). */
function CeldaEditable({
  editando,
  valorEdicion,
  alEscribir,
  alTocar,
  valor,
  destacado,
  titulo,
  etiqueta,
  className,
  confirmar,
  cancelar,
}: {
  editando: boolean;
  valorEdicion: string;
  alEscribir: (v: string) => void;
  alTocar: () => void;
  valor: number;
  destacado?: boolean;
  titulo?: string;
  etiqueta: string;
  className?: string;
  confirmar: () => void;
  cancelar: () => void;
}) {
  return (
    <td className={cn("px-1 py-0.5 text-right", className)}>
      {editando ? (
        <CampoNumero
          valor={valorEdicion}
          onChange={alEscribir}
          etiqueta={etiqueta}
          confirmar={confirmar}
          cancelar={cancelar}
        />
      ) : (
        <button
          type="button"
          onClick={alTocar}
          title={titulo}
          className={cn(BOTON_CELDA, "min-h-8", destacado && "font-semibold text-primary")}
          aria-label={`${etiqueta}: ${valor}${destacado ? " (cambiado a mano)" : ""}`}
        >
          {destacado ? "• " : ""}
          {valor ? valor : destacado ? "0" : CERO}
        </button>
      )}
    </td>
  );
}

/**
 * Lo que se le manda a una tienda: su pedido (grande) y su sugerido de
 * referencia (chico). Se toca para ajustarlo; vacío = vuelve al pedido.
 */
function CeldaEnviar({
  clave,
  tienda,
  etiqueta,
  className,
  edicion,
  setEdicion,
  confirmar,
}: EdicionProps & {
  clave: string;
  tienda: FilaHojaCompleta["tiendas"][number];
  etiqueta: string;
  className?: string;
}) {
  const { mandar, sugerido, ajustado, arrastre } = tienda;
  if (mandar === null && sugerido === null) {
    return (
      <td
        className={cn("px-2 py-1.5 text-right text-muted-foreground", className)}
        title="La tienda no lleva este producto y no lo pidió"
      >
        —
      </td>
    );
  }
  const referencia = (
    <>
      {/* Lo que no salió ayer: va incluido (también al imprimir). */}
      {arrastre > 0 && (
        <span className="block text-[11px] font-semibold leading-tight text-aviso print:text-black">
          +{arrastre} de ayer
        </span>
      )}
      {sugerido !== null && (
        <span className="mt-0.5 block print:hidden">
          <span
            className="inline-block rounded-sm border border-border bg-background/80 px-1 text-[11px] leading-tight text-muted-foreground"
            title="Sugerido (solo de referencia)"
          >
            sug. {sugerido}
          </span>
        </span>
      )}
    </>
  );
  if (edicion?.tipo === "enviar" && edicion.clave === clave) {
    return (
      <td className={cn("px-1 py-0.5 text-right", className)}>
        <CampoNumero
          valor={edicion.valor}
          onChange={(v) => setEdicion({ tipo: "enviar", clave, valor: v })}
          etiqueta={etiqueta}
          confirmar={confirmar}
          cancelar={() => setEdicion(null)}
        />
        {referencia}
      </td>
    );
  }
  return (
    <td className={cn("px-1 py-0.5 text-right", className)}>
      <button
        type="button"
        onClick={() =>
          setEdicion({ tipo: "enviar", clave, valor: ajustado && mandar !== null ? String(mandar) : "" })
        }
        title={
          ajustado
            ? "Cambiado por administración"
            : mandar === null
              ? "La tienda no pidió"
              : arrastre > 0
                ? `Pedido de la tienda + ${arrastre} que no salieron ayer`
                : "Pedido de la tienda"
        }
        className={cn(BOTON_CELDA, "font-bold", ajustado && "text-primary")}
        aria-label={`${etiqueta}: ${mandar ?? "sin pedido"}${ajustado ? " (ajustado)" : ""}${
          sugerido !== null ? `, sugerido ${sugerido}` : ""
        }`}
      >
        {ajustado ? "• " : ""}
        {/* Sin pedido: 0 (nunca vacía, para que no se confunda). */}
        {mandar ?? CERO}
      </button>
      {referencia}
    </td>
  );
}
