-- 10 dic 2026 (usuario):
-- Profiteroles, relámpagos y las copas de flan los hace Heidy (Producción 3).
update productos set area_id = 3 where id in (130, 131, 133, 135);
-- Repostería fría de chocolate y vainilla: la produce Kenia (en su hoja sale
-- resumida: CHOCOLATE FRÍO 6 / 8 y Total vainilla frío) y la decora Jenny
-- (Producción 6, área 9), producto por producto, en «PARA DECORAR» de su hoja.
update productos set lleva_decoracion = true, area_decoracion_id = 9
where id in (114, 113, 122, 121, 128, 127, 125, 124, 116, 115, 150);
