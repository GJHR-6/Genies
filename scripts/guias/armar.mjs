// Arma una página HTML por guía a partir de pasos.json (estilo Scribe).
import fs from "node:fs";
import path from "node:path";

const RAIZ = process.argv[2];

const GUIAS = {
  tiendas: {
    titulo: "Guía de Tiendas",
    para: "Para la encargada de cada tienda",
    lead: "Cómo anotar el inventario de cada día desde el celular o la tablet: lo que entra al recibir, lo que queda al cerrar y el pedido para mañana.",
    movil: true,
  },
  principal: {
    titulo: "Guía de Principal",
    para: "Para la encargada de Principal",
    lead: "En Principal solo se anota cuántos pasteles hay decorados y sin decorar. Con eso se arma el cuadro del día.",
    movil: false,
  },
  despacho: {
    titulo: "Guía de Despacho",
    para: "Para quien despacha a las tiendas",
    lead: "Al despachar, anotá cuánto salió de cada producto si no salió todo. Lo que falte se suma solo al día siguiente.",
    movil: false,
  },
  supervision: {
    titulo: "Guía de Supervisión",
    para: "Para quien supervisa cuando la dueña no está",
    lead: "Revisar qué tiendas terminaron, ajustar e imprimir los cuadros, anotar lo que no se mandó y consultar el historial.",
    movil: false,
  },
  administracion: {
    titulo: "Guía de Administración",
    para: "Para la dueña",
    lead: "El trabajo del día pantalla por pantalla: tiendas, sugeridos, cuadros, envíos, catálogos y el registro de cambios.",
    movil: false,
  },
};

const esc = (t) => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
// «Entrar», «Sí, terminé»… en negrita.
const conBotones = (t) => esc(t).replace(/«([^»]+)»/g, "<strong>«$1»</strong>");

