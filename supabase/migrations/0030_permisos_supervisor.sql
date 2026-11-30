-- 0030 · Permisos del rol «supervisor» (30 nov 2026)
-- Ve y ajusta el día como administración: inventario de todas las
-- sucursales (lo que se manda, CM, DECO / SIN DECO / RESTANTE de Principal),
-- batidas, días terminados (cerrar y reabrir) y lo que no se mandó. NO cambia
-- sugeridos (`sugerido_override`), catálogos, objetivos ni usuarios. Perfil
-- sin sucursal.

create or replace function public.es_supervisor()
returns boolean
language sql
stable security definer
set search_path to 'public'
as $$
  select coalesce(rol_actual() = 'supervisor', false)
$$;

-- Inventario: leer y ajustar todas las sucursales.
create policy mov_lectura_supervisor on public.movimientos_diarios
  for select using (es_supervisor());
create policy mov_insertar_supervisor on public.movimientos_diarios
  for insert with check (es_supervisor());
create policy mov_actualizar_supervisor on public.movimientos_diarios
  for update using (es_supervisor()) with check (es_supervisor());

-- El trigger que protege el inventario: el supervisor puede como
-- administración (cualquier día, día terminado, lo que se manda), pero el
-- sugerido a mano queda como estaba.
create or replace function public.proteger_movimiento()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  hoy date := hoy_tegucigalpa();
begin
  if auth.uid() is null or es_admin() or pg_trigger_depth() > 1 then
    return new;
  end if;

  if es_supervisor() then
    new.updated_by := auth.uid();
    new.sugerido_override := case when tg_op = 'INSERT' then null else old.sugerido_override end;
    return new;
  end if;

  if new.fecha not between hoy - 1 and hoy
     or (tg_op = 'UPDATE' and old.fecha not between hoy - 1 and hoy) then
    raise exception 'Solo se puede anotar el inventario de hoy'
      using errcode = '42501';
  end if;

  if exists (
    select 1 from cierres_dia c
    where c.fecha = new.fecha
      and c.sucursal_id = new.sucursal_id
      and c.estado = 'cerrado'
  ) then
    raise exception 'Ese día ya se terminó; solo administración puede corregirlo'
      using errcode = '42501';
  end if;

  new.updated_by := auth.uid();
  if tg_op = 'INSERT' then
    new.mandar_override := null;
    new.sugerido_override := null;
  else
    new.mandar_override := old.mandar_override;
    new.sugerido_override := old.sugerido_override;
  end if;
  return new;
end;
$function$;

-- Días: ver todos, terminar y reabrir.
create policy cierre_supervisor on public.cierres_dia
  for all using (es_supervisor()) with check (es_supervisor());

-- Batidas del cuadro completo (DEC / PROD por batida).
create policy batajuste_supervisor on public.batidas_ajuste
  for all using (es_supervisor()) with check (es_supervisor());

-- Lo que no se mandó.
create policy no_enviados_supervisor on public.no_enviados
  for all using (es_supervisor()) with check (es_supervisor());

-- Reparto guardado (solo lectura, por si se abre un día viejo).
create policy asig_lectura_supervisor on public.asignaciones
  for select using (es_supervisor());
create policy planes_lectura_supervisor on public.planes_dia
  for select using (es_supervisor());
