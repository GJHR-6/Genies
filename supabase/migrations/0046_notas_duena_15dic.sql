-- 15 dic 2026 (nota de la dueña):
-- INDIVIDUALES 4X2 VAINILLA lleva decoración (no salía en DEC cuando se pedía).
update productos set lleva_decoracion = true where id = 38;
-- Libras con 3 decimales (para media masa de 8).
alter table productos alter column libras type numeric(7,3);
-- Un mixto son 2 tortas (1 vainilla y 1 chocolate): cada mixto lleva media
-- masa. 2 mixtos de 8 = 1.75 lb; 2 de 10 = 2.5 lb (el de 6 ya estaba: 0.5).
update productos set libras = 0.875 where id = 20;
update productos set libras = 1.25 where id = 21;
-- ECLIPSE 6 y 8: no van en la decoración general, los decora Jenny (área 9).
update productos set lleva_decoracion = true, area_decoracion_id = 9 where id in (119, 120);
