import { useEffect, type FormEvent } from 'react';
import { cambiarCantidad, cargarCarrito, comprar, quitarDelCarrito, useDespacho, useSelectorTienda, vaciarCarrito } from '../estado';
import { CANTIDAD_MAXIMA, formatear } from '../formato';
import type { ItemCarrito } from '../tipos';
import estilos from './Carrito.module.css';

export function Carrito() {
    const despachar = useDespacho();
    const { productos, total, estado, error, procesando, errorAccion, compra } = useSelectorTienda((tienda) => tienda.carrito);

    useEffect(() => {
        document.title = 'Carrito | BikeJuy';
        const pedido = despachar(cargarCarrito());
        return () => pedido.abort();
    }, [despachar]);

    // si el servidor rechaza el cambio, el stock o los precios que se ven quedaron viejos
    const alRechazar = () => despachar(cargarCarrito());
    const actualizar = (evento: FormEvent<HTMLFormElement>, { id }: ItemCarrito) => {
        evento.preventDefault();
        const cantidad = Number(new FormData(evento.currentTarget).get('cantidad'));
        despachar(cambiarCantidad({ id, cantidad })).unwrap().catch(alRechazar);
    };
    const vaciar = () => {
        if (window.confirm('¿Vaciar el carrito?')) {
            despachar(vaciarCarrito());
        }
    };

    return (
        <main className={estilos.carrito}>
            <div className={estilos.cabecera}>
                <h1>Carrito de compras</h1>
                {productos.length > 0 && <button type="button" className={estilos.enlace} disabled={procesando} onClick={vaciar}>Vaciar carrito</button>}
            </div>
            {compra && (
                <p role="status" className={estilos.gracias}>¡Gracias por tu compra! <a href={`/catalogo/compras/${compra.id}`}>Ver compra #{compra.id}</a></p>
            )}
            {errorAccion && <p role="alert" className={estilos.error}>{errorAccion}</p>}
            {estado === 'cargando' && productos.length === 0 && <p role="status" className={estilos.aviso}>Cargando carrito…</p>}
            {estado === 'error' && (
                <div role="alert" className={estilos.aviso}>
                    <p>{error}</p>
                    <button type="button" onClick={() => despachar(cargarCarrito())}>Reintentar</button>
                </div>
            )}
            {estado === 'listo' && productos.length === 0 && (
                <p className={estilos.aviso}>El carrito está vacío. <a href="/catalogo/">Ver productos</a></p>
            )}
            {productos.length > 0 && (
                <div className={estilos.cuerpo}>
                    <ul>
                        {productos.map((item) => (
                            <li key={item.id} className={estilos.item}>
                                <a className={estilos.foto} href={`/catalogo/producto/${item.id}`}><img src={item.imagen} alt={item.titulo} /></a>
                                <div>
                                    <h2>{item.titulo}</h2>
                                    <small>{formatear(item.precioFinal)} c/u</small>
                                    {item.cantidad > item.stock && <p className={estilos.falta}>Quedan {item.stock} unidades</p>}
                                    <form className={estilos.acciones} onSubmit={(evento) => actualizar(evento, item)}>
                                        <input
                                            key={item.cantidad} type="number" name="cantidad" defaultValue={item.cantidad} required
                                            min={1} max={Math.min(item.stock, CANTIDAD_MAXIMA)} aria-label={`Cantidad de ${item.titulo}`}
                                        />
                                        <button type="submit" disabled={procesando} aria-label={`Actualizar ${item.titulo}`}>Actualizar</button>
                                        <button
                                            type="button" className={estilos.enlace} disabled={procesando}
                                            aria-label={`Eliminar ${item.titulo}`} onClick={() => despachar(quitarDelCarrito(item.id))}
                                        >
                                            Eliminar
                                        </button>
                                    </form>
                                </div>
                                <strong>{formatear(item.subtotal)}</strong>
                            </li>
                        ))}
                    </ul>
                    <section className={estilos.resumen} aria-label="Resumen">
                        <dl>
                            <div><dt>Envío</dt><dd>A coordinar</dd></div>
                            <div className={estilos.total}><dt>Total</dt><dd>{formatear(total)}</dd></div>
                        </dl>
                        <button type="button" disabled={procesando} onClick={() => despachar(comprar(total)).unwrap().catch(alRechazar)}>
                            {procesando ? 'Procesando…' : 'Finalizar compra'}
                        </button>
                        <a href="/catalogo/">Seguir comprando</a>
                    </section>
                </div>
            )}
        </main>
    );
}
