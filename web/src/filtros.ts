import type { Filtros } from './tipos';

export const ORDEN_INICIAL = 'destacado';

export const CATEGORIAS = [
    { id: '1', nombre: 'PC de escritorio' },
    { id: '2', nombre: 'Notebooks' },
    { id: '3', nombre: 'Consolas' },
    { id: '4', nombre: 'Periféricos' }
];

export function leerParametros(busqueda: string): Filtros {
    const parametros = new URLSearchParams(busqueda);
    const leer = (nombre: string) => parametros.get(nombre) ?? '';
    return {
        categoria: leer('categoria'),
        busqueda: leer('busqueda'),
        marcas: parametros.getAll('marca'),
        desde: leer('desde'),
        hasta: leer('hasta'),
        orden: leer('orden') || ORDEN_INICIAL
    };
}

export function escribirParametros({ marcas, orden, ...textos }: Filtros): string {
    const parametros = new URLSearchParams(Object.entries(textos).filter(([, valor]) => valor));
    marcas.forEach((marca) => parametros.append('marca', marca));
    if (orden !== ORDEN_INICIAL) {
        parametros.set('orden', orden);
    }
    const texto = parametros.toString();
    return texto && `?${texto}`;
}

export function tituloCatalogo({ busqueda, categoria }: Filtros): string {
    if (busqueda) {
        return `Resultados para "${busqueda}"`;
    }
    return CATEGORIAS.find(({ id }) => id === categoria)?.nombre ?? 'Productos';
}
