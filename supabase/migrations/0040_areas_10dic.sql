-- 10 dic 2026 (usuario): áreas de producción.
-- Fuera de producción (sin área): profiteroles, relámpagos y las copas de flan.
update productos set area_id = null where id in (130, 131, 133, 135);
-- Flan de vainilla, flan coco y chocoflan (y sus porciones): Heidy.
update productos set area_id = 3 where id in (132, 134, 140, 139);
-- Red velvet (6): solo Melissa (Producción 2); lo decora Jenny.
update productos set area_id = 2 where id = 43;
