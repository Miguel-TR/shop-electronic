import { existsSync, readdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

const require = createRequire(import.meta.url);
const { hashSync } = require('bcryptjs');
const db = require('../src/database/models');
const app = require('../src/app');

const CLAVE = 'Actual123!';
const HASH = hashSync(CLAVE, 4);
const CARPETA = new URL('../public/img/', import.meta.url);
const FORMULARIO = {
    title: 'Casco nuevo', description: 'Un casco liviano y ventilado', price: '1000', discount: '', warranty: '6',
    stock: '4', specifications: 'Talle M', category: '1', brand: '7'
};
const FILA = { id: 5, title: 'Casco', image: 'c.jpg', price: 1000, stock: 4, description: 'Liviano', id_brand: 7, brand: 'Giro', category: { id: 1, name: 'Cascos' } };
let usuarios;
let compras;
let productos;
let escrituras;
let fallaAlEscribir;

const ingresar = async (id) => {
    const agente = request.agent(app);
    await agente.post('/api/sesion').send({ email: `u${id}@prueba.com`, password: CLAVE }).expect(200);
    return agente;
};
const subidos = () => readdirSync(CARPETA).filter((archivo) => archivo.startsWith('product-'));

const ejecutar = async (sql, { bind }) => {
    if (/FROM products p/.test(sql)) {
        return productos.filter((p) => p.id === bind[0]);
    }
    if (/FROM product_purchase i\s+JOIN/.test(sql)) {
        return [{ id: 5, title: 'Casco', image: 'c.jpg', amount: 2, subtotal: '2000.00' }];
    }
    if (/WHERE c\.id = \$1/.test(sql)) {
        return compras.filter((c) => c.id === bind[0] && (bind[1] === null || c.id_user === bind[1]));
    }
    if (/FROM purchases c/.test(sql)) {
        return compras.filter((c) => (bind[0] === null || c.id_user === bind[0]) && (bind[1] === null || c.estado === bind[1]));
    }
    if (/FROM products WHERE id IN/.test(sql)) {
        return productos.filter((p) => bind.includes(p.id));
    }
    if (/FOR UPDATE/.test(sql)) {
        return compras.filter((c) => c.id === bind[0]);
    }
    if (fallaAlEscribir) {
        throw Object.assign(new Error(fallaAlEscribir), { name: fallaAlEscribir });
    }
    escrituras.push([sql, bind]);
    if (/UPDATE purchases/.test(sql)) {
        compras.find((c) => c.id === bind[1]).estado = bind[0];
    }
    return [5, 1];
};

beforeAll(() => {
    vi.spyOn(db.User, 'findOne').mockImplementation(async ({ where }) => usuarios.find((u) => u.email === where.email) || null);
    vi.spyOn(db.User, 'findByPk').mockImplementation(async (id) => usuarios.find((u) => u.id === Number(id)) || null);
    vi.spyOn(db.User, 'findAll').mockImplementation(async () => usuarios);
    vi.spyOn(db.User, 'update').mockImplementation(async (datos, { where }) => {
        Object.assign(usuarios.find((u) => u.id === where.id), datos);
        return [1];
    });
    vi.spyOn(db.Product, 'findOne').mockImplementation(async ({ where }) => productos.find((p) => p.title === where.title) || null);
    vi.spyOn(db.Brand, 'findAll').mockResolvedValue([{ id: 7, name: 'Giro' }]);
    vi.spyOn(db.Category, 'findAll').mockResolvedValue([{ id: 1, name: 'Cascos' }]);
    vi.spyOn(db.sequelize, 'query').mockImplementation(ejecutar);
    vi.spyOn(db.sequelize, 'transaction').mockImplementation((accion) => accion({}));
});

beforeEach(() => {
    usuarios = [[1, '1'], [2, '2'], [3, '2']].map(([id, rol]) => ({
        id, rol, firstName: `Usuario${id}`, lastName: 'Prueba', phone: '12345678', email: `u${id}@prueba.com`, password_user: HASH
    }));
    compras = [[9, 2, 'pendiente'], [8, 3, 'entregado']].map(([id, id_user, estado]) => ({
        id, id_user, estado, total: '2000', cantidad: '2', created_at: '2026-12-22T10:00:00.000Z', firstname: `Usuario${id_user}`, lastname: 'Prueba', email: `u${id_user}@prueba.com`, phone: null
    }));
    productos = [FILA];
    escrituras = [];
    fallaAlEscribir = null;
});

afterAll(() => vi.restoreAllMocks());

describe('permisos de administracion', () => {
    it.each([
        ['post', '/api/productos'], ['put', '/api/productos/5'], ['delete', '/api/productos/5'], ['get', '/api/productos/opciones'],
        ['get', '/api/usuarios'], ['put', '/api/usuarios/2/rol'], ['put', '/api/compras/9/estado']
    ])('%s %s responde 401 sin sesion y 403 a un cliente', async (metodo, ruta) => {
        await request(app)[metodo](ruta).expect(401);
        await (await ingresar(2))[metodo](ruta).expect(403);
        expect(escrituras).toEqual([]);
    });
});

describe('compras', () => {
    it('el cliente ve solo las suyas y sin datos de contacto', async () => {
        const agente = await ingresar(2);
        const { body } = await agente.get('/api/compras').expect(200);
        expect(body.compras).toEqual([{ id: 9, fecha: '2026-12-22T10:00:00.000Z', total: 2000, estado: 'pendiente', cantidad: 2 }]);
        const detalle = await agente.get('/api/compras/9').expect(200);
        expect(detalle.body).toMatchObject({ siguientes: [], productos: [{ id: 5, titulo: 'Casco', imagen: '/img/c.jpg', cantidad: 2, subtotal: 2000 }] });
        await agente.get('/api/compras/8').expect(404);
        await agente.get('/api/compras/x').expect(400);
    });

    it('el administrador ve todas y filtra por estado', async () => {
        const agente = await ingresar(1);
        expect((await agente.get('/api/compras')).body.compras.map((c) => c.cliente.nombre)).toEqual(['Usuario2 Prueba', 'Usuario3 Prueba']);
        expect((await agente.get('/api/compras?estado=entregado')).body.compras.map((c) => c.id)).toEqual([8]);
        await agente.get('/api/compras?estado=otro').expect(400);
        await agente.get('/api/compras?estado=toString').expect(400);
    });

    it('avanza de estado y al cancelar devuelve el stock una sola vez', async () => {
        const agente = await ingresar(1);
        const { body } = await agente.put('/api/compras/9/estado').send({ estado: 'preparado' }).expect(200);
        expect(body).toMatchObject({ estado: 'preparado', siguientes: ['entregado', 'cancelado'] });
        await agente.put('/api/compras/9/estado').send({ estado: 'cancelado' }).expect(200);
        await agente.put('/api/compras/9/estado').send({ estado: 'cancelado' }).expect(409);
        expect(escrituras.filter(([sql]) => sql.includes('stock + $1')).map(([, bind]) => bind)).toEqual([[2, 5]]);
    });

    it.each([[9, 'entregado', 409], [8, 'cancelado', 409], [9, 'otro', 400], [9, undefined, 400], [7, 'preparado', 404]])(
        'compra %s a %s responde %i', async (id, estado, codigo) => {
            await (await ingresar(1)).put(`/api/compras/${id}/estado`).send({ estado }).expect(codigo);
            expect(escrituras).toEqual([]);
        });
});

describe('usuarios', () => {
    it('lista sin claves y cambia el rol', async () => {
        const agente = await ingresar(1);
        const { body } = await agente.get('/api/usuarios').expect(200);
        expect(body.usuarios[1]).toEqual({ id: 2, nombre: 'Usuario2 Prueba', email: 'u2@prueba.com', rol: 'cliente' });
        expect((await agente.put('/api/usuarios/2/rol').send({ rol: 'admin' }).expect(200)).body.usuarios[1].rol).toBe('admin');
    });

    it.each([[1, 'cliente', 409], [2, 'otro', 400], [99, 'admin', 404], ['x', 'admin', 400]])('usuario %s a %s responde %i', async (id, rol, codigo) => {
        await (await ingresar(1)).put(`/api/usuarios/${id}/rol`).send({ rol }).expect(codigo);
    });
});

describe('productos', () => {
    const enviar = async (metodo, ruta, datos = {}, archivo = 'foto.PNG') => {
        const pedido = (await ingresar(1))[metodo](ruta).field({ ...FORMULARIO, ...(metodo === 'put' && { stockVisto: '4' }), ...datos });
        return archivo ? pedido.attach('img', Buffer.from('x'), archivo) : pedido;
    };

    it('crea con foto y datos numericos', async () => {
        const antes = subidos();
        const { status, body } = await enviar('post', '/api/productos');
        const nuevos = subidos().filter((archivo) => !antes.includes(archivo));
        nuevos.forEach((archivo) => unlinkSync(new URL(archivo, CARPETA)));
        expect(status).toBe(201);
        expect(body).toMatchObject({ id: 5, marcaId: 7 });
        expect(escrituras[0][1]).toEqual(['Casco nuevo', FORMULARIO.description, 1000, null, 6, 4, 'Talle M', 7, 1, nuevos[0]]);
    });

    it('edita sin foto y conserva la anterior', async () => {
        expect((await enviar('put', '/api/productos/5', { title: 'Cas' }, null)).status).toBe(400);
        expect((await enviar('put', '/api/productos/5', { discount: '10' }, null)).status).toBe(200);
        const [[sql, bind]] = escrituras;
        expect(sql).not.toContain('image');
        expect(bind.slice(-1)).toEqual([5]);
        expect((await enviar('put', '/api/productos/99', {}, null)).status).toBe(404);
    });

    it.each([
        ['title', { title: 'x'.repeat(51) }], ['description', { description: 'x'.repeat(201) }], ['price', { price: '0' }],
        ['price', { price: '10.5' }], ['discount', { price: '1', discount: '99' }], ['discount', { discount: '100' }], ['stock', { stock: '-1' }],
        ['brand', { brand: '99' }], ['category', { category: '99' }], ['img', {}, 'x.html'], ['img', {}, null]
    ])('señala %s y no guarda nada con %j %s', async (campo, datos, archivo) => {
        const antes = subidos();
        const { status, body } = await enviar('post', '/api/productos', datos, archivo);
        expect(status).toBe(400);
        expect(Object.keys(body.campos)).toEqual([campo]);
        expect(escrituras).toEqual([]);
        await vi.waitFor(() => expect(subidos()).toEqual(antes));
    });

    it('al editar no pisa las ventas hechas mientras tanto', async () => {
        productos = [{ ...FILA, stock: 3 }];
        expect((await enviar('put', '/api/productos/5', { stock: '4' }, null)).status).toBe(200);
        expect(escrituras[0][0]).not.toContain('stock =');
        const { status, body } = await enviar('put', '/api/productos/5', { stock: '10' }, null);
        expect(status).toBe(409);
        expect(body.error).toContain('ahora hay 3');
        expect((await enviar('put', '/api/productos/5', { stock: '10', stockVisto: '3' }, null)).status).toBe(200);
        expect((await enviar('put', '/api/productos/5', { stockVisto: '' }, null)).status).toBe(400);
        expect(escrituras).toHaveLength(2);
    });

    it('responde 409 si el titulo se repite', async () => {
        productos = [{ ...FILA, title: FORMULARIO.title }];
        expect((await enviar('post', '/api/productos')).status).toBe(409);
        expect((await enviar('put', '/api/productos/5', {}, null)).status).toBe(200);
    });

    it('borra la foto subida al reemplazarla y al eliminar el producto', async () => {
        const vieja = new URL('product-1.png', CARPETA);
        productos = [{ ...FILA, image: 'product-1.png' }];
        writeFileSync(vieja, 'x');
        const antes = subidos();
        expect((await enviar('put', '/api/productos/5')).status).toBe(200);
        subidos().filter((archivo) => !antes.includes(archivo)).forEach((archivo) => unlinkSync(new URL(archivo, CARPETA)));
        await vi.waitFor(() => expect(existsSync(vieja)).toBe(false));
        writeFileSync(vieja, 'x');
        await (await ingresar(1)).delete('/api/productos/5').expect(200);
        await vi.waitFor(() => expect(existsSync(vieja)).toBe(false));
    });

    it('elimina, salvo que tenga ventas', async () => {
        const agente = await ingresar(1);
        await agente.delete('/api/productos/5').expect(200);
        await agente.delete('/api/productos/99').expect(404);
        fallaAlEscribir = 'SequelizeForeignKeyConstraintError';
        const { body } = await agente.delete('/api/productos/5').expect(409);
        expect(body.error).toContain('stock 0');
    });
});
