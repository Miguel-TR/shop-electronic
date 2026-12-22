import type { Producto } from '../tipos';
import estilos from './TarjetaProducto.module.css';

interface Props {
    producto: Producto;
    puedeComprar: boolean;
}

const formatear = (precio: number) => `$${precio.toLocaleString('es-AR')}`;

export function TarjetaProducto({ producto, puedeComprar }: Props) {
    const { id, titulo, imagen, precio, precioFinal, descuento, disponible } = producto;
    const detalle = `/products/detail/${id}`;

    return (
        <article className={estilos.tarjeta}>
            <a className={estilos.foto} href={detalle}>
                <img src={imagen} alt={titulo} loading="lazy" />
                {descuento > 0 && <span className={estilos.etiqueta}>{descuento}% off</span>}
            </a>
            <div className={estilos.info}>
                <h2><a href={detalle}>{titulo}</a></h2>
                <p>
                    {descuento > 0 && <s>{formatear(precio)}</s>}
                    <strong className={descuento > 0 ? estilos.oferta : undefined}>{formatear(precioFinal)}</strong>
                </p>
                {!disponible && <span className={estilos.agotado}>Sin stock</span>}
                {disponible && puedeComprar && (
                    <form action={`/carrito/${id}`} method="post">
                        <input type="hidden" name="quantity" value="1" />
                        <button type="submit" aria-label={`Comprar ${titulo}`}>Comprar</button>
                    </form>
                )}
            </div>
        </article>
    );
}
