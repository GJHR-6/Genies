"use client";

import { useEffect, useRef, useState } from "react";
import { Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * Opciones de impresión (10 dic, pedido de la dueña: la hoja salía en
 * muchas páginas y con la letra muy chica). Se elige qué columnas del
 * cuadro completo, el papel (carta u oficio), el tamaño de la letra y la
 * orientación. Se marca en <html data-imprimir / data-letra> y se agregan
 * reglas @page; `globals.css` hace el resto solo al imprimir.
 */
export type QueImprimir = "despacho" | "produccion" | "empaque" | "todo";
export type Papel = "carta" | "legal";
export type Letra = "grande" | "mediana" | "chica";
export type Orientacion = "horizontal" | "vertical";

type Eleccion = { que: QueImprimir; papel: Papel; letra: Letra; orientacion: Orientacion };

const QUE: { valor: QueImprimir; titulo: string; detalle: string }[] = [
  { valor: "despacho", titulo: "Despacho", detalle: "Lo que va a cada tienda, su CM y el total a enviar" },
  { valor: "produccion", titulo: "Producción", detalle: "Sin deco, DEC y PROD por batida, restante, sugerido y libras" },
  { valor: "empaque", titulo: "Empaque", detalle: "Deco, Sin deco, Inv/Total, DEC y PROD (sin tiendas, saldo, restante, sugerido ni libras)" },
  { valor: "todo", titulo: "Cuadro completo", detalle: "Todo el cuadro: tiendas, saldo, batidas, restante, sugerido y libras" },
];
const PAPEL: { valor: Papel; titulo: string; detalle: string }[] = [
  { valor: "carta", titulo: "Carta", detalle: "8½ × 11" },
  { valor: "legal", titulo: "Oficio / Legal", detalle: "8½ × 14" },
];
const LETRA: { valor: Letra; titulo: string; detalle: string }[] = [
  { valor: "grande", titulo: "Grande", detalle: "Más fácil de leer, más hojas" },
  { valor: "mediana", titulo: "Mediana", detalle: "Recomendada" },
  { valor: "chica", titulo: "Chica", detalle: "Menos hojas" },
];
const ORIENTACION: { valor: Orientacion; titulo: string; detalle: string }[] = [
  { valor: "horizontal", titulo: "Horizontal", detalle: "Entran más columnas" },
  { valor: "vertical", titulo: "Vertical", detalle: "Entran más filas" },
];

const CLAVE = "genies:impresion";
const POR_DEFECTO: Eleccion = { que: "despacho", papel: "carta", letra: "mediana", orientacion: "horizontal" };

function leerGuardado(): Eleccion {
  try {
    const g = JSON.parse(localStorage.getItem(CLAVE) ?? "{}") as Partial<Eleccion>;
    return {
      que: QUE.some((x) => x.valor === g.que) ? g.que! : POR_DEFECTO.que,
      papel: PAPEL.some((x) => x.valor === g.papel) ? g.papel! : POR_DEFECTO.papel,
      letra: LETRA.some((x) => x.valor === g.letra) ? g.letra! : POR_DEFECTO.letra,
      orientacion: ORIENTACION.some((x) => x.valor === g.orientacion) ? g.orientacion! : POR_DEFECTO.orientacion,
    };
  } catch {
    return POR_DEFECTO;
  }
}

/** Reglas de página: el papel para todo; el cuadro completo con su orientación. */
function reglasPagina(e: Eleccion): string {
  const tam = e.papel === "legal" ? "legal" : "letter";
  const giro = e.orientacion === "horizontal" ? " landscape" : "";
  return `@page { size: ${tam}; margin: 10mm; } @page cuadro { size: ${tam}${giro}; margin: 8mm; }`;
}

export function OpcionesImpresion({
  texto = "Imprimir",
  conCuadroCompleto = true,
}: {
  texto?: string;
  /** Si lo que se imprime incluye el cuadro completo (elige columnas y orientación). */
  conCuadroCompleto?: boolean;
}) {
  const [abierto, setAbierto] = useState(false);
  const [eleccion, setEleccion] = useState<Eleccion>(POR_DEFECTO);
  const caja = useRef<HTMLDivElement>(null);
  const cambiar = <K extends keyof Eleccion>(k: K, v: Eleccion[K]) => setEleccion((e) => ({ ...e, [k]: v }));

  // Cerrar al tocar afuera o con Escape.
  useEffect(() => {
    if (!abierto) return;
    const fuera = (e: MouseEvent) => {
      if (caja.current && !caja.current.contains(e.target as Node)) setAbierto(false);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setAbierto(false);
    document.addEventListener("mousedown", fuera);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", fuera);
      document.removeEventListener("keydown", esc);
    };
  }, [abierto]);

  const abrir = () => {
    // Cada computadora recuerda lo último que eligió.
    if (!abierto) setEleccion(leerGuardado());
    setAbierto((a) => !a);
  };

  const imprimir = () => {
    try {
      localStorage.setItem(CLAVE, JSON.stringify(eleccion));
    } catch {
      /* sin almacenamiento */
    }
    const raiz = document.documentElement;
    raiz.dataset.imprimir = conCuadroCompleto ? eleccion.que : "todo";
    raiz.dataset.letra = eleccion.letra;
    raiz.dataset.papel = eleccion.papel;
    raiz.dataset.orientacion = eleccion.orientacion;
    document.getElementById("genies-papel")?.remove();
    const estilo = document.createElement("style");
    estilo.id = "genies-papel";
    estilo.textContent = `@media print { ${reglasPagina(eleccion)} }`;
    document.head.appendChild(estilo);
    const limpiar = () => {
      delete raiz.dataset.imprimir;
      delete raiz.dataset.letra;
      delete raiz.dataset.papel;
      delete raiz.dataset.orientacion;
      estilo.remove();
      window.removeEventListener("afterprint", limpiar);
    };
    window.addEventListener("afterprint", limpiar);
    setAbierto(false);
    // Un instante para que el navegador aplique columnas, letra y papel.
    setTimeout(() => window.print(), 50);
  };

  return (
    <div ref={caja} className="relative print:hidden">
      <Button size="lg" onClick={abrir} aria-expanded={abierto} aria-haspopup="dialog">
        <Printer />
        {texto}
      </Button>
      {abierto && (
        <div
          role="dialog"
          aria-label="Opciones de impresión"
          className="absolute right-0 z-20 mt-2 flex max-h-[80vh] w-[min(26rem,calc(100vw-2rem))] flex-col gap-4 overflow-y-auto rounded-xl border bg-popover p-4 text-popover-foreground shadow-lg"
        >
          {conCuadroCompleto && (
            <Grupo titulo="¿Qué columnas del cuadro completo?">
              {QUE.map((q) => (
                <Opcion key={q.valor} nombre="que" activa={eleccion.que === q.valor} alElegir={() => cambiar("que", q.valor)} {...q} />
              ))}
            </Grupo>
          )}
          <Grupo titulo="Papel" columnas>
            {PAPEL.map((p) => (
              <Opcion key={p.valor} nombre="papel" activa={eleccion.papel === p.valor} alElegir={() => cambiar("papel", p.valor)} {...p} />
            ))}
          </Grupo>
          <Grupo titulo="Tamaño de la letra" columnas={3}>
            {LETRA.map((l) => (
              <Opcion key={l.valor} nombre="letra" activa={eleccion.letra === l.valor} alElegir={() => cambiar("letra", l.valor)} {...l} />
            ))}
          </Grupo>
          {conCuadroCompleto && (
            <Grupo titulo="Cuadro completo" columnas>
              {ORIENTACION.map((o) => (
                <Opcion key={o.valor} nombre="orientacion" activa={eleccion.orientacion === o.valor} alElegir={() => cambiar("orientacion", o.valor)} {...o} />
              ))}
            </Grupo>
          )}
          <p className="text-xs text-muted-foreground">
            En la ventana de impresión elegí el mismo papel y dejá la escala en «Predeterminada» (no «Ajustar a la página»).
          </p>
          <Button size="lg" onClick={imprimir}>
            <Printer />
            Imprimir
          </Button>
        </div>
      )}
    </div>
  );
}

function Grupo({ titulo, columnas, children }: { titulo: string; columnas?: boolean | 3; children: React.ReactNode }) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-1 text-sm font-semibold">{titulo}</legend>
      <div className={cn("grid gap-2", columnas === 3 ? "grid-cols-3" : columnas ? "grid-cols-2" : "grid-cols-1")}>{children}</div>
    </fieldset>
  );
}

function Opcion({
  nombre,
  activa,
  alElegir,
  titulo,
  detalle,
}: {
  nombre: string;
  activa: boolean;
  alElegir: () => void;
  titulo: string;
  detalle: string;
}) {
  return (
    <label
      className={cn(
        "flex cursor-pointer items-start gap-2 rounded-lg border p-2.5 text-sm",
        activa ? "border-primary bg-primary/10" : "hover:bg-accent"
      )}
    >
      <input type="radio" name={nombre} checked={activa} onChange={alElegir} className="mt-1 accent-primary" />
      <span className="min-w-0">
        <span className="block font-semibold">{titulo}</span>
        <span className="block text-xs text-muted-foreground">{detalle}</span>
      </span>
    </label>
  );
}
