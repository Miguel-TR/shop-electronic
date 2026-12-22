import { useEffect } from 'react';
import { CREDITOS } from '../creditos';
import estilos from './Pagina.module.css';

export function Creditos() {
    useEffect(() => {
        document.title = 'Créditos de las fotos | BikeJuy';
    }, []);

    return (
        <main className={estilos.pagina}>
            <h1>Créditos de las fotos</h1>
            <p>Las fotos son ilustrativas y vienen de Wikimedia Commons. Se redujo su tamaño y la portada está recortada.</p>
            <ul className={estilos.lista}>
                {CREDITOS.map(({ foto, autor, licencia, licenciaUrl, url }) => (
                    <li key={url}><a href={url}>{foto}</a>, de {autor} (<a href={licenciaUrl}>{licencia}</a>)</li>
                ))}
            </ul>
        </main>
    );
}
