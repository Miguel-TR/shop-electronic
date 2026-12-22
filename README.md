# BikeJuy
Tienda online de equipamiento para ciclistas: cascos, indumentaria, luces y bolsos. Empezó como Shop Electronic, un proyecto grupal de venta de componentes de PC.

[Wireframe](https://drive.google.com/file/d/1IxKOAWwu2gQaN6vxJJ9Wl99Ox5_z_tOe/view?usp=drive_link)

[Dashboard](https://github.com/Miguel-TR/AdminPanel)

## Autores
- [@Churquina, Javier Pablo](https://github.com/javis14) : Soy de Jujuy, Argentina. Estudiante de la carrera Ingeniería Informática en la Facultad de Ingeniería de la Universidad Nacional de Jujuy. En mis ratos libres me gusta ver videos de ciencia, animales, el cosmos, y tambien ver películas. Soy fan y jugador compulsivo ocasional de Dota-2.
- [@Ordo-ez, Leonel Omar](https://www.github.com/leo2296) : Soy estudiante de Ing. Informatica en la UNJu, vivo en Palpalá, me gusta pasar tiempo frente a la computadora y salir con amigos.
"No importa lo lento que vayas, siempre y cuando no te detengas." - Confucio 
- [@Alvarado, Carlos Luis](https://github.com/carlos-luis-alvarado) : Soy jujeño , vivo en la localidad de Los Alisos, estoy estudiando la carrera de Ingeniería Informática en la UNJU-FI, fanatico de River y en mis tiempos libres juego al fútbol o al Counter.
"Si tienes miedo de fallar, probablemente falles" - Kobe Bryant
- [@Tito Rodriguez, Miguel Angel](https://www.github.com/octokatherine) : Estudiante avanzado de Ing. Informatica y Jujeño, me gusta salir a andar en bicicleta y mirar series en mis tiempos libres.
"La inspiración existe, pero tiene que encontrarte trabajando." - Pablo Picasso"
- [@Gutierrez, Ignacio](https://www.github.com/octokatherine) : Estudiante de Ingenieria informatica. 

## Referencias  
Aqui dejamos de muestra estas referencia de paginas ya que nos permite ver como es la arquitectura de un e-commerce y sus respectivas dificultades que se irá resolviendo, tambien dejar en claro que las elegimos por su popularidad y buen manejo de datos que manejan a la hora de hacer una compra via web, tambien sus diseños, colores y tipografia.

 - [Compra Gamer](https://compragamer.com/)
 - [Espacio Electronica](https://www.espacioelectronica.com/)
 - [Start](https://www.start.com.ar/)
 - [Gezaket](https://www.gezatek.com.ar/)
 - [Venex](https://www.venex.com.ar/)
 - [Logg](https://www.logg.com.ar/)
 - [Full H4dr](https://www.fullh4rd.com.ar/)




## Desarrollo
1. Tener MySQL activo con la base `shop_electronic` y copiar `.env.example` como `.env`. Para una base nueva, importar `db/esquema.sql` y después `db/bikejuy.sql`. En una base anterior al 22/12/2026, ejecutar una vez `db/estados-pedido.sql`.
2. `npm install` y `npm run build`.
3. `npm run dev`: tienda en http://localhost:3030 y catálogo en React en http://localhost:3030/catalogo/.
4. `npm run dev:web` (con el paso 3 activo): catálogo con recarga automática en http://localhost:5174/catalogo/.

Antes de entregar: `npm run lint`, `npm test` y `npm run build`.
