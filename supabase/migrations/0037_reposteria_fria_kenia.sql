-- 10 dic 2026 (usuario): Kenia (Producción 1) hace la repostería fría de pastel:
-- 3 leches, chocolate frío (chocoalemán, chococrema, selva negra), vainilla frío
-- (eclipse, cookies, durazno chantilly) y chocoalmendra, con sus porciones.
-- Antes estaban en Producción 6 (Jenny). Profiteroles, relámpagos y flanes
-- siguen con Heidy; los vasos, con Jenny. Quién los decora queda sin definir.
update productos set area_id = 1
where id in (111, 175, 112,        -- 3 LECHES grande, pequeño, porciones
             114, 113, 176,        -- CHOCOALEMAN 6, 8, porciones
             122, 121, 123,        -- CHOCOCREMA 6, 8, porciones
             128, 127, 129,        -- CHOCOALMENDRA 6, 8, porciones
             125, 124, 126,        -- SELVA NEGRA 6, 8, porciones
             120, 119, 177,        -- ECLIPSE 6, 8, porciones
             116, 115, 178,        -- COOKIES 6, 8, porciones
             150);                 -- DURAZNO CHANTILLY 6

-- 10 dic 2026 (usuario): toda la REPOSTERIA FRIA va con Kenia, también
-- profiteroles, relámpagos, flanes (y copas) y chocoflan, que estaban con Heidy.
update productos set area_id = 1 where activo and categoria = 'REPOSTERIA FRIA' and area_id <> 1;
