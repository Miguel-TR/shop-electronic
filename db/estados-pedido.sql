-- Agrega el estado de los pedidos a una base que ya existe. Se ejecuta una sola vez:
-- si la columna ya esta, avisa "Duplicate column name" y no cambia nada.
-- Las compras anteriores quedan como "pendiente".
ALTER TABLE `purchases`
  ADD COLUMN `estado` enum('pendiente','preparado','entregado','cancelado') NOT NULL DEFAULT 'pendiente' AFTER `total`;
