-- 0029 · Rol «supervisor» (30 nov 2026)
-- Para cuando la dueña no está: lleva el día de producción (cuadros,
-- impresión, cerrar / reabrir días, lo que no se mandó) sin tocar la
-- configuración (catálogos, objetivos, sugeridos, usuarios). Va solo por el
-- error 55P04; los permisos van en 0030.
alter type public.rol_usuario add value if not exists 'supervisor';
