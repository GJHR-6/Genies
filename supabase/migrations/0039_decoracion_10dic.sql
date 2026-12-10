-- 10 dic 2026 (usuario): quién lleva decoración.
update productos set lleva_decoracion = false, area_decoracion_id = null where id in (36, 74);  -- VOLTEADO MINI CAKE, QUESADILLA DE TRIGO
update productos set lleva_decoracion = true where id = 40;                                   -- INDIVIDUALES 4X2 CHOCOLATE
update productos set lleva_decoracion = true, area_decoracion_id = 9 where id = 43;           -- RED VELVET (6): decora Jenny
update productos set lleva_decoracion = false, area_decoracion_id = null where id in (72, 46, 100); -- ENCANELADOS, PIE POLLO, MIGA/CHOCO

-- DECORADAS (galletas) = GALLETAS ESPECIALES: van en PERSONALES debajo de TWINKIE
-- y llevan decoración (conservan historial, objetivos y área).
update productos set nombre = 'GALLETAS ESPECIALES', categoria = 'PERSONALES', orden = 485, lleva_decoracion = true where id = 101;
