import type { Estado } from '../tipos';
import estilos from './Listado.module.css';

interface Props {
    estado: Estado;
    error: string | null;
    alReintentar: () => void;
}

export function EstadoCarga({ estado, error, alReintentar }: Props) {
    if (estado === 'error') {
        return (
            <div role="alert" className={estilos.aviso}>
                <p>{error}</p>
                <button type="button" onClick={alReintentar}>Reintentar</button>
            </div>
        );
    }
    return estado === 'listo' ? null : <p role="status" className={estilos.aviso}>Cargando…</p>;
}
