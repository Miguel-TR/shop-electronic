import { createRequire } from 'node:module';
import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';

const require = createRequire(import.meta.url);
const { sequelize } = require('../src/database/models');
const app = require('../src/app');

const FILAS = [
    { id: 1, title: 'Monitor', image: 'm.jpg', price: 1000, discount: 50, stock: 2, id_brand: 2, brands: { id: 2, name: 'LG' } },
    { id: 2, title: 'Cable', image: 'c.jpg', price: '600', discount: null, stock: 0, id_brand: null, brands: { id: null, name: null } }
];
const consulta = vi.spyOn(sequelize, 'query');

beforeEach(() => {
    consulta.mockReset().mockResolvedValue(FILAS);
});
afterAll(() => vi.restoreAllMocks());

describe('GET /api/productos', () => {
    it('devuelve solo lo que usa el catalogo', async () => {
        const { body } = await request(app).get('/api/productos').expect(200);
        expect(body).toEqual({
            productos: [
                { id: 1, titulo: 'Monitor', imagen: '/img/m.jpg', precio: 1000, descuento: 50, precioFinal: 500, disponible: true },
                { id: 2, titulo: 'Cable', imagen: '/img/c.jpg', precio: 600, descuento: 0, precioFinal: 600, disponible: false }
            ],
            marcas: [{ id: 2, nombre: 'LG', cantidad: 1 }]
        });
    });

    it('aplica marca, precio final y orden', async () => {
        const ids = async (query) => (await request(app).get('/api/productos').query(query)).body.productos.map(p => p.id);
        expect(await ids({ marca: 2 })).toEqual([1]);
        expect(await ids({ desde: 501 })).toEqual([2]);
        expect(await ids({ orden: 'precio-desc' })).toEqual([2, 1]);
    });

    it('envia los valores como parametros, nunca dentro del SQL', async () => {
        await request(app).get('/api/productos').query({ busqueda: "%' OR 1=1 --", categoria: 4 }).expect(200);
        const [sql, { bind }] = consulta.mock.calls[0];
        expect(sql).not.toContain('OR 1=1');
        expect(bind).toEqual([4, "%\\%' OR 1=1 --%"]);
    });

    it.each(['categoria=x', 'categoria=1&categoria=2', 'marca=x', 'desde=-1', 'orden=otro', `busqueda=${'a'.repeat(101)}`])(
        'responde 400 a %s sin consultar la base', async (query) => {
            const { body } = await request(app).get(`/api/productos?${query}`).expect(400);
            expect(body).toEqual({ error: expect.any(String) });
            expect(consulta).not.toHaveBeenCalled();
        });

    it('no expone detalles internos si falla la base', async () => {
        const registro = vi.spyOn(console, 'error').mockImplementation(() => {});
        consulta.mockRejectedValue(new Error('ER_ACCESS_DENIED root@localhost'));
        const { body } = await request(app).get('/api/productos').expect(500);
        expect(body).toEqual({ error: 'No pudimos cargar los productos' });
        registro.mockRestore();
    });
});

it('GET /api/sesion sin login', async () => {
    const { body } = await request(app).get('/api/sesion').expect(200);
    expect(body).toEqual({ usuario: null, cantidadCarrito: 0 });
});
