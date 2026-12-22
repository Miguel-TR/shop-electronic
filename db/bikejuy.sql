-- Reemplaza el catalogo de electronica por el de ciclismo.
-- No toca usuarios ni compras: si algun producto ya fue vendido, la clave
-- foranea de product_purchase frena el script y no se aplica ningun cambio.
-- Productos, marcas, precios y stock son datos de ejemplo.
SET NAMES utf8mb4;
START TRANSACTION;

DELETE FROM products;
DELETE FROM brands;
DELETE FROM categories;

INSERT INTO categories (id, name) VALUES
(1, 'Cascos'),
(2, 'Indumentaria'),
(3, 'Luces'),
(4, 'Bolsos');

INSERT INTO brands (id, name) VALUES
(1, 'Puna'),
(2, 'Quebrada'),
(3, 'Yala');

INSERT INTO products (title, image, description, price, discount, warranty, stock, specifications, id_brand, id_category) VALUES
('Casco urbano con visera', 'bike-casco-urbano.png', 'Casco liviano y ventilado para moverte por la ciudad todos los días.', 68000, 10, 6, 14, 'Visera desmontable\nAjuste trasero regulable\nTalle M (55 a 59 cm)', 2, 1),
('Casco de ruta aerodinámico', 'bike-casco-ruta.jpg', 'Perfil aerodinámico con canales de ventilación para salidas largas en ruta.', 185000, 15, 12, 6, 'Canales de ventilación internos\nAjuste micrométrico\nTalle M (56 a 58 cm)', 1, 1),
('Jersey manga larga', 'bike-jersey.jpg', 'Jersey de manga larga para las mañanas frías, con cierre completo.', 74000, 0, 3, 20, 'Tela respirable\nCierre completo\nTres bolsillos traseros', 2, 2),
('Guantes largos', 'bike-guantes.jpg', 'Guantes de dedo largo con buen agarre para montaña y ciudad.', 26000, 20, 3, 25, 'Dedo largo\nPalma reforzada\nTela elástica', 3, 2),
('Luz delantera USB', 'bike-luz-delantera.jpg', 'Luz blanca recargable para ver y ser visto de noche.', 38000, 0, 6, 18, 'Recarga por USB\nVarios modos de luz\nSoporte para manubrio', 3, 3),
('Luz trasera roja', 'bike-luz-trasera.jpg', 'Luz roja de alta visibilidad que se fija al caño del asiento.', 21000, 10, 6, 30, 'Luz roja\nFijación al caño del asiento\nResistente a salpicaduras', 3, 3),
('Bolso de asiento', 'bike-bolso-asiento.jpg', 'Bolso compacto para llevar cámara, desmontadores y herramientas.', 29000, 0, 6, 16, 'Fijación con correa\nSe monta bajo el asiento\nTamaño compacto', 1, 4),
('Alforja trasera enrollable', 'bike-alforja.jpg', 'Alforja con cierre enrollable para viajes y para ir al trabajo.', 98000, 5, 12, 8, 'Cierre enrollable\nSe monta en portaequipaje\nBolsillo frontal', 1, 4);

COMMIT;
