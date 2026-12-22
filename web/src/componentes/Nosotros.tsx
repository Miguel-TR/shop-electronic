import { useEffect } from 'react';
import estilos from './Pagina.module.css';

const VALORES = [
    { titulo: 'Compromiso con la calidad', texto: 'Elegimos cada producto pensando en que sea seguro, cómodo y duradero.' },
    { titulo: 'Variedad y selección', texto: 'Cascos, indumentaria, luces y bolsos para la ciudad, la ruta y la montaña.' },
    { titulo: 'Asesoramiento técnico', texto: 'Si dudás con el talle o con qué te conviene, escribinos y te ayudamos a elegir.' },
    { titulo: 'Compromiso con vos', texto: 'Queremos que salgas a pedalear conforme con tu compra. Si algo no va bien, contanos.' }
];

const MIEMBROS = [
    {
        nombre: 'Churquina, Javier Pablo', github: 'javis14',
        texto: 'Soy de Jujuy, Argentina. Estudiante de la carrera Ingeniería Informática en la Facultad de Ingeniería de la Universidad Nacional de Jujuy. En mis ratos libres me gusta ver videos de ciencia, animales, el cosmos, y también ver películas.'
    },
    {
        nombre: 'Ordo-ez, Leonel Omar', github: 'leo2296',
        texto: 'Soy estudiante de Ing. Informática en la UNJu, vivo en Palpalá, me gusta pasar tiempo frente a la computadora y salir con amigos. "No importa lo lento que vayas, siempre y cuando no te detengas." - Confucio.'
    },
    {
        nombre: 'Alvarado, Carlos Luis', github: 'carlos-luis-alvarado',
        texto: 'Soy jujeño, vivo en la localidad de Los Alisos, estoy estudiando la carrera de Ingeniería Informática en la UNJU-FI, fanático de River y en mis tiempos libres juego al fútbol o al Counter. "Si tienes miedo de fallar, probablemente falles" - Kobe Bryant.'
    },
    {
        nombre: 'Tito Rodriguez, Miguel Angel', github: 'Miguel-TR',
        texto: 'Estudiante avanzado de Ing. Informática y jujeño, me gusta salir a andar en bicicleta y mirar series en mis tiempos libres. "La inspiración existe, pero tiene que encontrarte trabajando." - Pablo Picasso.'
    },
    { nombre: 'Gutierrez, Ignacio', github: 'IgnacioG04', texto: 'Estudiante de Ingeniería Informática.' }
];

export function Nosotros() {
    useEffect(() => {
        document.title = 'Sobre nosotros | BikeJuy';
    }, []);

    return (
        <main className={estilos.pagina}>
            <h1>Sobre nosotros</h1>
            <p>En BikeJuy nos mueve la bicicleta. Reunimos equipamiento para quienes pedalean todos los días, salen a la ruta el fin de semana o buscan la montaña.</p>
            <ul className={estilos.grilla}>
                {VALORES.map(({ titulo, texto }) => <li key={titulo}><h2>{titulo}</h2><p>{texto}</p></li>)}
            </ul>
            <h2>Quiénes somos</h2>
            <ul className={estilos.grilla}>
                {MIEMBROS.map(({ nombre, github, texto }) => (
                    <li key={github}><h3>{nombre}</h3><p>{texto}</p><a href={`https://github.com/${github}`}>GitHub de {nombre}</a></li>
                ))}
            </ul>
        </main>
    );
}
