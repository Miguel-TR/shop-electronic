import { useEffect, type FormEvent } from 'react';
import { ingresar, useDespacho, useSelectorTienda } from '../estado';
import { conVolver, irA, leerVolver } from '../navegacion';
import { Campo } from './Campo';
import estilos from './Formulario.module.css';

export function Login() {
    const despachar = useDespacho();
    const { enviando, rechazo } = useSelectorTienda((tienda) => tienda.cuenta);
    const conSesion = useSelectorTienda((tienda) => tienda.sesion.usuario !== null);
    const parametros = window.location.search;
    const destino = leerVolver(parametros);

    useEffect(() => {
        document.title = 'Ingresar | BikeJuy';
    }, []);

    useEffect(() => {
        if (conSesion) {
            irA(destino);
        }
    }, [conSesion, destino]);

    const enviar = (evento: FormEvent<HTMLFormElement>) => {
        evento.preventDefault();
        const datos = new FormData(evento.currentTarget);
        despachar(ingresar({
            email: String(datos.get('email')), password: String(datos.get('password')), recordarme: datos.has('recordarme')
        }));
    };

    return (
        <main className={estilos.pagina}>
            <h1>Iniciar sesión</h1>
            {new URLSearchParams(parametros).has('registrado') && <p role="status" className={estilos.exito}>Tu cuenta está lista. Ya podés ingresar.</p>}
            {rechazo && <p role="alert" className={estilos.alerta}>{rechazo.mensaje}</p>}
            <form className={estilos.formulario} onSubmit={enviar}>
                <Campo name="email" etiqueta="Email" type="email" autoComplete="email" required maxLength={50} />
                <Campo name="password" etiqueta="Contraseña" type="password" autoComplete="current-password" required />
                <label className={estilos.opcion}><input type="checkbox" name="recordarme" /> Recordarme en este dispositivo</label>
                <button type="submit" disabled={enviando !== null}>{enviando ? 'Ingresando…' : 'Ingresar'}</button>
            </form>
            <p>¿No tenés cuenta? <a href={conVolver('/catalogo/registro', destino)}>Crear cuenta</a></p>
        </main>
    );
}
