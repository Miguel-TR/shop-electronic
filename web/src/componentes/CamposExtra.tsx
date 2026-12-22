import { useId, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import type { Opcion } from '../tipos';
import { ContenedorCampo, descripcionDe, type DatosCampo } from './Campo';

export function CampoLargo({ etiqueta, error, ayuda, ...entrada }: DatosCampo & TextareaHTMLAttributes<HTMLTextAreaElement>) {
    const id = useId();
    return (
        <ContenedorCampo id={id} etiqueta={etiqueta} error={error} ayuda={ayuda}>
            <textarea id={id} {...descripcionDe(id, error, ayuda)} {...entrada} />
        </ContenedorCampo>
    );
}

interface PropsOpciones extends DatosCampo, SelectHTMLAttributes<HTMLSelectElement> {
    name: string;
    opciones: Opcion[];
}

export function CampoOpciones({ etiqueta, error, ayuda, opciones, ...entrada }: PropsOpciones) {
    const id = useId();
    return (
        <ContenedorCampo id={id} etiqueta={etiqueta} error={error} ayuda={ayuda}>
            <select id={id} {...descripcionDe(id, error, ayuda)} {...entrada}>
                <option value="">Elegí una opción</option>
                {opciones.map((opcion) => <option key={opcion.id} value={opcion.id}>{opcion.nombre}</option>)}
            </select>
        </ContenedorCampo>
    );
}
