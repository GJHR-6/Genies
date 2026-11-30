import type { Enums } from "@/lib/types";

export type RolUsuario = Enums<"rol_usuario">;

/**
 * Rutas del día (admin y supervisor, 30 nov): portada, tiendas, cuadros e
 * impresión, lo que no se mandó.
 */
export const RUTAS_GESTION = ["/hoy", "/dashboard", "/cuadros", "/envios"] as const;

/** Rutas solo de administración: configuración del negocio. */
export const RUTAS_SOLO_ADMIN = [
  "/sugeridos",
  "/catalogos",
  "/asignar",
  "/pasteleras",
  "/cambios",
] as const;

/** Rutas que exigen admin o supervisor (además del RLS en la base de datos). */
export const RUTAS_ADMIN = [...RUTAS_GESTION, ...RUTAS_SOLO_ADMIN] as const;

/**
 * Rutas del rol «despacho» (30 nov): solo «Lo que no se mandó». Todo lo
 * demás lo manda ahí.
 */
export const RUTAS_DESPACHO = ["/envios"] as const;

/** Pantalla inicial según el rol del perfil. */
export function rutaInicio(rol: RolUsuario): string {
  if (rol === "admin" || rol === "supervisor") return "/hoy";
  if (rol === "despacho") return "/envios";
  return "/captura";
}

const coincide = (pathname: string, rutas: readonly string[]) =>
  rutas.some((ruta) => pathname === ruta || pathname.startsWith(`${ruta}/`));

/** ¿Puede este rol abrir esta pantalla? (despacho se maneja aparte). */
export function puedeAbrir(rol: RolUsuario, pathname: string): boolean {
  if (coincide(pathname, RUTAS_SOLO_ADMIN)) return rol === "admin";
  if (coincide(pathname, RUTAS_GESTION)) return rol === "admin" || rol === "supervisor";
  return true;
}

/** Ve todas las sucursales (historial, rotación). */
export function veTodasLasSucursales(rol: RolUsuario | undefined | null): boolean {
  return rol === "admin" || rol === "supervisor";
}

export function esRutaDespacho(pathname: string): boolean {
  return RUTAS_DESPACHO.some(
    (ruta) => pathname === ruta || pathname.startsWith(`${ruta}/`)
  );
}

export function esRutaAdmin(pathname: string): boolean {
  return RUTAS_ADMIN.some(
    (ruta) => pathname === ruta || pathname.startsWith(`${ruta}/`)
  );
}
