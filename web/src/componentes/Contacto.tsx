import { useEffect } from 'react';
import { Campo } from './Campo';
import { CampoLargo } from './CamposExtra';
import estilos from './Formulario.module.css';

export function Contacto() {
    useEffect(() => {
        document.title = 'Contacto | BikeJuy';
    }, []);

    return (
        <main className={estilos.pagina}>
            <h1>Contacto</h1>
            <p>Escribinos si tenés dudas con un producto, un talle o una compra.</p>
            <form className={estilos.formulario} action="https://formspree.io/f/mdoqrnlq" method="post">
                <Campo name="nombre" etiqueta="Nombre" autoComplete="name" required />
                <Campo name="email" etiqueta="Email" type="email" autoComplete="email" required />
                <Campo name="tema" etiqueta="Tema" required />
                <CampoLargo name="mensaje" etiqueta="Mensaje" rows={5} required />
                <button type="submit">Enviar mensaje</button>
            </form>
        </main>
    );
}
