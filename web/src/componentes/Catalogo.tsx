import { useEffect } from 'react';
import { cargarCatalogo, filtrosCambiados, useDespacho, useSelectorTienda } from '../estado';
import { escribirParametros, leerParametros, tituloCatalogo } from '../filtros';
import type { Filtros as ValoresFiltros } from '../tipos';
import { AvisoCarrito } from './AvisoCarrito';
import estilos from './Catalogo.module.css';
import { Filtros } from './Filtros';
import { TarjetaProducto } from './TarjetaProducto';

const ORDENES = [
    { valor: 'destacado', texto: 'Destacado' },
    { valor: 'precio-asc', texto: 'Menor precio' },
    { valor: 'precio-desc', texto: 'Mayor precio' },
    { valor: 'nombre', texto: 'Nombre' }
];

export function Catalogo() {
    const despachar = useDespacho();
    const { filtros, productos, marcas, estado, error } = useSelectorTienda((tienda) => tienda.catalogo);
    const esAdmin = useSelectorTienda((tienda) => tienda.sesion.usuario?.esAdmin ?? false);
    const titulo = tituloCatalogo(filtros);
    const esPortada = escribirParametros(filtros) === '';

    useEffect(() => {
        const pedido = despachar(cargarCatalogo(filtros));
        return () => pedido.abort();
    }, [despachar, filtros]);

    useEffect(() => {
        const alNavegar = () => despachar(filtrosCambiados(leerParametros(window.location.search)));
        window.addEventListener('popstate', alNavegar);
        return () => window.removeEventListener('popstate', alNavegar);
    }, [despachar]);

    const cambiarFiltros = (cambios: Partial<ValoresFiltros>) => {
        const nuevos = { ...filtros, ...cambios };
        window.history.pushState(null, '', `${window.location.pathname}${escribirParametros(nuevos)}`);
        despachar(filtrosCambiados(nuevos));
    };

    return (
        <main className={estilos.catalogo}>
            {esPortada && (
                <div className={estilos.portada}>
                    <img src="/img/bike-portada.jpg" alt="Ciclista subiendo una ladera de piedras en bicicleta de montaña" />
                    <div>
                        <h2>Pedaleá <span>más lejos</span></h2>
                        <p>Equipamiento para la ciudad, la ruta y la montaña.</p>
                    </div>
                </div>
            )}
            <nav className={estilos.migas} aria-label="Migas de pan">
                <a href="/catalogo/">Inicio</a> . <span aria-current="page">{titulo}</span>
            </nav>
            <div className={estilos.cabecera}>
                <h1>{titulo}</h1>
                <select aria-label="Ordenar por" value={filtros.orden} onChange={(evento) => cambiarFiltros({ orden: evento.target.value })}>
                    {ORDENES.map(({ valor, texto }) => <option key={valor} value={valor}>{texto}</option>)}
                </select>
            </div>
            <div className={estilos.cuerpo}>
                <Filtros filtros={filtros} marcas={marcas} alCambiar={cambiarFiltros} />
                <section aria-label="Productos" aria-busy={estado === 'cargando'}>
                    {estado === 'cargando' && <p role="status" className={estilos.aviso}>Cargando productos…</p>}
                    {estado === 'error' && (
                        <div role="alert" className={estilos.aviso}>
                            <p>{error}</p>
                            <button type="button" onClick={() => despachar(cargarCatalogo(filtros))}>Reintentar</button>
                        </div>
                    )}
                    {estado === 'listo' && productos.length === 0 && <p role="status" className={estilos.aviso}>No encontramos productos.</p>}
                    {estado === 'listo' && (
                        <div className={estilos.grilla}>
                            {productos.map((producto) => <TarjetaProducto key={producto.id} producto={producto} puedeComprar={!esAdmin} />)}
                        </div>
                    )}
                </section>
            </div>
            <AvisoCarrito />
        </main>
    );
}
