-- 0027 · Rol «despacho» (30 nov 2026)
-- Usuario exclusivo para «Lo que no se mandó» (/envios). Va solo: un valor
-- nuevo de un enum no se puede usar en la misma transacción en que se crea
-- (error 55P04); los permisos van en 0028.
alter type public.rol_usuario add value if not exists 'despacho';
