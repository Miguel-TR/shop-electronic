import { useEffect } from 'react';
import { cambiarRol, cargarUsuarios } from '../administracion';
import { useDespacho, useSelectorTienda } from '../estado';
import type { Usuario } from '../tipos';
import { EstadoCarga } from './EstadoCarga';
import estilos from './Listado.module.css';

export function Usuarios() {
    const despachar = useDespacho();
    const { datos, estado, error } = useSelectorTienda((tienda) => tienda.usuarios);
    const { enviando, rechazo } = useSelectorTienda((tienda) => tienda.tareas);

    useEffect(() => {
        document.title = 'Usuarios | BikeJuy';
        const pedido = despachar(cargarUsuarios());
        return () => pedido.abort();
    }, [despachar]);

    const cambiar = ({ id, nombre, rol }: Usuario) => {
        const nuevo = rol === 'admin' ? 'cliente' : 'admin';
        if (window.confirm(nuevo === 'admin' ? `¿Hacer administrador a ${nombre}?` : `¿Quitarle la administración a ${nombre}?`)) {
            despachar(cambiarRol({ id, rol: nuevo }));
        }
    };

    return (
        <main className={estilos.pagina}>
            <div className={estilos.cabecera}><h1>Usuarios</h1></div>
            {rechazo && <p role="alert" className={estilos.rechazo}>{rechazo.mensaje}</p>}
            <EstadoCarga estado={estado} error={error} alReintentar={() => despachar(cargarUsuarios())} />
            {estado === 'listo' && datos && (
                <ul>
                    {datos.usuarios.map((usuario) => (
                        <li key={usuario.id} className={estilos.fila}>
                            <div>
                                <h2>{usuario.nombre}</h2>
                                <small>{usuario.email}</small>
                            </div>
                            <span className={estilos.etiqueta}>{usuario.rol === 'admin' ? 'Administrador' : 'Cliente'}</span>
                            <button type="button" className={estilos.claro} disabled={enviando} aria-label={`Cambiar el rol de ${usuario.nombre}`} onClick={() => cambiar(usuario)}>
                                {usuario.rol === 'admin' ? 'Pasar a cliente' : 'Hacer admin'}
                            </button>
                        </li>
                    ))}
                </ul>
            )}
        </main>
    );
}
