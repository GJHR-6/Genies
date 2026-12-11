-- 10 dic 2026 (usuario): se quita el ENVINADO (6 y 8). Se da de baja, no se
-- borra: ya tiene filas anotadas. GALLETAS ESPECIALES: las hace y las decora
-- Audry (Producción 5, área 6), en «PARA DECORAR» de su hoja y no en el
-- cuadro general de Decoración.
update productos set activo = false where id in (198, 199);
update productos set area_decoracion_id = 6 where id = 101;
