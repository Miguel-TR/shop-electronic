import { useId, type InputHTMLAttributes, type ReactNode } from 'react';
import estilos from './Formulario.module.css';

export interface DatosCampo {
    name: string;
    etiqueta: string;
    error?: string;
    ayuda?: string;
}

interface PropsContenedor extends Omit<DatosCampo, 'name'> {
    id: string;
    children: ReactNode;
}

export const descripcionDe = (id: string, error?: string, ayuda?: string) => ({
    'aria-invalid': Boolean(error),
    'aria-describedby': error || ayuda ? `${id}-texto` : undefined
});

export function ContenedorCampo({ id, etiqueta, error, ayuda, children }: PropsContenedor) {
    const texto = error ?? ayuda;
    return (
        <div className={estilos.campo}>
            <label htmlFor={id}>{etiqueta}</label>
            {children}
            {texto && <small id={`${id}-texto`} className={error && estilos.error}>{texto}</small>}
        </div>
    );
}

export function Campo({ etiqueta, error, ayuda, ...entrada }: DatosCampo & InputHTMLAttributes<HTMLInputElement>) {
    const id = useId();
    return (
        <ContenedorCampo id={id} etiqueta={etiqueta} error={error} ayuda={ayuda}>
            <input id={id} {...descripcionDe(id, error, ayuda)} {...entrada} />
        </ContenedorCampo>
    );
}
