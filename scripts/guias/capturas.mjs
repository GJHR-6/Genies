// Capturas paso a paso (estilo Scribe) para las guías de cada rol.
// SOLO MIRA: no escribe en ninguna casilla ni confirma nada (la base es la de
// producción). Archivo temporal: no se sube al repo.
import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";

const BASE = "http://localhost:3456";
// Contraseñas por variable de entorno (GUIA_CLAVE_TIENDA, GUIA_CLAVE_PRINCIPAL,
// GUIA_CLAVE_DESPACHO, GUIA_CLAVE_SUPERVISOR, GUIA_CLAVE_ADMIN); nunca en el repo.
const cuenta = (rol, porDefecto) => process.env["GUIA_CORREO_" + rol] ?? porDefecto;
const clave = (rol) => {
  const v = process.env["GUIA_CLAVE_" + rol];
  if (!v) throw new Error("Falta GUIA_CLAVE_" + rol);
  return v;
};
const OUT = process.env.D;
const b = await chromium.launch();
const SOLO = (process.env.SOLO || "").split(",").filter(Boolean);
const want = (n) => SOLO.length === 0 || SOLO.includes(n);

const CSS_OCULTAR = `nextjs-portal, [data-nextjs-toast], #__next-build-watcher { display: none !important; }`;

async function contexto(vp, movil) {
  const ctx = await b.newContext({
    viewport: vp,
    deviceScaleFactor: movil ? 2 : 1.25,
    isMobile: movil,
    hasTouch: movil,
  });
  await ctx.addInitScript((css) => {
    const poner = () => {
      const s = document.createElement("style");
      s.textContent = css;
      document.documentElement.appendChild(s);
    };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", poner);
    else poner();
  }, CSS_OCULTAR);
  return ctx;
}

async function marcar(p, loc) {
  if (!loc) return;
  await loc.scrollIntoViewIfNeeded();
  await loc.evaluate((el) => el.scrollIntoView({ block: "center", inline: "center" }));
  await p.waitForTimeout(250);
  const r = await loc.boundingBox();
  if (!r) return;
  await p.evaluate(({ x, y, width, height }) => {
    const d = document.createElement("div");
    d.id = "__marca";
    const pad = 6;
    Object.assign(d.style, {
      position: "fixed",
      left: `${x - pad}px`,
      top: `${y - pad}px`,
      width: `${width + pad * 2}px`,
      height: `${height + pad * 2}px`,
      border: "3px solid #F2552C",
      borderRadius: "10px",
      boxShadow: "0 0 0 5px rgba(242,85,44,.22), 0 0 0 9999px rgba(20,10,5,.12)",
      zIndex: 2147483647,
      pointerEvents: "none",
    });
    document.body.appendChild(d);
  }, r);
}

async function desmarcar(p) {
  await p.evaluate(() => document.getElementById("__marca")?.remove());
}

function guia(nombre) {
  const dir = path.join(OUT, nombre);
  fs.mkdirSync(dir, { recursive: true });
  const pasos = [];
  return {
    async paso(p, titulo, texto, loc = null) {
      await p.waitForTimeout(400);
      await marcar(p, loc);
      const archivo = `paso-${String(pasos.length + 1).padStart(2, "0")}.jpg`;
      await p.screenshot({ path: path.join(dir, archivo), type: "jpeg", quality: 78, timeout: 120000, animations: "disabled", caret: "hide" });
      await desmarcar(p);
      pasos.push({ img: archivo, titulo, texto });
      console.log(nombre, pasos.length, titulo);
    },
    guardar() {
      fs.writeFileSync(path.join(dir, "pasos.json"), JSON.stringify(pasos, null, 2));
    },
  };
}

async function ir(p, url) {
  await p.goto(BASE + url, { timeout: 180000 });
  await p.waitForLoadState("networkidle").catch(() => {});
  await p.waitForTimeout(1200);
}

