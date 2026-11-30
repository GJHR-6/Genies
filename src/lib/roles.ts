import type { Enums } from "@/lib/types";

export type RolUsuario = Enums<"rol_usuario">;

/** Rutas que exigen rol admin (además del RLS en la base de datos). */
export const RUTAS_ADMIN = [
  "/hoy",
  "/dashboard",
  "/sugeridos",
  "/cuadros",
  "/catalogos",
  "/asignar",
  "/pasteleras",
  "/envios",
] as const;

/**
 * Rutas del rol «despacho» (30 nov): solo «Lo que no se mandó». Todo lo
 * demás lo manda ahí.
 */
export const RUTAS_DESPACHO = ["/envios"] as const;

/** Pantalla inicial según el rol del perfil. */
export function rutaInicio(rol: RolUsuario): string {
  if (rol === "admin") return "/hoy";
  if (rol === "despacho") return "/envios";
  return "/captura";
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
