-- 9 dic 2026, nota de la dueña (8 dic):
-- 1 y 4) Heidy hace los cheesecakes y Jenny los decora: llevan decoración y
--        los decora Producción 6 (salen en «PARA DECORAR» de la hoja de Jenny).
update productos set lleva_decoracion = true, area_decoracion_id = 9
where id in (87, 89, 166, 167, 168); -- CHEESECAKE GRANDE, PEQUEÑO, OREO, FRESA, MARACUYA

-- 1) «Porciones de pastel de 8» son las porciones del dulce de leche
--    chocolate: van en CHOCOLATE, después de DULCE DE LECHE CHOCOLATE 10.
update productos set nombre = 'Porciones DULCE DE LECHE CHOCOLATE', categoria = 'CHOCOLATE', orden = 147
where id = 25;

-- 2) Carolina produce los pastelitos de piña (Producción 4B, sola).
update productos set area_id = 5 where id = 102; -- PASTELITOS PIÑA

-- 3) Carne y pollo los hacen las dos: Carolina produce y Silvia hornea.
update areas_produccion set encargadas = 'Carolina y Silvia' where id = 10;
