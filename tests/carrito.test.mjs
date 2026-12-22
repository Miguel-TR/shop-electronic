import { createRequire } from 'node:module';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

const require = createRequire(import.meta.url);
const { hashSync } = require('bcryptjs');
const db = require('../src/database/models');
const app = require('../src/app');

const CLAVE = 'Actual123!';
const HASH = hashSync(CLAVE, 4);
const VACIO = { productos: [], cantidad: 0, total: 0 };
const usuarios = [1, 2].map((id) => ({ id, rol: '2', firstName: `Usuario${id}`, email: `u${id}@prueba.com`, password_user: HASH }));
let productos;
let escrituras;
let alBloquear;

const ingresar = async (id = 1, ruta = '/login') => {
    const agente = request.agent(app);
    await agente.get(ruta).expect(200);
    const { headers } = await agente.post('/login').type('form').send({ email: `u${id}@prueba.com`, password: CLAVE }).expect(302);
    return { agente, destino: headers.location };
};

const conProducto = async (cantidad = 1, productoId = 1) => {
    const { agente } = await ingresar();
    await agente.post('/api/carrito').send({ productoId, cantidad }).expect(200);
    return agente;
};

const ejecutar = async (sql, { bind }) => {
    if (sql.includes('FOR UPDATE')) {
        alBloquear();
    }
    if (sql.includes('WHERE p.id = $1')) {
        return productos.filter((p) => p.id === bind[0]);
    }
    if (sql.includes('WHERE id IN')) {
        return productos.filter((p) => bind.includes(p.id)).map((p) => ({ ...p }));
    }
    escrituras.push([sql.split(' ').slice(0, 3).join(' '), bind]);
    return [77, 1];
};

beforeAll(() => {
    vi.spyOn(db.User, 'findOne').mockImplementation(async ({ where }) => usuarios.find((u) => u.email === where.email) || null);
    vi.spyOn(db.User, 'findByPk').mockImplementation(async (id) => usuarios.find((u) => u.id === Number(id)) || null);
    vi.spyOn(db.sequelize, 'query').mockImplementation(ejecutar);
    vi.spyOn(db.sequelize, 'transaction').mockImplementation((accion) => accion({}));
});

beforeEach(() => {
    productos = [
        {
            id: 1, title: 'Casco', image: 'c.jpg', price: 1000, discount: 50, stock: 3, description: 'Liviano',
            specifications: null, warranty: 6, brand: 'Giro', id_brand: 4, category: { id: 1, name: 'Cascos' }
        },
        {
            id: 2, title: 'Luz', image: 'l.jpg', price: 200, discount: null, stock: 1000, description: 'LED',
            specifications: 'USB', warranty: null, brand: null, category: { id: null, name: null }
        }
    ];
    escrituras = [];
    alBloquear = () => {};
});

afterAll(() => vi.restoreAllMocks());

describe('GET /api/productos/:id', () => {
    it('devuelve el detalle sin pedir sesion', async () => {
        const { body } = await request(app).get('/api/productos/1').expect(200);
        expect(body).toEqual({
            id: 1, titulo: 'Casco', imagen: '/img/c.jpg', precio: 1000, descuento: 50, precioFinal: 500, disponible: true, stock: 3,
            descripcion: 'Liviano', especificaciones: '', garantia: 6, marca: 'Giro', marcaId: 4, categoria: { id: 1, nombre: 'Cascos' }
        });
    });

    it.each([['x', 400], ['0', 400], ['99999999999', 400], ['9', 404]])('con id %s responde %i', async (id, estado) => {
        const { body } = await request(app).get(`/api/productos/${id}`).expect(estado);
        expect(body).toEqual({ error: expect.any(String) });
    });
});

