import { agregarAlCarrito, useDespacho, useSelectorTienda } from '../estado';
import { formatear } from '../formato';
import type { Producto } from '../tipos';
import estilos from './TarjetaProducto.module.css';

interface Props {
    producto: Producto;
    puedeComprar: boolean;
}

export function TarjetaProducto({ producto, puedeComprar }: Props) {
    const despachar = useDespacho();
    const procesando = useSelectorTienda((tienda) => tienda.carrito.procesando);
    const { id, titulo, imagen, precio, precioFinal, descuento, disponible } = producto;
    const detalle = `/catalogo/producto/${id}`;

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
                    <button
                        type="button" disabled={procesando} aria-label={`Comprar ${titulo}`}
                        onClick={() => despachar(agregarAlCarrito({ productoId: id, cantidad: 1 }))}
                    >
                        Comprar
                    </button>
                )}
            </div>
        </article>
    );
}
