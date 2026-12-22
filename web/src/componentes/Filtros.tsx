import { useState, type FormEvent } from 'react';
import type { Filtros as ValoresFiltros, Marca } from '../tipos';
import estilos from './Filtros.module.css';

interface Props {
    filtros: ValoresFiltros;
    marcas: Marca[];
    alCambiar: (cambios: Partial<ValoresFiltros>) => void;
}

export function Filtros({ filtros, marcas, alCambiar }: Props) {
    const [abierto, setAbierto] = useState(() => window.innerWidth > 860);

    const alternarMarca = (id: string) => alCambiar({
        marcas: filtros.marcas.includes(id) ? filtros.marcas.filter((marca) => marca !== id) : [...filtros.marcas, id]
    });

    const aplicarPrecio = (evento: FormEvent<HTMLFormElement>) => {
        evento.preventDefault();
        const datos = new FormData(evento.currentTarget);
        alCambiar({ desde: String(datos.get('desde')), hasta: String(datos.get('hasta')) });
    };

    return (
        <details className={estilos.filtros} open={abierto} onToggle={(evento) => setAbierto(evento.currentTarget.open)}>
            <summary>Filtrar por</summary>
            {marcas.length > 0 && (
                <fieldset>
                    <legend>Marca</legend>
                    {marcas.map(({ id, nombre, cantidad }) => (
                        <label key={id} className={estilos.marca}>
                            <input type="checkbox" checked={filtros.marcas.includes(String(id))} onChange={() => alternarMarca(String(id))} />
                            <span>{nombre} <small>({cantidad})</small></span>
                        </label>
                    ))}
                </fieldset>
            )}
            <form key={`${filtros.desde}-${filtros.hasta}`} onSubmit={aplicarPrecio}>
                <fieldset>
                    <legend>Precio</legend>
                    <div className={estilos.precio}>
                        <label>Desde <input type="number" name="desde" min="0" step="1" defaultValue={filtros.desde} /></label>
                        <label>Hasta <input type="number" name="hasta" min="0" step="1" defaultValue={filtros.hasta} /></label>
                    </div>
                </fieldset>
                <div className={estilos.acciones}>
                    <button type="submit">Aplicar</button>
                    <button type="button" className={estilos.limpiar} onClick={() => alCambiar({ marcas: [], desde: '', hasta: '' })}>Limpiar</button>
                </div>
            </form>
        </details>
    );
}
