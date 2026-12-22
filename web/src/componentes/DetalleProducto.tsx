import { useEffect, type FormEvent } from 'react';
import { eliminarProducto } from '../administracion';
import { agregarAlCarrito, cargarDetalle, useDespacho, useSelectorTienda } from '../estado';
import { CANTIDAD_MAXIMA, formatear } from '../formato';
import { irA } from '../navegacion';
import { AvisoCarrito } from './AvisoCarrito';
import estilos from './DetalleProducto.module.css';

interface Props {
    id: string;
}

export function DetalleProducto({ id }: Props) {
    const despachar = useDespacho();
    const { producto, estado, error } = useSelectorTienda((tienda) => tienda.detalle);
    const { enviando, completada, rechazo } = useSelectorTienda((tienda) => tienda.tareas);
    const procesando = useSelectorTienda((tienda) => tienda.carrito.procesando);
    const esAdmin = useSelectorTienda((tienda) => tienda.sesion.usuario?.esAdmin ?? false);

    useEffect(() => {
        const pedido = despachar(cargarDetalle(id));
        return () => pedido.abort();
    }, [despachar, id]);

    useEffect(() => {
        if (producto) {
            document.title = `${producto.titulo} | BikeJuy`;
        }
    }, [producto]);

    useEffect(() => {
        if (completada === eliminarProducto.fulfilled.type) {
            irA('/catalogo/');
        }
    }, [completada]);

    if (estado === 'error') {
        return (
            <main className={estilos.detalle}>
                <div role="alert" className={estilos.aviso}>
                    <p>{error}</p>
                    <button type="button" onClick={() => despachar(cargarDetalle(id))}>Reintentar</button>
                    <a href="/catalogo/">Ver productos</a>
                </div>
            </main>
        );
    }
    if (!producto) {
        return <main className={estilos.detalle}><p role="status" className={estilos.aviso}>Cargando producto…</p></main>;
    }

    const { titulo, imagen, precio, precioFinal, descuento, descripcion, especificaciones, garantia, stock, marca, categoria } = producto;
    const agregar = (evento: FormEvent<HTMLFormElement>) => {
        evento.preventDefault();
        const cantidad = Number(new FormData(evento.currentTarget).get('cantidad'));
        despachar(agregarAlCarrito({ productoId: producto.id, cantidad }));
    };

    const eliminar = () => {
        if (window.confirm(`¿Eliminar ${titulo}?`)) {
            despachar(eliminarProducto(producto.id));
        }
    };

    return (
        <main className={estilos.detalle}>
            <nav className={estilos.migas} aria-label="Migas de pan">
                <a href="/catalogo/">Inicio</a> . {categoria && <><a href={`/catalogo/?categoria=${categoria.id}`}>{categoria.nombre}</a> . </>}
                <span aria-current="page">{titulo}</span>
            </nav>
            <div className={estilos.cuerpo}>
                <div className={estilos.foto}><img src={imagen} alt={titulo} /></div>
                <div className={estilos.info}>
                    <h1>{titulo}</h1>
                    <p className={estilos.precio}>
                        {descuento > 0 && <s>{formatear(precio)}</s>}
                        <strong className={descuento > 0 ? estilos.oferta : undefined}>{formatear(precioFinal)}</strong>
                        {descuento > 0 && <small>{descuento}% off</small>}
                    </p>
                    <p>{descripcion}</p>
                    <ul className={estilos.datos}>
                        {marca && <li>Marca: {marca}</li>}
                        {garantia && <li>Garantía de {garantia} meses</li>}
                        <li>{stock > 0 ? `${stock} en stock` : 'Sin stock'}</li>
                    </ul>
                    {esAdmin && (
                        <div className={estilos.compra}>
                            <a className={estilos.editar} href={`/catalogo/producto/${producto.id}/editar`}>Editar</a>
                            <button type="button" disabled={enviando} onClick={eliminar}>Eliminar</button>
                        </div>
                    )}
                    {rechazo && <p role="alert" className={estilos.rechazo}>{rechazo.mensaje}</p>}
                    {!esAdmin && stock > 0 && (
                        <form className={estilos.compra} onSubmit={agregar}>
                            <input type="number" name="cantidad" defaultValue={1} min={1} max={Math.min(stock, CANTIDAD_MAXIMA)} required aria-label="Cantidad" />
                            <button type="submit" disabled={procesando}>Agregar al carrito</button>
                        </form>
                    )}
                    {especificaciones && (
                        <section>
                            <h2>Especificaciones</h2>
                            <p className={estilos.especificaciones}>{especificaciones}</p>
                        </section>
                    )}
                </div>
            </div>
            <AvisoCarrito />
        </main>
    );
}
