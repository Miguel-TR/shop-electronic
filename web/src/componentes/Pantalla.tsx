import { Carrito } from './Carrito';
import { Catalogo } from './Catalogo';
import { DetalleProducto } from './DetalleProducto';

interface Props {
    ruta: string;
}

export function Pantalla({ ruta }: Props) {
    const id = /^\/catalogo\/producto\/([^/]+)\/?$/.exec(ruta)?.[1];
    if (id) {
        return <DetalleProducto id={id} />;
    }
    return /^\/catalogo\/carrito\/?$/.test(ruta) ? <Carrito /> : <Catalogo />;
}
