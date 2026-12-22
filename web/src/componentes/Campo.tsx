import { useId, type InputHTMLAttributes } from 'react';
import estilos from './Formulario.module.css';

interface Props extends InputHTMLAttributes<HTMLInputElement> {
    name: string;
    etiqueta: string;
    error?: string;
    ayuda?: string;
}

export function Campo({ etiqueta, error, ayuda, ...entrada }: Props) {
    const id = useId();
    const texto = error ?? ayuda;

    return (
        <div className={estilos.campo}>
            <label htmlFor={id}>{etiqueta}</label>
            <input id={id} aria-invalid={Boolean(error)} aria-describedby={texto ? `${id}-texto` : undefined} {...entrada} />
            {texto && <small id={`${id}-texto`} className={error && estilos.error}>{texto}</small>}
        </div>
    );
}
