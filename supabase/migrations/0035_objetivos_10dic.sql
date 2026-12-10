-- 10 dic 2026: objetivos por tienda de la hoja «SUGERIDOS PARA CAMBIAR» del Excel de la dueña (fotos del 10 dic).
-- Solo los pares producto × sucursal que cambian; cada uno se borra y se vuelve a insertar (vacío = la tienda no lleva el producto).
-- Pendientes de confirmar (sin tocar): CHEESECAKE PEQ F-O-MAR «1 CADA UNO» y el significado de «1V/2S» en Altara.
begin;
delete from reglas_sugerido where producto_id = 8 and sucursal_id = 2; -- VAINILLA 6X2
insert into reglas_sugerido (producto_id, sucursal_id, dia_semana, objetivo) values (8, 2, 1, 12);
insert into reglas_sugerido (producto_id, sucursal_id, dia_semana, objetivo) values (8, 2, 2, 12);
insert into reglas_sugerido (producto_id, sucursal_id, dia_semana, objetivo) values (8, 2, 3, 12);
insert into reglas_sugerido (producto_id, sucursal_id, dia_semana, objetivo) values (8, 2, 4, 12);
insert into reglas_sugerido (producto_id, sucursal_id, dia_semana, objetivo) values (8, 2, 5, 12);
insert into reglas_sugerido (producto_id, sucursal_id, dia_semana, objetivo) values (8, 2, 0, 24);
insert into reglas_sugerido (producto_id, sucursal_id, dia_semana, objetivo) values (8, 2, 6, 24);
delete from reglas_sugerido where producto_id = 8 and sucursal_id = 1; -- VAINILLA 6X2
insert into reglas_sugerido (producto_id, sucursal_id, dia_semana, objetivo) values (8, 1, null, 60);
delete from reglas_sugerido where producto_id = 9 and sucursal_id = 1; -- VAINILLA 8X2
insert into reglas_sugerido (producto_id, sucursal_id, dia_semana, objetivo) values (9, 1, null, 60);
delete from reglas_sugerido where producto_id = 19 and sucursal_id = 1; -- MIXTO 6X2
insert into reglas_sugerido (producto_id, sucursal_id, dia_semana, objetivo) values (19, 1, null, 12);
delete from reglas_sugerido where producto_id = 20 and sucursal_id = 1; -- MIXTO 8X2
insert into reglas_sugerido (producto_id, sucursal_id, dia_semana, objetivo) values (20, 1, null, 12);
delete from reglas_sugerido where producto_id = 21 and sucursal_id = 1; -- MIXTO 10X2
insert into reglas_sugerido (producto_id, sucursal_id, dia_semana, objetivo) values (21, 1, null, 12);
delete from reglas_sugerido where producto_id = 23 and sucursal_id = 1; -- ZANAHORIA 10
insert into reglas_sugerido (producto_id, sucursal_id, dia_semana, objetivo) values (23, 1, null, 6);
delete from reglas_sugerido where producto_id = 24 and sucursal_id = 1; -- DULCE DE LECHE CHOCOLATE 6
insert into reglas_sugerido (producto_id, sucursal_id, dia_semana, objetivo) values (24, 1, null, 8);
delete from reglas_sugerido where producto_id = 26 and sucursal_id = 1; -- ZANAHORIA 8
insert into reglas_sugerido (producto_id, sucursal_id, dia_semana, objetivo) values (26, 1, null, 8);
delete from reglas_sugerido where producto_id = 27 and sucursal_id = 1; -- ZANAHORIA 6
insert into reglas_sugerido (producto_id, sucursal_id, dia_semana, objetivo) values (27, 1, null, 10);
delete from reglas_sugerido where producto_id = 29 and sucursal_id = 1; -- ALMENDRA
insert into reglas_sugerido (producto_id, sucursal_id, dia_semana, objetivo) values (29, 1, null, 8);
delete from reglas_sugerido where producto_id = 31 and sucursal_id = 1; -- MARMOLEADO
insert into reglas_sugerido (producto_id, sucursal_id, dia_semana, objetivo) values (31, 1, null, 10);
delete from reglas_sugerido where producto_id = 33 and sucursal_id = 1; -- TERCIOPELO 8
insert into reglas_sugerido (producto_id, sucursal_id, dia_semana, objetivo) values (33, 1, null, 8);
delete from reglas_sugerido where producto_id = 34 and sucursal_id = 1; -- TERCIOPELO 6
insert into reglas_sugerido (producto_id, sucursal_id, dia_semana, objetivo) values (34, 1, null, 8);
delete from reglas_sugerido where producto_id = 36 and sucursal_id = 1; -- VOLTEADO MINI CAKE
insert into reglas_sugerido (producto_id, sucursal_id, dia_semana, objetivo) values (36, 1, null, 8);
delete from reglas_sugerido where producto_id = 37 and sucursal_id = 1; -- DULCE DE LECHE CHOCOLATE 10
insert into reglas_sugerido (producto_id, sucursal_id, dia_semana, objetivo) values (37, 1, null, 4);
delete from reglas_sugerido where producto_id = 38 and sucursal_id = 1; -- INDIVIDUALES 4X2 VAINILLA
insert into reglas_sugerido (producto_id, sucursal_id, dia_semana, objetivo) values (38, 1, null, 36);
delete from reglas_sugerido where producto_id = 39 and sucursal_id = 1; -- VAINILLA CON LUSTRE (6)
insert into reglas_sugerido (producto_id, sucursal_id, dia_semana, objetivo) values (39, 1, null, 20);
delete from reglas_sugerido where producto_id = 40 and sucursal_id = 1; -- INDIVIDUALES 4X2 CHOCOLATE
insert into reglas_sugerido (producto_id, sucursal_id, dia_semana, objetivo) values (40, 1, null, 12);
delete from reglas_sugerido where producto_id = 42 and sucursal_id = 1; -- CHOCOLATE (6)
insert into reglas_sugerido (producto_id, sucursal_id, dia_semana, objetivo) values (42, 1, null, 10);
delete from reglas_sugerido where producto_id = 43 and sucursal_id = 1; -- RED VELVET (6)
insert into reglas_sugerido (producto_id, sucursal_id, dia_semana, objetivo) values (43, 1, null, 12);
delete from reglas_sugerido where producto_id = 44 and sucursal_id = 1; -- QUEQUITOS QUESADILLA
insert into reglas_sugerido (producto_id, sucursal_id, dia_semana, objetivo) values (44, 1, null, 28);
delete from reglas_sugerido where producto_id = 45 and sucursal_id = 2; -- MANZANA
delete from reglas_sugerido where producto_id = 45 and sucursal_id = 3; -- MANZANA
delete from reglas_sugerido where producto_id = 45 and sucursal_id = 4; -- MANZANA
delete from reglas_sugerido where producto_id = 45 and sucursal_id = 1; -- MANZANA
insert into reglas_sugerido (producto_id, sucursal_id, dia_semana, objetivo) values (45, 1, null, 2);
delete from reglas_sugerido where producto_id = 47 and sucursal_id = 1; -- GLASEADO NUEZ DE VAINILLA 8
insert into reglas_sugerido (producto_id, sucursal_id, dia_semana, objetivo) values (47, 1, null, 8);
delete from reglas_sugerido where producto_id = 50 and sucursal_id = 2; -- TORTA PC
insert into reglas_sugerido (producto_id, sucursal_id, dia_semana, objetivo) values (50, 2, null, 1);
delete from reglas_sugerido where producto_id = 50 and sucursal_id = 5; -- TORTA PC
insert into reglas_sugerido (producto_id, sucursal_id, dia_semana, objetivo) values (50, 5, null, 1);
delete from reglas_sugerido where producto_id = 50 and sucursal_id = 6; -- TORTA PC
insert into reglas_sugerido (producto_id, sucursal_id, dia_semana, objetivo) values (50, 6, null, 1);
delete from reglas_sugerido where producto_id = 51 and sucursal_id = 5; -- Porciones TORTA PC
insert into reglas_sugerido (producto_id, sucursal_id, dia_semana, objetivo) values (51, 5, null, 5);
delete from reglas_sugerido where producto_id = 52 and sucursal_id = 1; -- TORTA MARGARINA
insert into reglas_sugerido (producto_id, sucursal_id, dia_semana, objetivo) values (52, 1, null, 12);
delete from reglas_sugerido where producto_id = 54 and sucursal_id = 1; -- MINI TORTAS MARGARINA
insert into reglas_sugerido (producto_id, sucursal_id, dia_semana, objetivo) values (54, 1, null, 36);
delete from reglas_sugerido where producto_id = 55 and sucursal_id = 3; -- ELOTE
insert into reglas_sugerido (producto_id, sucursal_id, dia_semana, objetivo) values (55, 3, null, 2);
delete from reglas_sugerido where producto_id = 55 and sucursal_id = 1; -- ELOTE
insert into reglas_sugerido (producto_id, sucursal_id, dia_semana, objetivo) values (55, 1, null, 12);
delete from reglas_sugerido where producto_id = 57 and sucursal_id = 1; -- DULCE LECHE CHOCOLATE 8
insert into reglas_sugerido (producto_id, sucursal_id, dia_semana, objetivo) values (57, 1, null, 6);
delete from reglas_sugerido where producto_id = 145 and sucursal_id = 1; -- GLASEADOS DE COCO MINICAKE
insert into reglas_sugerido (producto_id, sucursal_id, dia_semana, objetivo) values (145, 1, null, 28);
delete from reglas_sugerido where producto_id = 60 and sucursal_id = 2; -- MINI BRAZO GITANO
insert into reglas_sugerido (producto_id, sucursal_id, dia_semana, objetivo) values (60, 2, null, 4);
delete from reglas_sugerido where producto_id = 60 and sucursal_id = 3; -- MINI BRAZO GITANO
insert into reglas_sugerido (producto_id, sucursal_id, dia_semana, objetivo) values (60, 3, null, 4);
delete from reglas_sugerido where producto_id = 60 and sucursal_id = 4; -- MINI BRAZO GITANO
insert into reglas_sugerido (producto_id, sucursal_id, dia_semana, objetivo) values (60, 4, null, 4);
delete from reglas_sugerido where producto_id = 60 and sucursal_id = 1; -- MINI BRAZO GITANO
insert into reglas_sugerido (producto_id, sucursal_id, dia_semana, objetivo) values (60, 1, null, 24);
delete from reglas_sugerido where producto_id = 60 and sucursal_id = 6; -- MINI BRAZO GITANO
insert into reglas_sugerido (producto_id, sucursal_id, dia_semana, objetivo) values (60, 6, null, 4);
delete from reglas_sugerido where producto_id = 62 and sucursal_id = 1; -- DANESAS (6)
insert into reglas_sugerido (producto_id, sucursal_id, dia_semana, objetivo) values (62, 1, null, 120);
delete from reglas_sugerido where producto_id = 65 and sucursal_id = 5; -- ALBOROTOS
insert into reglas_sugerido (producto_id, sucursal_id, dia_semana, objetivo) values (65, 5, null, 6);
delete from reglas_sugerido where producto_id = 65 and sucursal_id = 1; -- ALBOROTOS
insert into reglas_sugerido (producto_id, sucursal_id, dia_semana, objetivo) values (65, 1, null, 45);
delete from reglas_sugerido where producto_id = 66 and sucursal_id = 1; -- TWINKIE
insert into reglas_sugerido (producto_id, sucursal_id, dia_semana, objetivo) values (66, 1, null, 12);
delete from reglas_sugerido where producto_id = 67 and sucursal_id = 2; -- MINI ALMENDRA
insert into reglas_sugerido (producto_id, sucursal_id, dia_semana, objetivo) values (67, 2, null, 2);
delete from reglas_sugerido where producto_id = 67 and sucursal_id = 5; -- MINI ALMENDRA
insert into reglas_sugerido (producto_id, sucursal_id, dia_semana, objetivo) values (67, 5, null, 2);
delete from reglas_sugerido where producto_id = 67 and sucursal_id = 3; -- MINI ALMENDRA
insert into reglas_sugerido (producto_id, sucursal_id, dia_semana, objetivo) values (67, 3, null, 2);
delete from reglas_sugerido where producto_id = 67 and sucursal_id = 4; -- MINI ALMENDRA
insert into reglas_sugerido (producto_id, sucursal_id, dia_semana, objetivo) values (67, 4, null, 2);
delete from reglas_sugerido where producto_id = 67 and sucursal_id = 1; -- MINI ALMENDRA
insert into reglas_sugerido (producto_id, sucursal_id, dia_semana, objetivo) values (67, 1, null, 8);
delete from reglas_sugerido where producto_id = 67 and sucursal_id = 6; -- MINI ALMENDRA
insert into reglas_sugerido (producto_id, sucursal_id, dia_semana, objetivo) values (67, 6, null, 2);
delete from reglas_sugerido where producto_id = 160 and sucursal_id = 2; -- MINI PASA
insert into reglas_sugerido (producto_id, sucursal_id, dia_semana, objetivo) values (160, 2, null, 2);
delete from reglas_sugerido where producto_id = 160 and sucursal_id = 5; -- MINI PASA
insert into reglas_sugerido (producto_id, sucursal_id, dia_semana, objetivo) values (160, 5, null, 2);
delete from reglas_sugerido where producto_id = 160 and sucursal_id = 3; -- MINI PASA
insert into reglas_sugerido (producto_id, sucursal_id, dia_semana, objetivo) values (160, 3, null, 2);
delete from reglas_sugerido where producto_id = 160 and sucursal_id = 4; -- MINI PASA
insert into reglas_sugerido (producto_id, sucursal_id, dia_semana, objetivo) values (160, 4, null, 2);
delete from reglas_sugerido where producto_id = 160 and sucursal_id = 1; -- MINI PASA
insert into reglas_sugerido (producto_id, sucursal_id, dia_semana, objetivo) values (160, 1, null, 8);
delete from reglas_sugerido where producto_id = 160 and sucursal_id = 6; -- MINI PASA
insert into reglas_sugerido (producto_id, sucursal_id, dia_semana, objetivo) values (160, 6, null, 2);
delete from reglas_sugerido where producto_id = 68 and sucursal_id = 2; -- MANZANA DIETA
delete from reglas_sugerido where producto_id = 68 and sucursal_id = 5; -- MANZANA DIETA
delete from reglas_sugerido where producto_id = 68 and sucursal_id = 3; -- MANZANA DIETA
delete from reglas_sugerido where producto_id = 68 and sucursal_id = 4; -- MANZANA DIETA
delete from reglas_sugerido where producto_id = 68 and sucursal_id = 6; -- MANZANA DIETA
delete from reglas_sugerido where producto_id = 68 and sucursal_id = 1; -- MANZANA DIETA
insert into reglas_sugerido (producto_id, sucursal_id, dia_semana, objetivo) values (68, 1, null, 2);
delete from reglas_sugerido where producto_id = 69 and sucursal_id = 5; -- ESPUMILLAS
insert into reglas_sugerido (producto_id, sucursal_id, dia_semana, objetivo) values (69, 5, null, 20);
delete from reglas_sugerido where producto_id = 69 and sucursal_id = 1; -- ESPUMILLAS
insert into reglas_sugerido (producto_id, sucursal_id, dia_semana, objetivo) values (69, 1, null, 40);
delete from reglas_sugerido where producto_id = 70 and sucursal_id = 2; -- TRENZAS
insert into reglas_sugerido (producto_id, sucursal_id, dia_semana, objetivo) values (70, 2, null, 6);
delete from reglas_sugerido where producto_id = 70 and sucursal_id = 3; -- TRENZAS
insert into reglas_sugerido (producto_id, sucursal_id, dia_semana, objetivo) values (70, 3, null, 6);
delete from reglas_sugerido where producto_id = 70 and sucursal_id = 1; -- TRENZAS
insert into reglas_sugerido (producto_id, sucursal_id, dia_semana, objetivo) values (70, 1, null, 21);
delete from reglas_sugerido where producto_id = 70 and sucursal_id = 6; -- TRENZAS
insert into reglas_sugerido (producto_id, sucursal_id, dia_semana, objetivo) values (70, 6, null, 6);
delete from reglas_sugerido where producto_id = 72 and sucursal_id = 1; -- ENCANELADOS
insert into reglas_sugerido (producto_id, sucursal_id, dia_semana, objetivo) values (72, 1, null, 30);
delete from reglas_sugerido where producto_id = 73 and sucursal_id = 3; -- QUESADILLA DE ARROZ
insert into reglas_sugerido (producto_id, sucursal_id, dia_semana, objetivo) values (73, 3, null, 6);
delete from reglas_sugerido where producto_id = 73 and sucursal_id = 4; -- QUESADILLA DE ARROZ
insert into reglas_sugerido (producto_id, sucursal_id, dia_semana, objetivo) values (73, 4, null, 6);
delete from reglas_sugerido where producto_id = 73 and sucursal_id = 1; -- QUESADILLA DE ARROZ
insert into reglas_sugerido (producto_id, sucursal_id, dia_semana, objetivo) values (73, 1, null, 12);
delete from reglas_sugerido where producto_id = 73 and sucursal_id = 6; -- QUESADILLA DE ARROZ
insert into reglas_sugerido (producto_id, sucursal_id, dia_semana, objetivo) values (73, 6, null, 6);
delete from reglas_sugerido where producto_id = 95 and sucursal_id = 6; -- CROISSANT
delete from reglas_sugerido where producto_id = 100 and sucursal_id = 1; -- MIGA/CHOCO
insert into reglas_sugerido (producto_id, sucursal_id, dia_semana, objetivo) values (100, 1, null, 120);
delete from reglas_sugerido where producto_id = 101 and sucursal_id = 1; -- DECORADAS
insert into reglas_sugerido (producto_id, sucursal_id, dia_semana, objetivo) values (101, 1, null, 24);
delete from reglas_sugerido where producto_id = 102 and sucursal_id = 1; -- PASTELITOS PIÑA
insert into reglas_sugerido (producto_id, sucursal_id, dia_semana, objetivo) values (102, 1, null, 24);
delete from reglas_sugerido where producto_id = 106 and sucursal_id = 1; -- CROISSANDWICH
insert into reglas_sugerido (producto_id, sucursal_id, dia_semana, objetivo) values (106, 1, null, 24);
delete from reglas_sugerido where producto_id = 111 and sucursal_id = 1; -- 3 LECHES GRANDE
insert into reglas_sugerido (producto_id, sucursal_id, dia_semana, objetivo) values (111, 1, null, 4);
delete from reglas_sugerido where producto_id = 132 and sucursal_id = 3; -- FLAN DE VAINILLA
insert into reglas_sugerido (producto_id, sucursal_id, dia_semana, objetivo) values (132, 3, null, 1);
delete from reglas_sugerido where producto_id = 132 and sucursal_id = 1; -- FLAN DE VAINILLA
insert into reglas_sugerido (producto_id, sucursal_id, dia_semana, objetivo) values (132, 1, null, 4);
delete from reglas_sugerido where producto_id = 133 and sucursal_id = 1; -- FLAN VAINILLA COPA
insert into reglas_sugerido (producto_id, sucursal_id, dia_semana, objetivo) values (133, 1, null, 10);
delete from reglas_sugerido where producto_id = 134 and sucursal_id = 3; -- FLAN COCO
insert into reglas_sugerido (producto_id, sucursal_id, dia_semana, objetivo) values (134, 3, null, 1);
delete from reglas_sugerido where producto_id = 134 and sucursal_id = 1; -- FLAN COCO
insert into reglas_sugerido (producto_id, sucursal_id, dia_semana, objetivo) values (134, 1, null, 4);
delete from reglas_sugerido where producto_id = 135 and sucursal_id = 1; -- FLAN COCO COPA
insert into reglas_sugerido (producto_id, sucursal_id, dia_semana, objetivo) values (135, 1, null, 10);
delete from reglas_sugerido where producto_id = 136 and sucursal_id = 1; -- COPENHAGUE GRANDE
insert into reglas_sugerido (producto_id, sucursal_id, dia_semana, objetivo) values (136, 1, null, 8);
delete from reglas_sugerido where producto_id = 137 and sucursal_id = 1; -- COPENHAGUE PEQUEÑO
insert into reglas_sugerido (producto_id, sucursal_id, dia_semana, objetivo) values (137, 1, null, 8);
commit;

-- Confirmado por el usuario (10 dic): CHEESECAKE PEQ F-O-MAR «1 CADA UNO» = OREO, FRESA y MARACUYA
-- 1 por tienda y 8 en Principal cada uno (CHEESECAKE PEQUEÑO no cambia). Altara «1V/2S» = viernes / sábado (como está).
begin;
delete from reglas_sugerido where producto_id in (166, 167, 168);
insert into reglas_sugerido (producto_id, sucursal_id, dia_semana, objetivo)
select p, s, null, case when s = 1 then 8 else 1 end
from unnest(array[166, 167, 168]) p cross join unnest(array[1, 2, 3, 4, 5, 6]) s;
commit;
