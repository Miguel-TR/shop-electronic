import { useEffect } from 'react';
import { cargarSesion, useDespacho, useSelectorTienda } from '../estado';
import { CATEGORIAS } from '../filtros';
import estilos from './Encabezado.module.css';

export function Encabezado() {
    const despachar = useDespacho();
    const { usuario, cantidadCarrito } = useSelectorTienda((estado) => estado.sesion);
    const { categoria, busqueda } = useSelectorTienda((estado) => estado.catalogo.filtros);

    useEffect(() => {
        const pedido = despachar(cargarSesion());
        return () => pedido.abort();
    }, [despachar]);

    const enlaces = [
        { href: '/catalogo/', texto: 'Inicio', actual: false },
        ...CATEGORIAS.map(({ id, nombre }) => ({ href: `/catalogo/?categoria=${id}`, texto: nombre, actual: id === categoria })),
        ...(usuario?.esAdmin
            ? [
                { href: '/catalogo/producto-nuevo', texto: 'Crear producto', actual: false },
                { href: '/catalogo/compras', texto: 'Pedidos', actual: false },
                { href: '/catalogo/usuarios', texto: 'Usuarios', actual: false }
            ]
            : [
                ...(usuario ? [{ href: '/catalogo/compras', texto: 'Mis compras', actual: false }] : []),
                { href: '/catalogo/nosotros', texto: 'Sobre nosotros', actual: false }, { href: '/catalogo/contacto', texto: 'Contacto', actual: false }
            ])
    ];
    const lista = (
        <ul>
            {enlaces.map(({ href, texto, actual }) => (
                <li key={href}><a href={href} aria-current={actual ? 'page' : undefined}>{texto}</a></li>
            ))}
        </ul>
    );

    return (
        <header className={estilos.encabezado}>
            <div className={estilos.fila}>
                <details className={estilos.menu}>
                    <summary aria-label="Menú"><i className="fas fa-bars" aria-hidden="true" /></summary>
                    {lista}
                </details>
                <form action="/catalogo/" role="search" className={estilos.buscador}>
                    <button type="submit" aria-label="Buscar"><i className="fas fa-search" aria-hidden="true" /></button>
                    <input type="search" name="busqueda" maxLength={100} placeholder="Buscar" aria-label="Buscar productos" defaultValue={busqueda} />
                </form>
                <a href="/catalogo/" className={estilos.logo}>Bike<span>Juy</span></a>
                <div className={estilos.cuenta}>
                    <a href={usuario ? '/catalogo/perfil' : '/catalogo/login'} aria-label={usuario ? 'Mi cuenta' : 'Ingresar'}>
                        <i className="far fa-user" aria-hidden="true" /> <span>{usuario?.nombre ?? 'Ingresá'}</span>
                    </a>
                    {!usuario?.esAdmin && (
                        <a href="/catalogo/carrito" aria-label={`Carrito, ${cantidadCarrito} productos`}>
                            <i className="fas fa-shopping-bag" aria-hidden="true" /> <span>Carrito</span> ({cantidadCarrito})
                        </a>
                    )}
                </div>
            </div>
            <nav className={estilos.navegacion} aria-label="Principal">{lista}</nav>
        </header>
    );
}
