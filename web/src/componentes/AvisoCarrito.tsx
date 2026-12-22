import { useSelectorTienda } from '../estado';
import estilos from './AvisoCarrito.module.css';

export function AvisoCarrito() {
    const { agregado, errorAccion } = useSelectorTienda((tienda) => tienda.carrito);

    if (errorAccion) {
        return <p role="alert" className={estilos.aviso}>{errorAccion}</p>;
    }
    return agregado && (
        <p role="status" className={estilos.aviso}>Agregaste {agregado}. <a href="/catalogo/carrito">Ver carrito</a></p>
    );
}