for (const [clave, g] of Object.entries(GUIAS)) {
  const dir = path.join(RAIZ, clave);
  const archivo = path.join(dir, "pasos.json");
  if (!fs.existsSync(archivo)) continue;
  const pasos = JSON.parse(fs.readFileSync(archivo, "utf8"));
  const items = pasos
    .map(
      (p, i) => `
    <li class="paso" id="paso-${i + 1}">
      <div class="texto">
        <span class="num" aria-hidden="true">${i + 1}</span>
        <div>
          <h2>${conBotones(p.titulo)}</h2>
          <p>${conBotones(p.texto)}</p>
        </div>
      </div>
      <figure class="captura${g.movil ? " movil" : ""}">
        <img src="img/${p.img}" alt="Paso ${i + 1}: ${esc(p.titulo)}" loading="${i < 2 ? "eager" : "lazy"}" decoding="async">
      </figure>
    </li>`
    )
    .join("\n");

  const html = `<title>${g.titulo}</title>
<meta name="claude:viewport-fit-sides" content="cover">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600;700;800&display=swap">
<style>
/* Guía paso a paso: una columna, cada paso = número + instrucción + captura con el recuadro de dónde tocar. Colores de Gennie's (los de la app). */
:root {
  --bg: oklch(0.984 0.008 70);
  --fg: oklch(0.28 0.045 40);
  --muted: oklch(0.5 0.035 40);
  --card: oklch(1 0 0);
  --line: oklch(0.905 0.02 40);
  --cobre: oklch(0.5 0.115 45);
  --cobre-fg: oklch(0.985 0.008 80);
  --rosa: oklch(0.936 0.033 5);
  --rosa-fg: oklch(0.36 0.08 25);
  --marca: #F2552C;
  --sombra: 0 1px 2px oklch(0.28 0.045 40 / 0.06), 0 8px 24px oklch(0.28 0.045 40 / 0.08);
  --font: "Geist", ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif;
}
@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]) {
    --bg: oklch(0.16 0.015 40); --fg: oklch(0.97 0.01 70); --muted: oklch(0.72 0.02 50);
    --card: oklch(0.21 0.02 40); --line: oklch(1 0 0 / 12%); --cobre: oklch(0.74 0.1 50);
    --cobre-fg: oklch(0.2 0.04 40); --rosa: oklch(0.28 0.03 20); --rosa-fg: oklch(0.97 0.01 70);
    --sombra: 0 1px 2px oklch(0 0 0 / 0.3), 0 8px 24px oklch(0 0 0 / 0.35);
    color-scheme: dark;
  }
}
:root[data-theme="dark"] {
  --bg: oklch(0.16 0.015 40); --fg: oklch(0.97 0.01 70); --muted: oklch(0.72 0.02 50);
  --card: oklch(0.21 0.02 40); --line: oklch(1 0 0 / 12%); --cobre: oklch(0.74 0.1 50);
  --cobre-fg: oklch(0.2 0.04 40); --rosa: oklch(0.28 0.03 20); --rosa-fg: oklch(0.97 0.01 70);
  --sombra: 0 1px 2px oklch(0 0 0 / 0.3), 0 8px 24px oklch(0 0 0 / 0.35);
  color-scheme: dark;
}
* { box-sizing: border-box; }
body {
  background: var(--bg); color: var(--fg); font-family: var(--font); font-size: 17px; line-height: 1.5;
  padding-left: max(16px, env(safe-area-inset-left, 0px)); padding-right: max(16px, env(safe-area-inset-right, 0px));
  padding-block: 32px 64px;
}
.hoja { max-width: 880px; margin: 0 auto; display: flex; flex-direction: column; gap: 32px; }
header { display: flex; flex-direction: column; gap: 10px; padding-bottom: 24px; border-bottom: 1px solid var(--line); }
.eyebrow { font-size: 13px; font-weight: 600; letter-spacing: 0.06em; text-transform: uppercase; color: var(--cobre); }
h1 { font-size: clamp(30px, 5vw, 42px); line-height: 1.1; font-weight: 800; margin: 0; text-wrap: balance; letter-spacing: -0.01em; }
.lead { margin: 0; color: var(--muted); max-width: 62ch; font-size: 18px; }
.datos { display: flex; flex-wrap: wrap; gap: 8px 16px; font-size: 14px; color: var(--muted); }
.datos b { color: var(--fg); font-weight: 600; }
.leyenda { display: inline-flex; align-items: center; gap: 8px; }
.leyenda i { width: 22px; height: 14px; border: 3px solid var(--marca); border-radius: 5px; display: inline-block; }
ol.pasos { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 40px; }
.paso { display: flex; flex-direction: column; gap: 14px; scroll-margin-top: 16px; }
.texto { display: flex; gap: 14px; align-items: flex-start; }
.num {
  flex: none; width: 38px; height: 38px; border-radius: 999px; background: var(--cobre); color: var(--cobre-fg);
  display: grid; place-items: center; font-weight: 700; font-size: 17px; font-variant-numeric: tabular-nums;
}
.texto > div { min-width: 0; }
h2 { font-size: 21px; line-height: 1.25; margin: 4px 0 4px; font-weight: 700; text-wrap: balance; }
.texto p { margin: 0; max-width: 62ch; }
strong { font-weight: 700; color: var(--rosa-fg); background: var(--rosa); padding: 0 4px; border-radius: 4px; white-space: nowrap; }
figure { margin: 0; background: var(--card); border: 1px solid var(--line); border-radius: 14px; overflow: hidden; box-shadow: var(--sombra); }
figure img { display: block; width: 100%; height: auto; }
figure.movil { max-width: 380px; margin-left: 52px; border-radius: 22px; }
@media (max-width: 520px) {
  body { font-size: 16px; }
  figure.movil { margin-left: 0; max-width: 100%; }
}
footer { padding-top: 24px; border-top: 1px solid var(--line); color: var(--muted); font-size: 14px; }
</style>

<main class="hoja">
  <header>
    <span class="eyebrow">Gennie's · ${esc(g.para)}</span>
    <h1>${g.titulo}</h1>
    <p class="lead">${esc(g.lead)}</p>
    <div class="datos">
      <span><b>${pasos.length} pasos</b></span>
      <span class="leyenda"><i></i> El recuadro marca dónde tocar</span>
    </div>
  </header>
  <ol class="pasos">
${items}
  </ol>
  <footer>Capturas de genies-zeta.vercel.app tomadas el 8 de diciembre de 2026 (las del cuadro, del lunes 7). Los números son los de esos días: en tu pantalla salen los tuyos.</footer>
</main>
`;
  fs.writeFileSync(path.join(dir, "guia.html"), html);
  console.log(clave, pasos.length, "pasos");
}
