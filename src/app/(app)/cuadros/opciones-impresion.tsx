"use client";

import { useEffect, useRef, useState } from "react";
import { Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * Imprimir (11 dic, simplificado: antes había columnas, papel, letra y
 * orientación por separado y confundía). Ahora se elige solo QUÉ imprimir;
 * cada opción ya trae su orientación y letra. Lo único aparte es el papel
 * (carta u oficio), según la impresora. Todas salen en vertical salvo el
 * cuadro completo con todas las columnas (11 dic).
 *
 * Se marca en <html data-imprimir data-parte data-papel data-orientacion> y
 * se agregan reglas @page; `globals.css` hace el resto solo al imprimir.
 */
type Valor = "despacho" | "produccion" | "empaque" | "todo" | "areas";
type Papel = "carta" | "legal";

type Opcion = {
  valor: Valor;
  titulo: string;
  detalle: string;
  /** Qué parte de la página sale: el cuadro completo o las hojas de pastelera. */
  parte: "completo" | "areas";
  orientacion: "horizontal" | "vertical";
};

const OPCIONES: Opcion[] = [
  {
    valor: "empaque",
    titulo: "Empaque",
    detalle: "Deco, Sin deco, Inv/Total, DEC y PROD (unas 4 hojas)",
    parte: "completo",
    orientacion: "vertical",
  },
  {
    valor: "despacho",
    titulo: "Despacho",
    detalle: "Lo que va a cada tienda y su CM",
    parte: "completo",
    orientacion: "vertical",
  },
  {
    valor: "produccion",
    titulo: "Producción",
    detalle: "DEC y PROD por batida, restante, sugerido y libras",
    parte: "completo",
    orientacion: "vertical",
  },
  {
    valor: "todo",
    titulo: "Cuadro completo",
    // Todas las columnas no entran a lo ancho en vertical (11 dic: la letra
    // salía diminuta y se cortaban las libras): es la única en horizontal.
    detalle: "Todas las columnas",
    parte: "completo",
    orientacion: "horizontal",
  },
  {
    valor: "areas",
    titulo: "Hojas de cada pastelera",
    detalle: "Una por área, solo el día de hoy",
    parte: "areas",
    orientacion: "vertical",
  },
];

const CLAVE = "genies:impresion";

function leerGuardado(): { valor?: Valor; papel: Papel; vertical: boolean } {
  try {
    const g = JSON.parse(localStorage.getItem(CLAVE) ?? "{}") as { valor?: Valor; papel?: Papel; vertical?: boolean };
    return { valor: g.valor, papel: g.papel === "legal" ? "legal" : "carta", vertical: g.vertical === true };
  } catch {
    return { papel: "carta", vertical: false };
  }
}

export function OpcionesImpresion({
  texto = "Imprimir",
  partes = {},
}: {
  texto?: string;
  /** Qué hay en la página para imprimir. Sin nada: se imprime la página tal cual. */
  partes?: { completo?: boolean; areas?: boolean };
}) {
  const opciones = OPCIONES.filter((o) => partes[o.parte]);
  const [abierto, setAbierto] = useState(false);
  const [valor, setValor] = useState<Valor | null>(null);
  const [papel, setPapel] = useState<Papel>("carta");
  /** Solo el cuadro completo deja elegir: horizontal (recomendado) o vertical. */
  const [vertical, setVertical] = useState(false);
  const caja = useRef<HTMLDivElement>(null);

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
    if (!abierto) {
      const g = leerGuardado();
      setPapel(g.papel);
      setVertical(g.vertical);
      setValor(opciones.some((o) => o.valor === g.valor) ? g.valor! : (opciones[0]?.valor ?? null));
    }
    setAbierto((a) => !a);
  };

  const imprimir = () => {
    const elegida = opciones.find((o) => o.valor === valor);
    const opcion =
      elegida && elegida.valor === "todo" && vertical ? { ...elegida, orientacion: "vertical" as const } : elegida;
    try {
      localStorage.setItem(CLAVE, JSON.stringify({ valor, papel, vertical }));
    } catch {
      /* sin almacenamiento */
    }
    const raiz = document.documentElement;
    raiz.dataset.imprimir = opcion && opcion.parte === "completo" ? opcion.valor : "todo";
    if (opcion) raiz.dataset.parte = opcion.parte;
    raiz.dataset.papel = papel;
    raiz.dataset.orientacion = opcion?.orientacion ?? "horizontal";
    const tam = papel === "legal" ? "legal" : "letter";
    const giro = opcion?.orientacion === "vertical" ? "" : " landscape";
    document.getElementById("genies-papel")?.remove();
    const estilo = document.createElement("style");
    estilo.id = "genies-papel";
    estilo.textContent = `@media print { @page { size: ${tam}; margin: 10mm; } @page cuadro { size: ${tam}${giro}; margin: 8mm; } }`;
    document.head.appendChild(estilo);
    const limpiar = () => {
      delete raiz.dataset.imprimir;
      delete raiz.dataset.parte;
      delete raiz.dataset.papel;
      delete raiz.dataset.orientacion;
      estilo.remove();
      window.removeEventListener("afterprint", limpiar);
    };
    window.addEventListener("afterprint", limpiar);
    setAbierto(false);
    // Un instante para que el navegador aplique columnas y papel.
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
          aria-label="Imprimir"
          className="absolute right-0 z-20 mt-2 flex max-h-[80vh] w-[min(24rem,calc(100vw-2rem))] flex-col gap-4 overflow-y-auto rounded-xl border bg-popover p-4 text-popover-foreground shadow-lg"
        >
          {opciones.length > 1 && (
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-1 text-sm font-semibold">¿Qué querés imprimir?</legend>
              {opciones.map((o) => (
                <label
                  key={o.valor}
                  className={cn(
                    "flex cursor-pointer items-start gap-2 rounded-lg border p-2.5 text-sm",
                    valor === o.valor ? "border-primary bg-primary/10" : "hover:bg-accent"
                  )}
                >
                  <input
                    type="radio"
                    name="que-imprimir"
                    checked={valor === o.valor}
                    onChange={() => setValor(o.valor)}
                    className="mt-1 accent-primary"
                  />
                  <span className="min-w-0">
                    <span className="block font-semibold">{o.titulo}</span>
                    <span className="block text-xs text-muted-foreground">{o.detalle}</span>
                  </span>
                </label>
              ))}
            </fieldset>
          )}
          {valor === "todo" && (
            <fieldset className="flex flex-col gap-1.5">
              <legend className="mb-1 text-sm font-semibold">Cuadro completo:</legend>
              {([false, true] as const).map((v) => (
                <label
                  key={String(v)}
                  className={cn(
                    "flex cursor-pointer items-start gap-2 rounded-lg border px-2.5 py-1.5 text-sm",
                    vertical === v ? "border-primary bg-primary/10" : "hover:bg-accent"
                  )}
                >
                  <input
                    type="radio"
                    name="orientacion"
                    checked={vertical === v}
                    onChange={() => setVertical(v)}
                    className="mt-1 accent-primary"
                  />
                  <span>
                    <span className="font-semibold">{v ? "Vertical" : "Horizontal"}</span>
                    <span className="block text-xs text-muted-foreground">
                      {v
                        ? "Para que entre, en la ventana de impresión poné la escala en 40 % (letra muy chica)"
                        : "Recomendado"}
                    </span>
                  </span>
                </label>
              ))}
            </fieldset>
          )}
          <fieldset className="flex items-center gap-2">
            <legend className="sr-only">Papel</legend>
            <span className="text-sm font-semibold">Papel:</span>
            {(["carta", "legal"] as const).map((p) => (
              <label
                key={p}
                className={cn(
                  "flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm",
                  papel === p ? "border-primary bg-primary/10 font-semibold" : "hover:bg-accent"
                )}
              >
                <input
                  type="radio"
                  name="papel"
                  checked={papel === p}
                  onChange={() => setPapel(p)}
                  className="accent-primary"
                />
                {p === "carta" ? "Carta" : "Oficio"}
              </label>
            ))}
          </fieldset>
          <Button size="lg" onClick={imprimir}>
            <Printer />
            Imprimir
          </Button>
          <p className="text-xs text-muted-foreground">
            En la ventana que se abre, elegí el mismo papel y marcá «Gráficos de fondo» (en «Más opciones») para que salgan los colores.
          </p>
        </div>
      )}
    </div>
  );
}
