-- 10 dic 2026: en el cuadro completo, lo de cada batida de PROD pasa solo a DEC
-- en la batida siguiente (productos que llevan decoración). La dueña puede
-- elegir, producto por producto y día por día, que la última producción NO se
-- decore (queda en RESTANTE). Se guarda en la fila de Principal de ese día.
alter table public.movimientos_diarios
  add column if not exists no_decorar_ultima boolean not null default false;

comment on column public.movimientos_diarios.no_decorar_ultima is
  'Fila de Principal: true = lo de la última batida de PROD de ese producto no pasa a DEC (queda en RESTANTE).';
