-- 16 dic 2026 (dueña): secciones FRIO VAINILLA y FRIO CHOCOLATE, como la
-- sección CHOCOLATE (con su total de masa y libras por batida).
-- REPOSTERIA FRIA: terciopelo, chocoalmendra, eclipse y lo de Heidy.
update productos p set orden = v.o from (values
 (34,1310),(33,1320),(35,1330),
 (128,1340),(127,1350),(129,1360),
 (120,1370),(119,1380),(177,1390),
 (130,1400),(131,1410),(132,1420),(133,1425),(134,1430),(135,1435),(140,1440),(139,1450)) v(id,o) where p.id=v.id;
-- FRIO VAINILLA: 3 leches, cookies, durazno chantilly.
update productos p set orden = v.o, categoria = 'FRIO VAINILLA' from (values
 (111,1460),(175,1465),(112,1470),(116,1480),(115,1490),(178,1500),(150,1510)) v(id,o) where p.id=v.id;
-- FRIO CHOCOLATE: chocoalemán, chococrema, selva negra.
update productos p set orden = v.o, categoria = 'FRIO CHOCOLATE' from (values
 (114,1520),(113,1530),(176,1540),(122,1550),(121,1560),(123,1570),(125,1580),(124,1590),(126,1600)) v(id,o) where p.id=v.id;