/** Pasos de entrada (comunes). */
async function entrar(g, p, correo, clave, dondeQueda) {
  await ir(p, "/login");
  const campoCorreo = p.locator("input[type=email]").first();
  const campoClave = p.locator("input[type=password]").first();
  await campoCorreo.fill(correo);
  await g.paso(p, "Abrí la página y escribí tu correo", "Entrá a genies-zeta.vercel.app y escribí el correo de tu cuenta.", campoCorreo);
  await campoClave.fill(clave);
  await g.paso(p, "Escribí tu contraseña", "El ojito de la derecha la muestra, por si querés revisar que esté bien escrita.", campoClave);
  await g.paso(p, "Tocá «Entrar»", dondeQueda, p.getByRole("button", { name: "Entrar" }));
  await p.getByRole("button", { name: "Entrar" }).click();
  await p.waitForURL((u) => !u.pathname.startsWith("/login"), { timeout: 180000 });
  await p.waitForLoadState("networkidle").catch(() => {});
  await p.waitForTimeout(1500);
}

const menu = (p, nombre) => p.getByRole("navigation", { name: "Menú principal" }).getByRole("link", { name: nombre });

// ───────────────────────── Tiendas (celular) ─────────────────────────
if (want("tiendas")) {
  const g = guia("tiendas");
  const ctx = await contexto({ width: 390, height: 760 }, true);
  const p = await ctx.newPage();
  await entrar(g, p, cuenta("TIENDA", "cypress@genies.test"), clave("TIENDA"), "Se abre directo tu Inventario de hoy.");
  await g.paso(p, "Mirá el color de hoy", "Arriba sale el color del día: los pasteles de hoy van marcados con ese color.", p.getByRole("status").filter({ hasText: "Color de hoy" }));
  await g.paso(p, "Buscá un producto", "Escribí parte del nombre para encontrarlo rápido. También podés ordenar la lista como el Excel o de la A a la Z.", p.getByRole("searchbox", { name: "Buscar producto" }));
  const tarjeta = p.getByRole("textbox", { name: "Ingreso de VAINILLA 8X2" }).locator("xpath=ancestor::div[contains(@class,'rounded-xl')][1]");
  await g.paso(p, "Cada producto es una tarjeta", "Arriba, en la franja rosada, el nombre y el Sugerido (lo que debería llegarte hoy). Todo lo de abajo es de ese producto.", tarjeta);
  await g.paso(p, "Al recibir: anotá el Ingreso", "Escribí cuántos te llegaron hoy. Se guarda solo, no hay que tocar ningún botón.", p.getByRole("textbox", { name: "Ingreso de VAINILLA 8X2" }));
  await g.paso(p, "Si devolviste algo: Devolución", "Escribí cuántos devolviste a Principal. Se abren casillas para decir de qué día son.", p.getByRole("textbox", { name: "Devolución de VAINILLA 8X2" }));
  await g.paso(p, "Si un ingreso es de otro día", "Tocá «¿Algo del ingreso es de otro día?» y anotá cuántos son de cada día (con su color).", p.getByRole("button", { name: /Algo del ingreso es de otro día/ }).nth(1));
  await g.paso(p, "Al cerrar: Inventario final", "Contá lo que quedó y anotalo. Si no queda nada, escribí 0. Al lado sale lo que vendiste hoy.", p.getByRole("textbox", { name: "Inventario final de VAINILLA 8X2" }));
  await g.paso(p, "Al cerrar: Pedido para mañana", "Escribí cuántos querés que te manden mañana. El Sugerido de arriba te sirve de guía.", p.getByRole("textbox", { name: "Pedido de VAINILLA 8X2" }));
  await g.paso(p, "Cambio", "Si mandás pasteles a Principal para cambiarlos, anotá cuántos.", p.getByRole("textbox", { name: "Cambio de VAINILLA 8X2" }));
  const terminar = p.getByRole("button", { name: "Terminé el inventario de hoy" });
  await g.paso(p, "Tocá «Terminé el inventario de hoy»", "Cuando ya anotaste todo. Está al final de la lista.", terminar);
  await terminar.click();
  await p.waitForTimeout(800);
  await g.paso(p, "Confirmá", "Leé el mensaje y tocá «Sí, terminé». Si te faltan productos por contar, te dice cuáles: podés contarlos ahora o terminar así. Después solo administración puede corregir.", p.getByRole("dialog"));
  await p.keyboard.press("Escape");
  await p.waitForTimeout(500);
  await ir(p, "/captura");
  await g.paso(p, "Rotación", "En el menú, Rotación te dice qué pasteles llevan más días en tu tienda.", menu(p, "Rotación"));
  await menu(p, "Rotación").click();
  await p.waitForLoadState("networkidle").catch(() => {});
  await p.waitForTimeout(1500);
  await g.paso(p, "Qué vender primero y qué regresar", "2 días = prioridad de venta. 3 días o más = regresar a Principal para cambio. Cada uno con el color del día en que se hizo.", p.getByText("unidades para regresar a Principal").locator("xpath=ancestor::div[contains(@class,'grid')][1]"));
  await g.paso(p, "Historial", "En Historial ves lo que anotaste en días anteriores.", menu(p, "Historial"));
  await menu(p, "Historial").click();
  await p.waitForLoadState("networkidle").catch(() => {});
  await p.waitForTimeout(1500);
  await g.paso(p, "Elegí la fecha y tocá «Ver»", "Sale tu tabla de ese día, con todo lo que anotaste.", p.getByRole("button", { name: "Ver" }));
  g.guardar();
  await ctx.close();
}

