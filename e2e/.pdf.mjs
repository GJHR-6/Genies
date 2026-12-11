import { chromium } from "playwright";
const BASE = "http://localhost:3456";
const OUT = process.env.D;
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1366, height: 900 } });
await p.goto(BASE + "/login", { timeout: 180000 }); await p.waitForLoadState("networkidle");
await p.locator("input[type=email]").fill("admin@genies.test");
await p.locator("input[type=password]").fill(process.env.CA);
await p.getByRole("button", { name: "Entrar" }).click();
await p.waitForURL((u) => !u.pathname.startsWith("/login"), { timeout: 180000 });
async function pdf(nombre, url, { que = "todo", papel = "carta", letra = "mediana", orientacion = "horizontal" } = {}) {
  await p.goto(BASE + url, { timeout: 180000 }); await p.waitForLoadState("networkidle"); await p.waitForTimeout(1500);
  await p.evaluate(({ que, papel, letra, orientacion }) => {
    const r = document.documentElement; r.dataset.imprimir = que; r.dataset.letra = letra; r.dataset.papel = papel; r.dataset.orientacion = orientacion;
    const tam = papel === "legal" ? "legal" : "letter"; const giro = orientacion === "horizontal" ? " landscape" : "";
    const s = document.createElement("style"); s.textContent = `@media print { @page { size: ${tam}; margin: 10mm; } @page cuadro { size: ${tam}${giro}; margin: 8mm; } }`;
    document.head.appendChild(s);
  }, { que, papel, letra, orientacion });
  await p.pdf({ path: `${OUT}/${nombre}.pdf`, preferCSSPageSize: true, printBackground: true });
  console.log("ok", nombre);
}
const C = "/cuadros?ver=completo&fecha=2026-12-09";
await pdf("empaque-carta", C, { que: "empaque", orientacion: "vertical" });
await pdf("empaque-legal", C, { que: "empaque", orientacion: "vertical", papel: "legal" });
await pdf("empaque-chica", C, { que: "empaque", orientacion: "vertical", letra: "chica" });
await b.close();
