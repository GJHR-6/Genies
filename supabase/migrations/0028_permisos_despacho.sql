-- 0028 · Permisos del rol «despacho» (30 nov 2026)
-- Despacho solo usa «Lo que no se mandó»: necesita LEER el inventario de
-- hoy de todas las sucursales (pedido, CM, ajuste de lo que se manda,
-- decorado / sin decorar de Principal) y ANOTAR lo que no salió. No escribe
-- inventarios, cierres ni catálogos. Su perfil va sin sucursal, así que las
-- políticas de las tiendas (sucursal_id = sucursal_actual()) no le dan nada.

create or replace function public.es_despacho()
returns boolean
language sql
stable security definer
set search_path to 'public'
as $$
  select coalesce(rol_actual() = 'despacho', false)
$$;

-- Leer el inventario de todas las sucursales (solo lectura).
create policy mov_lectura_despacho on public.movimientos_diarios
  for select using (es_despacho());

-- Lo que no se mandó: leer, anotar, corregir y borrar (vacío = salió todo).
create policy no_enviados_despacho_sel on public.no_enviados
  for select using (es_despacho());
create policy no_enviados_despacho_ins on public.no_enviados
  for insert with check (es_despacho());
create policy no_enviados_despacho_upd on public.no_enviados
  for update using (es_despacho()) with check (es_despacho());
create policy no_enviados_despacho_del on public.no_enviados
  for delete using (es_despacho());
