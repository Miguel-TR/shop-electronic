import { useEffect, type FormEvent } from 'react';
import { registrar, useDespacho, useSelectorTienda } from '../estado';
import { conVolver, irA, leerVolver } from '../navegacion';
import { CamposClaveNueva, CamposDatos } from './CamposCuenta';
import estilos from './Formulario.module.css';

export function Registro() {
    const despachar = useDespacho();
    const { enviando, completado, rechazo } = useSelectorTienda((tienda) => tienda.cuenta);
    const errores = rechazo?.campos ?? {};
    const destino = leerVolver(window.location.search);

    useEffect(() => {
        document.title = 'Crear cuenta | BikeJuy';
    }, []);

    useEffect(() => {
        if (completado === 'registrar') {
            irA(`/catalogo/login?registrado=1&volver=${encodeURIComponent(destino)}`);
        }
    }, [completado, destino]);

    const enviar = (evento: FormEvent<HTMLFormElement>) => {
        evento.preventDefault();
        despachar(registrar(new FormData(evento.currentTarget)));
    };

    return (
        <main className={estilos.pagina}>
            <h1>Crear cuenta</h1>
            {rechazo && <p role="alert" className={estilos.alerta}>{rechazo.mensaje}</p>}
            <form className={estilos.formulario} onSubmit={enviar}>
                <CamposDatos errores={errores} />
                <CamposClaveNueva errores={errores} nombre="password" etiqueta="Contraseña" />
                <button type="submit" disabled={enviando !== null}>{enviando ? 'Creando…' : 'Crear cuenta'}</button>
            </form>
            <p>¿Ya tenés cuenta? <a href={conVolver('/catalogo/login', destino)}>Iniciar sesión</a></p>
        </main>
    );
}
