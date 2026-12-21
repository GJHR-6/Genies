-- 21 dic 2026 · La dueña: PASTELITOS CARNE vuelven con Carolina (Producción 4B).
-- Los de pollo siguen con Silvia (0047).
update public.productos
set area_id = (select id from public.areas_produccion where nombre = 'Producción 4B')
where nombre = 'PASTELITOS CARNE' and activo;