describe('/api/carrito', () => {
    it.each([
        ['get', '/api/carrito'], ['post', '/api/carrito'], ['delete', '/api/carrito'],
        ['put', '/api/carrito/1'], ['delete', '/api/carrito/1'], ['post', '/api/compras']
    ])('%s %s responde 401 sin sesion', async (metodo, ruta) => {
        const { body } = await request(app)[metodo](ruta).expect(401);
        expect(body).toEqual({ error: expect.any(String) });
    });

    it('agrega, suma, cambia, quita y vacia', async () => {
        const agente = await conProducto(1);
        const { body } = await agente.post('/api/carrito').send({ productoId: 1, cantidad: 1 }).expect(200);
        expect(body).toEqual({
            productos: [{ id: 1, titulo: 'Casco', imagen: '/img/c.jpg', precioFinal: 500, stock: 3, cantidad: 2, subtotal: 1000 }],
            cantidad: 2, total: 1000
        });
        expect((await agente.put('/api/carrito/1').send({ cantidad: 3 }).expect(200)).body.total).toBe(1500);
        expect((await agente.get('/api/sesion')).body.cantidadCarrito).toBe(3);
        expect((await agente.delete('/api/carrito/1').expect(200)).body).toEqual(VACIO);
        await agente.post('/api/carrito').send({ productoId: 2, cantidad: 1 }).expect(200);
        expect((await agente.delete('/api/carrito').expect(200)).body).toEqual(VACIO);
    });

    it('cada usuario ve solo su carrito', async () => {
        await conProducto(2);
        const { agente } = await ingresar(2);
        expect((await agente.get('/api/carrito').expect(200)).body).toEqual(VACIO);
    });

    it.each([
        ['cantidad 0', { productoId: 1, cantidad: 0 }, 400],
        ['cantidad 256', { productoId: 2, cantidad: 256 }, 400],
        ['cantidad decimal', { productoId: 1, cantidad: 1.5 }, 400],
        ['cantidad como texto', { productoId: 1, cantidad: '1' }, 400],
        ['producto invalido', { productoId: '1 OR 1=1', cantidad: 1 }, 400],
        ['producto inexistente', { productoId: 9, cantidad: 1 }, 404],
        ['mas que el stock', { productoId: 1, cantidad: 4 }, 409]
    ])('POST con %s se rechaza', async (_caso, cuerpo, estado) => {
        const { agente } = await ingresar();
        const { body } = await agente.post('/api/carrito').send(cuerpo).expect(estado);
        expect(body).toEqual({ error: expect.any(String) });
        expect((await agente.get('/api/carrito')).body).toEqual(VACIO);
    });

    it('la suma no puede superar el stock ni 255 unidades', async () => {
        const agente = await conProducto(3);
        await agente.post('/api/carrito').send({ productoId: 1, cantidad: 1 }).expect(409);
        await agente.post('/api/carrito').send({ productoId: 2, cantidad: 255 }).expect(200);
        await agente.post('/api/carrito').send({ productoId: 2, cantidad: 1 }).expect(409);
    });

    it('PUT y DELETE validan el producto y la cantidad', async () => {
        const agente = await conProducto(1);
        await agente.put('/api/carrito/x').send({ cantidad: 1 }).expect(400);
        await agente.put('/api/carrito/1').send({ cantidad: -1 }).expect(400);
        await agente.put('/api/carrito/2').send({ cantidad: 1 }).expect(404);
        await agente.put('/api/carrito/1').send({ cantidad: 4 }).expect(409);
        await agente.delete('/api/carrito/x').expect(400);
        expect((await agente.get('/api/carrito')).body.cantidad).toBe(1);
    });

    it('responde 400 en JSON si el cuerpo esta mal formado', async () => {
        const { agente } = await ingresar();
        const { body } = await agente.post('/api/carrito').type('json').send('{mal').expect(400);
        expect(body).toEqual({ error: expect.any(String) });
    });

    it('quita los productos que ya no existen', async () => {
        const agente = await conProducto(1);
        await agente.post('/api/carrito').send({ productoId: 2, cantidad: 2 }).expect(200);
        productos = productos.filter((p) => p.id !== 1);
        expect((await agente.get('/api/carrito')).body.productos.map((p) => p.id)).toEqual([2]);
        expect((await agente.get('/api/sesion')).body.cantidadCarrito).toBe(2);
    });
});

describe('POST /api/compras', () => {
    it('registra la compra, descuenta el stock y vacia el carrito', async () => {
        const agente = await conProducto(2);
        const { body } = await agente.post('/api/compras').send({ total: 1000 }).expect(201);
        expect(body).toEqual({ id: 77, total: 1000 });
        expect(escrituras).toEqual([
            ['INSERT INTO purchases', [1, 1000]],
            ['INSERT INTO product_purchase', [77, 1, 2, 1000]],
            ['UPDATE products SET', [2, 1]]
        ]);
        expect((await agente.get('/api/carrito')).body).toEqual(VACIO);
    });

    it('rechaza un total invalido y un carrito vacio', async () => {
        const { agente } = await ingresar();
        await agente.post('/api/compras').send({}).expect(400);
        await agente.post('/api/compras').send({ total: '0' }).expect(400);
        await agente.post('/api/compras').send({ total: 0 }).expect(409);
        expect(escrituras).toEqual([]);
    });

    it.each([
        ['cambio el precio', () => { productos[0].price = 2000; }],
        ['otra compra agoto el stock', () => { productos[0].stock = 0; }],
        ['el producto se elimino', () => { productos = []; }]
    ])('responde 409 y conserva el carrito si al bloquear %s', async (_caso, cambio) => {
        const agente = await conProducto(1);
        alBloquear = cambio;
        await agente.post('/api/compras').send({ total: 500 }).expect(409);
        expect(escrituras).toEqual([]);
        expect((await agente.get('/api/sesion')).body.cantidadCarrito).toBe(1);
    });

    it('si falla la base responde 500 y conserva el carrito', async () => {
        const registro = vi.spyOn(console, 'error').mockImplementation(() => {});
        const agente = await conProducto(1);
        db.sequelize.transaction.mockRejectedValueOnce(new Error('ER_LOCK_DEADLOCK'));
        const { body } = await agente.post('/api/compras').send({ total: 500 }).expect(500);
        expect(body).toEqual({ error: 'No pudimos procesar la compra' });
        expect((await agente.get('/api/carrito')).body.cantidad).toBe(1);
        registro.mockRestore();
    });
});

describe('compra desde la pantalla EJS', () => {
    it('avisa si no hay stock y compra cuando vuelve a haber', async () => {
        const agente = await conProducto(1);
        alBloquear = () => { productos[0].stock = 0; };
        await agente.post('/carrito').expect(409);
        alBloquear = () => {};
        productos[0].stock = 1;
        const { headers } = await agente.post('/carrito').expect(302);
        expect(headers.location).toBe('/carrito?comprado=1');
    });

    it('un producto eliminado no traba la compra del resto', async () => {
        const agente = await conProducto(1);
        await agente.post('/api/carrito').send({ productoId: 2, cantidad: 1 }).expect(200);
        productos = productos.filter((p) => p.id !== 1);
        await agente.post('/carrito').expect(302);
        expect(escrituras[0]).toEqual(['INSERT INTO purchases', [1, 200]]);
    });
});

describe('regreso despues del login', () => {
    it.each([
        ['/catalogo/producto/1', '/catalogo/producto/1'],
        ['https://otro-sitio.com', '/'],
        ['//otro-sitio.com', '/']
    ])('volver=%s lleva a %s', async (volver, esperado) => {
        const { destino } = await ingresar(1, `/login?volver=${encodeURIComponent(volver)}`);
        expect(destino).toBe(esperado);
    });
});
