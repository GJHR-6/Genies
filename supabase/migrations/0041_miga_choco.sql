-- 10 dic 2026 (usuario): MIGA/CHOCO son dos productos y los hacen Melissa o
-- Johanna (Producción 2), ya no Carolina (Producción 4B).
-- MIGA conserva el id 100 (historial y objetivos); CHOCO es nuevo (id 197),
-- con la misma configuración y los mismos objetivos.
do $$
declare nuevo int;
begin
  update productos set nombre = 'MIGA', area_id = 2, orden = 1288 where id = 100;
  insert into productos (nombre, categoria, orden, activo, area_id, lleva_decoracion, libras, temporada, departamento_id, tamano, area_decoracion_id)
  select 'CHOCO', categoria, 1289, true, 2, lleva_decoracion, libras, temporada, departamento_id, tamano, area_decoracion_id
  from productos where id = 100
  returning id into nuevo;
  insert into reglas_sugerido (producto_id, sucursal_id, dia_semana, objetivo)
  select nuevo, sucursal_id, dia_semana, objetivo from reglas_sugerido where producto_id = 100;
  -- Producción 2: el cuadro dice «Melissa y Johanna».
  update areas_produccion set encargadas = 'Melissa y Johanna' where id = 2;
end $$;
