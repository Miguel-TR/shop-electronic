import { describe, expect, it } from 'vitest';
import catalogo from '../src/services/catalogo.js';

const { precioFinal, leerFiltros, aplicarFiltros, contarMarcas } = catalogo;

const productos = [
    { id: 1, title: 'Monitor', price: 1000, discount: 50, id_brand: 2, brands: { id: 2, name: 'LG' } },
    { id: 2, title: 'Auriculares', price: '600', discount: null, id_brand: 3, brands: { id: 3, name: 'HYPERX' } },
    { id: 3, title: 'Notebook', price: 2000, discount: 0, id_brand: 2, brands: { id: 2, name: 'LG' } }
];
const ids = (query) => aplicarFiltros(productos, leerFiltros(query).filtros).map(p => p.id);

describe('catalogo', () => {
    it('calcula el precio con y sin descuento', () => {
        expect(productos.map(precioFinal)).toEqual([500, 600, 2000]);
    });

    it('sin filtros devuelve todo en el orden original', () => {
        expect(ids({})).toEqual([1, 2, 3]);
        expect(ids({ desde: '', hasta: '' })).toEqual([1, 2, 3]);
    });

    it('filtra por una o varias marcas', () => {
        expect(ids({ marca: '2' })).toEqual([1, 3]);
        expect(ids({ marca: ['2', '3'] })).toEqual([1, 2, 3]);
    });

    it('filtra por el precio con descuento, con limites inclusivos', () => {
        expect(ids({ desde: '500', hasta: '600' })).toEqual([1, 2]);
        expect(ids({ hasta: '0' })).toEqual([]);
    });

    it('ordena por precio final y nombre', () => {
        expect(ids({ orden: 'precio-desc' })).toEqual([3, 2, 1]);
        expect(ids({ orden: 'nombre' })).toEqual([2, 1, 3]);
    });

    it.each([{ marca: 'x' }, { marca: { a: '1' } }, { desde: '-1' }, { hasta: ['1', '2'] }, { orden: 'toString' }])(
        'rechaza parametros invalidos: %o', (query) => {
            expect(leerFiltros(query).error).toBeTruthy();
        });

    it('cuenta productos por marca', () => {
        expect(contarMarcas(productos)).toEqual([
            { id: 3, name: 'HYPERX', cantidad: 1 },
            { id: 2, name: 'LG', cantidad: 2 }
        ]);
    });
});
