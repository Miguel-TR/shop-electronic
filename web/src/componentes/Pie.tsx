import { CATEGORIAS } from '../filtros';
import estilos from './Pie.module.css';

export function Pie() {
    return (
        <footer className={estilos.pie}>
            <nav aria-label="Pie de página">
                <ul>
                    {CATEGORIAS.map(({ id, nombre }) => <li key={id}><a href={`/catalogo/?categoria=${id}`}>{nombre}</a></li>)}
                    <li><a href="/catalogo/nosotros">Sobre nosotros</a></li>
                    <li><a href="/catalogo/contacto">Contacto</a></li>
                    <li><a href="/catalogo/creditos">Créditos de las fotos</a></li>
                </ul>
            </nav>
            <p>Copyright © {new Date().getFullYear()} BIKEJUY</p>
        </footer>
    );
}