// ───────────────────────── Principal (tablet) ─────────────────────────
if (want("principal")) {
  const g = guia("principal");
  const ctx = await contexto({ width: 820, height: 1000 }, false);
  const p = await ctx.newPage();
  await entrar(g, p, cuenta("PRINCIPAL", "principal@genies.test"), clave("PRINCIPAL"), "Se abre directo el Inventario de hoy de Principal.");
  await g.paso(p, "Buscá un producto", "Escribí parte del nombre, o bajá por la lista. Los productos van por sección, como en el Excel.", p.getByRole("searchbox", { name: "Buscar producto" }));
  await g.paso(p, "Anotá el Decorado", "Cuántos pasteles de ese producto ya están decorados. Se guarda solo.", p.getByRole("textbox", { name: "Decorado de VAINILLA 8X2" }));
  await g.paso(p, "Anotá el Sin decorar", "Cuántos están hechos y falta decorarlos. Anotalo temprano: se descuenta de lo que hay que hornear.", p.getByRole("textbox", { name: "Sin decorar de VAINILLA 8X2" }));
  await g.paso(p, "Inventario total", "Se calcula solo: Decorado + Sin decorar. No se cambia.", p.getByText("Inventario total").nth(1).locator("xpath=.."));
  const terminar = p.getByRole("button", { name: "Terminé el inventario de hoy" });
  await g.paso(p, "Al final del día: «Terminé el inventario de hoy»", "Está al final de la lista. Después solo administración puede corregir.", terminar);
  await terminar.click();
  await p.waitForTimeout(800);
  await g.paso(p, "Confirmá", "Leé el mensaje y tocá «Sí, terminé». Si todavía falta algo, «Seguir anotando».", p.getByRole("dialog"));
  await p.keyboard.press("Escape");
  await ir(p, "/captura");
  await g.paso(p, "Rotación e Historial", "En el menú: Rotación (cuántos días tiene lo que está en vitrina) e Historial (lo que anotaste otros días).", p.getByRole("navigation", { name: "Menú principal" }));
  g.guardar();
  await ctx.close();
}

// ───────────────────────── Despacho (computadora) ─────────────────────────
if (want("despacho")) {
  const g = guia("despacho");
  const ctx = await contexto({ width: 1366, height: 768 }, false);
  const p = await ctx.newPage();
  await entrar(g, p, cuenta("DESPACHO", "despacho@genies.test"), clave("DESPACHO"), "Se abre directo «Lo que no se mandó», tu única pantalla.");
  await g.paso(p, "Arriba: lo que no salió ayer", "Lo que faltó el día anterior ya va sumado a lo que se manda hoy. Si al final sí salió, tocá «Sí salió ayer».", p.getByRole("heading", { name: "No salió ayer: se suma a lo de hoy" }).locator("xpath=.."));
  await g.paso(p, "Elegí la tienda", "Cypress, Chalets, Century, Altara o Palenque.", p.getByRole("tablist", { name: "Tienda" }));
  const fila = p.getByRole("textbox", { name: /^Se mandó de / }).first().locator("xpath=ancestor::tr[1]");
  await g.paso(p, "Mirá cuánto hay que mandar", "Cada producto dice cuánto hay que Mandar: el pedido de la tienda, más lo de ayer si dice «incluye».", fila);
  await g.paso(p, "Si salió menos, escribí cuánto salió", "Si salió todo, no escribas nada. Si salió menos, escribí cuánto salió en «Se mandó» y presioná Enter: la columna Falta dice cuánto faltó, y eso se suma solo mañana.", p.getByRole("textbox", { name: /^Se mandó de / }).first());
  g.guardar();
  await ctx.close();
}

