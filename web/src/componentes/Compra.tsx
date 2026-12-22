import { useEffect } from 'react';
import { cambiarEstado, cargarCompra } from '../administracion';
import { useDespacho, useSelectorTienda } from '../estado';
import { formatear, formatearFecha, NOMBRES_ESTADO } from '../formato';
import type { EstadoPedido } from '../tipos';
import { EstadoCarga } from './EstadoCarga';
import estilos from './Listado.module.css';

interface Props {
    id: string;
}

const ACCIONES: Record<EstadoPedido, string> = {
    pendiente: 'Marcar pendiente', preparado: 'Marcar preparado', entregado: 'Marcar entregado', cancelado: 'Cancelar pedido'
};

export function Compra({ id }: Props) {
    const despachar = useDespacho();
    const { datos, estado, error } = useSelectorTienda((tienda) => tienda.compra);
    const { enviando, rechazo } = useSelectorTienda((tienda) => tienda.tareas);

    useEffect(() => {
        document.title = `Compra #${id} | BikeJuy`;
        const pedido = despachar(cargarCompra(id));
        return () => pedido.abort();
    }, [despachar, id]);

    const cambiar = (compraId: number, nuevo: EstadoPedido) => {
        if (nuevo !== 'cancelado' || window.confirm('¿Cancelar el pedido? El stock vuelve a la tienda y no se puede deshacer.')) {
            // si otra persona ya lo cambio, se muestra el estado real
            despachar(cambiarEstado({ id: compraId, estado: nuevo })).unwrap().catch(() => despachar(cargarCompra(id)));
        }
    };

    return (
        <main className={estilos.pagina}>
            <p><a className={estilos.volver} href="/catalogo/compras">Volver a las compras</a></p>
            {!datos && <EstadoCarga estado={estado} error={error} alReintentar={() => despachar(cargarCompra(id))} />}
            {rechazo && <p role="alert" className={estilos.rechazo}>{rechazo.mensaje}</p>}
            {datos && (
                <>
                    <div className={estilos.cabecera}>
                        <h1>Compra #{datos.id}</h1>
                        <span className={estilos.etiqueta} data-estado={datos.estado}>{NOMBRES_ESTADO[datos.estado]}</span>
                    </div>
                    <p>{formatearFecha(datos.fecha)}</p>
                    {datos.cliente && (
                        <p>{datos.cliente.nombre} · <a href={`mailto:${datos.cliente.email}`}>{datos.cliente.email}</a>{datos.cliente.telefono && ` · ${datos.cliente.telefono}`}</p>
                    )}
                    <ul>
                        {datos.productos.map((producto) => (
                            <li key={producto.id} className={estilos.fila}>
                                <div className={estilos.producto}>
                                    <img src={producto.imagen} alt="" />
                                    <div>
                                        <h2><a href={`/catalogo/producto/${producto.id}`}>{producto.titulo}</a></h2>
                                        <small>{producto.cantidad} {producto.cantidad === 1 ? 'unidad' : 'unidades'}</small>
                                    </div>
                                </div>
                                <strong>{formatear(producto.subtotal)}</strong>
                            </li>
                        ))}
                    </ul>
                    <p className={estilos.total}><span>Total</span> <strong>{formatear(datos.total)}</strong></p>
                    {datos.siguientes.length > 0 && (
                        <div className={estilos.acciones}>
                            {datos.siguientes.map((nuevo) => (
                                <button key={nuevo} type="button" disabled={enviando} className={nuevo === 'cancelado' ? estilos.claro : undefined} onClick={() => cambiar(datos.id, nuevo)}>
                                    {ACCIONES[nuevo]}
                                </button>
                            ))}
                        </div>
                    )}
                </>
            )}
        </main>
    );
}
