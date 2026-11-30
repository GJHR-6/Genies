-- 0031 · Registro de cambios (30 nov 2026)
-- Para que la dueña vea quién anotó o cambió qué y cuándo. Lo escribe la
-- base misma con un trigger en cada tabla que importa, así nadie lo salta
-- (tampoco un cambio hecho desde otra herramienta). Solo administración lo
-- lee; nadie lo puede editar ni borrar desde la app.

create table if not exists public.registro_cambios (
  id bigserial primary key,
  cuando timestamptz not null default now(),
  usuario_id uuid,
  -- Nombre (o correo) y rol de quien hizo el cambio, tal como eran en ese
  -- momento. Sin usuario = un proceso del sistema (scripts, importaciones).
  usuario text,
  rol text,
  tabla text not null,
  accion text not null check (accion in ('alta', 'cambio', 'baja')),
  fecha date,
  sucursal_id smallint,
  producto_id integer,
  -- {campo: [antes, después]} en un cambio; {campo: valor} en un alta o baja.
  cambios jsonb not null
);

create index if not exists registro_cambios_cuando_idx on public.registro_cambios (cuando desc);
create index if not exists registro_cambios_usuario_idx on public.registro_cambios (usuario_id, cuando desc);

alter table public.registro_cambios enable row level security;
create policy registro_lectura_admin on public.registro_cambios
  for select using (es_admin());

create or replace function public.registrar_cambio()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  viejo jsonb := case when tg_op in ('UPDATE', 'DELETE') then to_jsonb(old) end;
  nuevo jsonb := case when tg_op in ('INSERT', 'UPDATE') then to_jsonb(new) end;
  fila jsonb := coalesce(nuevo, viejo);
  ignorar text[] := array['id', 'updated_at', 'updated_by', 'created_at', 'enviado_by'];
  diff jsonb := '{}'::jsonb;
  k text;
  quien uuid := auth.uid();
  nombre text;
  su_rol text;
begin
  -- Los recálculos en cadena (el saldo inicial de los días siguientes) no
  -- son cambios de una persona.
  if pg_trigger_depth() > 1 then
    return null;
  end if;

  if tg_op = 'UPDATE' then
    for k in select jsonb_object_keys(nuevo) loop
      if not (k = any(ignorar)) and (viejo -> k) is distinct from (nuevo -> k) then
        diff := diff || jsonb_build_object(k, jsonb_build_array(viejo -> k, nuevo -> k));
      end if;
    end loop;
    if diff = '{}'::jsonb then
      return null;
    end if;
  else
    -- Alta o baja: los campos con algo (sin ceros ni vacíos).
    for k in select jsonb_object_keys(fila) loop
      if not (k = any(ignorar))
         and fila -> k <> 'null'::jsonb
         and fila -> k <> '0'::jsonb
         and fila -> k <> 'false'::jsonb then
        diff := diff || jsonb_build_object(k, fila -> k);
      end if;
    end loop;
  end if;

  if quien is not null then
    select coalesce(p.nombre, u.email), p.rol::text
      into nombre, su_rol
      from auth.users u left join perfiles p on p.user_id = u.id
     where u.id = quien;
  end if;

  insert into registro_cambios (usuario_id, usuario, rol, tabla, accion, fecha, sucursal_id, producto_id, cambios)
  values (
    quien,
    coalesce(nombre, case when quien is null then 'Sistema' end),
    su_rol,
    tg_table_name,
    case tg_op when 'INSERT' then 'alta' when 'UPDATE' then 'cambio' else 'baja' end,
    (fila ->> 'fecha')::date,
    (fila ->> 'sucursal_id')::smallint,
    case when tg_table_name = 'productos' then (fila ->> 'id')::integer else (fila ->> 'producto_id')::integer end,
    diff
  );
  return null;
end;
$$;

-- Que nadie la llame a mano.
revoke all on function public.registrar_cambio() from public, anon, authenticated;

do $$
declare t text;
begin
  foreach t in array array['movimientos_diarios', 'cierres_dia', 'no_enviados', 'batidas_ajuste',
                           'productos', 'reglas_sugerido', 'pasteleras', 'areas_produccion', 'perfiles']
  loop
    execute format('drop trigger if exists registrar_cambio on public.%I', t);
    execute format(
      'create trigger registrar_cambio after insert or update or delete on public.%I
         for each row execute function public.registrar_cambio()', t);
  end loop;
end $$;