// ───────────────────────── Supervisión (computadora) ─────────────────────────
const DIA_CUADRO = "2026-12-07"; // día completo (con batidas) para las capturas del cuadro

async function pasosCuadros(g, p, admin) {
  await ir(p, "/hoy");
  await g.paso(p, "Tiendas: quién ya terminó", "Tocá la tarjeta Tiendas para ver qué tiendas terminaron su inventario de hoy.", p.getByRole("link", { name: /Tiendas Qué tiendas/ }));
  await ir(p, "/dashboard");
  const tiendaCard = p.getByRole("button", { name: /Volver a abrir|Cerrar el día/ }).nth(1).locator("xpath=ancestor::*[.//h2][1]");
  await g.paso(p, "Cerrar o volver a abrir el día de una tienda", "Cada tarjeta dice cuántos productos contó la tienda. Si una tienda ya no va a anotar nada, «Cerrar el día». Si tiene que corregir algo, «Volver a abrir».", tiendaCard);
  if (admin) {
    await ir(p, "/sugeridos");
    await g.paso(p, "Sugeridos: de dónde sale el número", "Lo que la tienda debe tener (su objetivo) menos lo que ya tiene. En gris, lo calculado.", p.getByText("¿De dónde sale el número?").locator("xpath=.."));
    await g.paso(p, "Cambiá un sugerido", "Tocá el número, escribí el nuevo y presioná Enter. Si lo dejás vacío, vuelve al calculado.", p.getByRole("button", { name: /^Sugerido de VAINILLA 6X2 en Principal/ }));
  }
  await ir(p, `/cuadros?ver=completo&fecha=${DIA_CUADRO}`);
  await g.paso(p, "Cuadros: elegí qué ver e imprimir", "Cuadro completo, Hoja de cada pastelera, o las dos juntas.", p.getByText("¿Qué querés ver e imprimir?").locator("xpath=.."));
  await g.paso(p, "Elegí el día", "Hoy, o un día anterior para revisarlo o reimprimirlo (lo que cambies se guarda en ese día). Estas capturas son del lunes 7 de diciembre.", p.getByRole("button", { name: "Ver", exact: true }).locator("xpath=.."));
  await p.getByRole("tab", { name: "Despacho" }).click();
  await p.waitForTimeout(600);
  await g.paso(p, "Pestaña Despacho: lo que va a cada tienda", "Para armar los envíos. Cada tienda en su bloque: lo que se manda en negrita, el CM al lado y el sugerido en chico.", p.getByRole("tablist", { name: "Qué columnas ver" }));
  await g.paso(p, "Cambiá lo que se manda", "Sale del pedido de la tienda. Tocá el número, escribí el nuevo y presioná Enter. Vacío = vuelve al pedido.", p.getByRole("button", { name: /^Lo que se manda de VAINILLA 6X2 a Cypress/ }));
  await g.paso(p, "CM: el cambio de la tienda", "Lo que la tienda manda a Principal para cambiar. También se toca para corregirlo.", p.getByRole("button", { name: /^CM de VAINILLA 6X2 en Cypress/ }));
  await g.paso(p, "Total a enviar", "La suma de lo que se manda a las cinco tiendas, sin los cambios.", p.locator("th", { hasText: /^Total a enviar$/ }).first());
  await p.getByRole("tab", { name: "Producción" }).click();
  await p.waitForTimeout(600);
  await g.paso(p, "Pestaña Producción: DEC y PROD por batida", "Una casilla por batida. Escribí el número y presioná Enter: se guarda y baja al producto de abajo. En gris, lo automático: DEC 1 = lo sin decorar, y lo de cada PROD se decora en la batida siguiente.", p.locator('[aria-label^="Prod de"][aria-label*="batida 1"]').first());
  await g.paso(p, "Agregá una batida", "«+ Batida» agrega otra columna (hasta 10).", p.getByRole("button", { name: "+ Batida" }));
  await g.paso(p, "Restante", "Lo que queda sin decorar. En gris, la cuenta automática; si escribís un número, manda el tuyo.", p.getByRole("button", { name: /^Restante de VAINILLA 6X2/ }));
  await g.paso(p, "Total de masa por sección", "Al final de VAINILLA, CHOCOLATE y MIXTO, la fila «Total … sin porciones» suma la masa. CHOCOLATE incluye dulce de leche, crispie y fudge.", p.locator("tr", { hasText: "Total CHOCOLATE" }).first());
  await g.paso(p, "Libras por batida", "B1, B2… = libras de masa de cada batida (PROD × libras por unidad). En rojo, la batida que pasa de 100 lb.", p.locator("th", { hasText: /^B1/ }).first());
  await p.getByRole("tab", { name: "Todo" }).click();
  await p.waitForTimeout(600);
  await g.paso(p, "Pestaña Todo: Deco y Sin deco de Principal", "Lo que hay en Principal. Se toca para escribirlo; se guarda en el inventario de Principal de ese día.", p.getByRole("button", { name: /^Deco de VAINILLA 6X2/ }));
  await g.paso(p, "Revisá el SALDO", "SALDO = lo que hay en Principal + CM − lo que se manda. En rojo, falta producto: hay que hornear o mandar menos.", p.locator("th", { hasText: /^Saldo$/ }).first());
  await p.getByRole("button", { name: /^Imprimir/ }).first().click();
  await p.waitForTimeout(500);
  await g.paso(p, "Imprimí", "El botón de imprimir abre las opciones: qué columnas del cuadro completo (Despacho, Producción o Todo), papel (carta u oficio), tamaño de la letra y orientación. Tocá «Imprimir» y, en la ventana del navegador, dejá la escala en «Predeterminada».", p.getByRole("dialog", { name: "Opciones de impresión" }));
  await p.keyboard.press("Escape");
  await ir(p, `/cuadros?ver=areas&fecha=${DIA_CUADRO}`);
  await g.paso(p, "Hoja de cada pastelera", "El cuadro de cada área con lo que hay que hornear (o decorar) en cada batida. Al imprimir sale solo el día elegido.", p.locator("main article").first().locator("h2").first().locator("xpath=.."));
  await ir(p, `/cuadros/despacho?fecha=${DIA_CUADRO}`);
  await g.paso(p, "Hoja de cada tienda", "Una hoja por tienda, para tachar lo que se manda al empacar.", p.getByRole("button", { name: "Imprimir hojas de tiendas" }));
  await ir(p, "/envios");
  await g.paso(p, "Lo que no se mandó", "Al despachar, elegí la tienda y escribí cuánto salió si no salió todo. Lo que falte se suma solo mañana.", p.getByRole("tablist", { name: "Tienda" }));
  await ir(p, "/rotacion");
  await g.paso(p, "Rotación", "Cuántos días lleva cada producto en cada tienda. Filtrá por sucursal.", p.getByRole("combobox", { name: "Filtrar por sucursal" }));
  await ir(p, "/historial");
  await g.paso(p, "Historial", "Elegí fecha y sucursal y tocá «Ver». Con Principal elegida, sale el cuadro completo de ese día.", p.getByRole("button", { name: "Ver" }).locator("xpath=.."));
}

