-- 7 dic 2026, pedido de Arlette: CHOCOLATE, DULCE DE LECHE CHOCOLATE y
-- CHOCOLATE CRISPIE / FUDGE en la misma sección (CHOCOLATE), para tener un
-- solo total de masa al final. La masa es igual a la de vainilla:
-- 6 = 1 lb · 8 = 1.75 lb · 10 = 2.5 lb (las porciones no llevan libras).
-- Orden: CHOCOLATE 6/8/10, Porciones CHOCOLATE, dulce de leche 6/8/10,
-- crispie / fudge 6/8/10 y sus porciones (antes de MIXTO, que empieza en 160).

update productos set categoria = 'CHOCOLATE', orden = 142, libras = 1.00 where id = 24;  -- DULCE DE LECHE CHOCOLATE 6
update productos set categoria = 'CHOCOLATE', orden = 144, libras = 1.75 where id = 57;  -- DULCE LECHE CHOCOLATE 8
update productos set categoria = 'CHOCOLATE', orden = 146, libras = 2.50 where id = 37;  -- DULCE DE LECHE CHOCOLATE 10
update productos set categoria = 'CHOCOLATE', orden = 150, libras = 1.00 where id = 155; -- CHOCOLATE CRISPIE / FUDGE 6
update productos set categoria = 'CHOCOLATE', orden = 152, libras = 1.75 where id = 71;  -- CHOCOLATE CRISPIE / FUDGE 8
update productos set categoria = 'CHOCOLATE', orden = 154, libras = 2.50 where id = 185; -- CHOCOLATE CRISPIE / FUDGE 10
update productos set categoria = 'CHOCOLATE', orden = 156               where id = 156; -- Porciones CHOCOLATE CRISPIE / FUDGE
