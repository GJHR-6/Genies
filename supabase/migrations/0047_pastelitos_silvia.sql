-- 16 dic 2026 (dueña): PASTELITOS CARNE y POLLO los hace solo Silvia
-- (Producción 5B, área 8), abajo de MICKEYS. El área compartida
-- «Producción 4B / 5B» queda sin productos (su hoja ya no sale).
update productos set area_id = 8, orden = 1202 where id = 103;
update productos set area_id = 8, orden = 1204 where id = 104;
