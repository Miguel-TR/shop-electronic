import { useEffect, type FormEvent } from 'react';
import { cambiarClave, cargarPerfil, guardarPerfil, salir, useDespacho, useSelectorTienda, type Formulario } from '../estado';
import { irA } from '../navegacion';
import { Campo } from './Campo';
import { CamposClaveNueva, CamposDatos } from './CamposCuenta';
import estilos from './Formulario.module.css';

export function MiPerfil() {
    const despachar = useDespacho();
    const { perfil, estado, error, enviando, completado, rechazo } = useSelectorTienda((tienda) => tienda.cuenta);

    useEffect(() => {
        document.title = 'Mi cuenta | BikeJuy';
        const pedido = despachar(cargarPerfil());
        return () => pedido.abort();
    }, [despachar]);

    useEffect(() => {
        if (completado === 'salir') {
            irA('/catalogo/');
        }
    }, [completado]);

    if (estado === 'error') {
        return (
            <main className={estilos.pagina}>
                <p role="alert" className={estilos.alerta}>{error}</p>
                <button type="button" onClick={() => despachar(cargarPerfil())}>Reintentar</button>
            </main>
        );
    }
    if (!perfil) {
        return <main className={estilos.pagina}><p role="status">Cargando tu cuenta…</p></main>;
    }

    const erroresDe = (formulario: Formulario) => (rechazo?.formulario === formulario ? rechazo.campos : {});
    const avisoDe = (formulario: Formulario, exito: string) => (
        <>
            {rechazo?.formulario === formulario && <p role="alert" className={estilos.alerta}>{rechazo.mensaje}</p>}
            {completado === formulario && <p role="status" className={estilos.exito}>{exito}</p>}
        </>
    );
    const enviarPerfil = (evento: FormEvent<HTMLFormElement>) => {
        evento.preventDefault();
        despachar(guardarPerfil(new FormData(evento.currentTarget)));
    };
    const enviarClave = (evento: FormEvent<HTMLFormElement>) => {
        evento.preventDefault();
        const formulario = evento.currentTarget;
        despachar(cambiarClave(Object.fromEntries(new FormData(formulario)))).unwrap().then(() => formulario.reset(), () => {});
    };

    return (
        <main className={estilos.pagina}>
            <div className={estilos.cabecera}>
                <img src={perfil.imagen} alt={`Foto de ${perfil.nombre}`} />
                <h1>Mi cuenta</h1>
                <button type="button" disabled={enviando !== null} onClick={() => despachar(salir())}>Cerrar sesión</button>
            </div>
            {avisoDe('salir', '')}
            <section aria-labelledby="titulo-datos">
                <h2 id="titulo-datos">Mis datos</h2>
                {avisoDe('perfil', 'Guardamos tus datos.')}
                <form key={perfil.imagen} className={estilos.formulario} onSubmit={enviarPerfil}>
                    <CamposDatos errores={erroresDe('perfil')} perfil={perfil} />
                    <button type="submit" disabled={enviando !== null}>Guardar datos</button>
                </form>
            </section>
            <section aria-labelledby="titulo-clave">
                <h2 id="titulo-clave">Cambiar contraseña</h2>
                {avisoDe('clave', 'Cambiamos tu contraseña.')}
                <form className={estilos.formulario} onSubmit={enviarClave}>
                    <Campo
                        name="passwordOld" etiqueta="Contraseña actual" type="password" autoComplete="current-password" required
                        error={erroresDe('clave').passwordOld}
                    />
                    <CamposClaveNueva errores={erroresDe('clave')} nombre="passwordNew" etiqueta="Contraseña nueva" />
                    <button type="submit" disabled={enviando !== null}>Cambiar contraseña</button>
                </form>
            </section>
        </main>
    );
}
