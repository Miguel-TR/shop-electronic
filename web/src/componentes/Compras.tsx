import { useEffect, useState } from 'react';
import { cargarCompras } from '../administracion';
import { useDespacho, useSelectorTienda } from '../estado';
import { ESTADOS_PEDIDO, formatear, formatearFecha, NOMBRES_ESTADO } from '../formato';
import type { EstadoPedido } from '../tipos';
import { EstadoCarga } from './EstadoCarga';
import estilos from './Listado.module.css';

export function Compras() {
    const despachar = useDespacho();
    const [filtro, setFiltro] = useState<EstadoPedido | ''>('');
    const { datos, estado, error } = useSelectorTienda((tienda) => tienda.compras);
    const esAdmin = useSelectorTienda((tienda) => tienda.sesion.usuario?.esAdmin ?? false);
    const titulo = esAdmin ? 'Pedidos' : 'Mis compras';

    useEffect(() => {
        document.title = `${titulo} | BikeJuy`;
    }, [titulo]);

    useEffect(() => {
        const pedido = despachar(cargarCompras(filtro));
        return () => pedido.abort();
    }, [despachar, filtro]);

    return (
        <main className={estilos.pagina}>
            <div className={estilos.cabecera}>
                <h1>{titulo}</h1>
                <select aria-label="Filtrar por estado" value={filtro} onChange={(evento) => setFiltro(evento.target.value as EstadoPedido | '')}>
                    <option value="">Todos los estados</option>
                    {ESTADOS_PEDIDO.map((valor) => <option key={valor} value={valor}>{NOMBRES_ESTADO[valor]}</option>)}
                </select>
            </div>
            <EstadoCarga estado={estado} error={error} alReintentar={() => despachar(cargarCompras(filtro))} />
            {estado === 'listo' && datos?.compras.length === 0 && <p className={estilos.aviso}>No hay compras para mostrar.</p>}
            {estado === 'listo' && datos && (
                <ul>
                    {datos.compras.map(({ id, fecha, total, cantidad, cliente, estado: actual }) => (
                        <li key={id} className={estilos.fila}>
                            <div>
                                <h2><a href={`/catalogo/compras/${id}`}>Compra #{id}</a></h2>
                                <small>{formatearFecha(fecha)} · {cantidad} {cantidad === 1 ? 'unidad' : 'unidades'}{cliente && ` · ${cliente.nombre}`}</small>
                            </div>
                            <span className={estilos.etiqueta} data-estado={actual}>{NOMBRES_ESTADO[actual]}</span>
                            <strong>{formatear(total)}</strong>
                        </li>
                    ))}
                </ul>
            )}
        </main>
    );
}