if (want("supervision")) {
  const g = guia("supervision");
  const ctx = await contexto({ width: 1366, height: 768 }, false);
  const p = await ctx.newPage();
  await entrar(g, p, cuenta("SUPERVISOR", "supervisor1@genies.test"), clave("SUPERVISOR"), "Se abre Hoy: el trabajo del día en tarjetas.");
  await g.paso(p, "Hoy: el trabajo del día", "Cada tarjeta abre una pantalla. Podés abrirlas en el orden que quieras.", p.getByRole("heading", { name: /El trabajo de hoy/ }).locator("xpath=.."));
  await pasosCuadros(g, p, false);
  g.guardar();
  await ctx.close();
}

// ───────────────────────── Administración (computadora) ─────────────────────────
if (want("administracion")) {
  const g = guia("administracion");
  const ctx = await contexto({ width: 1366, height: 768 }, false);
  const p = await ctx.newPage();
  await entrar(g, p, cuenta("ADMIN", "admin@genies.test"), clave("ADMIN"), "Se abre Hoy: el trabajo del día en tarjetas.");
  await g.paso(p, "Hoy: el trabajo del día", "Tiendas, Sugeridos, Cuadros y Lo que no se mandó. Tocá cualquier tarjeta, en el orden que quieras.", p.getByRole("heading", { name: /El trabajo de hoy/ }).locator("xpath=.."));
  await g.paso(p, "Hojas para imprimir", "Cuadro completo, Hoja de cada pastelera y Hoja de cada tienda. Cada botón abre directo lo que hay que imprimir.", p.getByRole("heading", { name: /Hojas para imprimir/ }).locator("xpath=.."));
  await pasosCuadros(g, p, true);
  await ir(p, "/cambios");
  await g.paso(p, "Registro de cambios", "Quién anotó o cambió qué, y cuándo, con el antes y el después. Filtrá por día, persona y sucursal.", p.getByRole("combobox", { name: "Persona" }).locator("xpath=.."));
  await ir(p, "/catalogos");
  await g.paso(p, "Catálogos", "Productos, Objetivos por tienda, Pasteleras, Áreas y Usuarios. Cada tarjeta es su propia pantalla.", p.locator("main").getByRole("link", { name: /^Productos/ }).locator("xpath=.."));
  await ir(p, "/catalogos/productos");
  await g.paso(p, "Productos: agregá uno nuevo", "«Nuevo producto» abre el formulario.", p.getByRole("button", { name: "Nuevo producto" }));
  await g.paso(p, "Productos: buscá y filtrá", "Buscá por nombre o tamaño. Activos, Inactivos, Temporada o Todos.", p.getByRole("searchbox", { name: "Buscar por nombre o tamaño…" }).locator("xpath=.."));
  await g.paso(p, "Productos: tocá uno para cambiarlo", "Cada producto muestra su área, si se decora y sus libras por unidad.", p.getByRole("button", { name: /^VAINILLA · 6X2/ }));
  await p.getByRole("button", { name: /^VAINILLA · 6X2/ }).click();
  await p.waitForTimeout(1000);
  await g.paso(p, "El formulario del producto", "Nombre, tamaño, sección, área (quién lo hace), si lleva decoración y quién lo decora, posición en la lista, libras por unidad y temporada. «Dar de baja» lo desactiva sin borrar su historial.", p.getByRole("dialog"));
  await p.keyboard.press("Escape");
  await ir(p, "/catalogos/reglas");
  await g.paso(p, "Objetivos por tienda", "Cuántas unidades debe tener cada tienda por día. Es la base del sugerido.", p.locator("main table").first());
  await ir(p, "/pasteleras");
  await g.paso(p, "Pasteleras", "Quién trabaja en cada área: nombre, área y si está activa. El cuadro de cada área sale a nombre de sus pasteleras activas.", p.locator("main article").first());
  await ir(p, "/catalogos/areas");
  await g.paso(p, "Áreas de producción", "Los cuadros de producción y qué productos lleva cada uno. «En equipo» = una sola hoja para todas.", p.locator("main article, main li").first());
  await ir(p, "/catalogos/usuarios");
  await g.paso(p, "Usuarios", "Las cuentas: nombre, rol, sucursal y contraseña.", p.locator("main table, main li").first());
  await g.paso(p, "Salir", "Para cerrar tu sesión, tocá «Salir», arriba a la derecha.", p.getByRole("button", { name: "Salir" }));
  g.guardar();
  await ctx.close();
}

await b.close();
