"use client";

import { createContext, useContext } from "react";
import type { RolUsuario } from "@/lib/roles";

/**
 * El rol de quien usa la app, disponible en cualquier pantalla (30 nov).
 * Solo sirve para mostrar u ocultar botones: los permisos de verdad los
 * ponen el proxy y la base de datos (RLS).
 */
const RolContext = createContext<RolUsuario | null>(null);

export function RolProvider({ rol, children }: { rol: RolUsuario; children: React.ReactNode }) {
  return <RolContext.Provider value={rol}>{children}</RolContext.Provider>;
}

export function useRol(): RolUsuario | null {
  return useContext(RolContext);
}

/** Muestra su contenido solo a administración (p. ej. Sugeridos). */
export function SoloParaAdmin({ children }: { children: React.ReactNode }) {
  return useRol() === "admin" ? <>{children}</> : null;
}
