-- 8 dic 2026: CHOCOLATE CRISPIE y CHOCOLATE FUDGE son productos distintos
-- (regla de la dueña: una pleca separa dos productos).
-- Los 4 «CHOCOLATE CRISPIE / FUDGE» (155, 71, 185, 156) pasan a ser CRISPIE
-- y conservan su historial y lo anotado. Se crean 4 FUDGE con la misma
-- configuración (sección, área, decoración, libras) y los mismos objetivos
-- por tienda. Orden: crispie 6/8/10, porciones crispie, fudge 6/8/10,
-- porciones fudge (entre dulce de leche y MIXTO).
do $$
declare
  par record;
  nuevo int;
begin
  for par in
    select * from (values
      (155, 'CHOCOLATE CRISPIE 6',            'CHOCOLATE FUDGE 6',            148, 152),
      (71,  'CHOCOLATE CRISPIE 8',            'CHOCOLATE FUDGE 8',            149, 153),
      (185, 'CHOCOLATE CRISPIE 10',           'CHOCOLATE FUDGE 10',           150, 154),
      (156, 'Porciones CHOCOLATE CRISPIE',    'Porciones CHOCOLATE FUDGE',    151, 155)
    ) as t(id_viejo, crispie, fudge, orden_crispie, orden_fudge)
  loop
    update productos set nombre = par.crispie, orden = par.orden_crispie where id = par.id_viejo;

    insert into productos (nombre, categoria, tamano, departamento_id, lleva_decoracion, activo,
                           area_id, orden_area, orden, temporada, libras, area_decoracion_id)
    select par.fudge, categoria, tamano, departamento_id, lleva_decoracion, activo,
           area_id, orden_area, par.orden_fudge, temporada, libras, area_decoracion_id
    from productos where id = par.id_viejo
    returning id into nuevo;

    insert into reglas_sugerido (producto_id, sucursal_id, dia_semana, objetivo)
    select nuevo, sucursal_id, dia_semana, objetivo
    from reglas_sugerido where producto_id = par.id_viejo;
  end loop;
end $$;
