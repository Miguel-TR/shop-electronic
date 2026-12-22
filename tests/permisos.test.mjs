import { createRequire } from 'node:module';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

const require = createRequire(import.meta.url);
const { hashSync } = require('bcryptjs');
const db = require('../src/database/models');
const app = require('../src/app');

const CLAVE = 'Actual123!';
const HASH = hashSync(CLAVE, 4);
let usuarios;

const crearUsuario = (id, rol) => ({
    id, rol, firstName: `Usuario${id}`, lastName: 'Prueba', phone: '12345678',
    email: `u${id}@prueba.com`, password_user: HASH, avatar: 'default-image.png'
});

const ingresar = async (id) => {
    const agente = request.agent(app);
    await agente.post('/api/sesion').send({ email: `u${id}@prueba.com`, password: CLAVE }).expect(200);
    return agente;
};

beforeAll(() => {
    vi.spyOn(db.User, 'findOne').mockImplementation(async ({ where }) => usuarios.find(u => u.email === where.email) || null);
    vi.spyOn(db.User, 'findByPk').mockImplementation(async (id) => usuarios.find(u => u.id === Number(id)) || null);
    vi.spyOn(db.User, 'findAll').mockImplementation(async () => usuarios);
    vi.spyOn(db.Purchase, 'findAll').mockResolvedValue([{ id: 9, total: '100' }]);
    vi.spyOn(db.Purchase, 'findByPk').mockResolvedValue({ id: 9, total: '100', products: [] });
});

beforeEach(() => {
    usuarios = [crearUsuario(1, '1'), crearUsuario(2, '2'), crearUsuario(3, '1')];
});

afterAll(() => vi.restoreAllMocks());

describe('APIs privadas', () => {
    const rutas = ['/api/users', '/api/users/1', '/api/purchases', '/api/purchases/9'];

    it.each(rutas)('%s responde 401 sin sesion y 403 a un cliente', async (ruta) => {
        const anonimo = await request(app).get(ruta).expect(401);
        expect(anonimo.body).toEqual({ error: expect.any(String) });
        const cliente = await ingresar(2);
        const respuesta = await cliente.get(ruta).expect(403);
        expect(respuesta.body).toEqual({ error: expect.any(String) });
    });

    it.each(rutas)('%s responde 200 a un administrador', async (ruta) => {
        await (await ingresar(1)).get(ruta).expect(200);
    });
});

describe('acceso del dashboard', () => {
    it('solo autoriza su origen, con credenciales', async () => {
        const respuesta = await (await ingresar(1)).get('/api/users').set('Origin', 'http://otro-sitio.com').expect(200);
        expect(respuesta.headers['access-control-allow-origin']).toBe(process.env.DASHBOARD_URL || 'http://localhost:5173');
        expect(respuesta.headers['access-control-allow-credentials']).toBe('true');
    });

    it('las paginas de la tienda no habilitan otros origenes', async () => {
        const respuesta = await request(app).get('/catalogo/login').set('Origin', 'http://localhost:5173');
        expect(respuesta.headers['access-control-allow-origin']).toBeUndefined();
    });
});

describe('direcciones anteriores', () => {
    it.each([
        ['/', '/catalogo/'], ['/products/search?search=casco%20azul', '/catalogo/?busqueda=casco%20azul'], ['/products/filter/2', '/catalogo/?categoria=2'],
        ['/products/detail/5', '/catalogo/producto/5'], ['/products/detail/%2Fotro.com', '/catalogo/'], ['/carrito', '/catalogo/carrito'],
        ['/carrito/9', '/catalogo/compras/9'], ['/login', '/catalogo/login'], ['/userDetail/', '/catalogo/perfil'], ['/about', '/catalogo/nosotros']
    ])('%s redirige a %s', async (vieja, nueva) => {
        const { headers } = await request(app).get(vieja).expect(302);
        expect(headers.location).toBe(nueva);
    });

    it.each([['post', '/login'], ['post', '/register'], ['post', '/carrito'], ['put', '/userListUp/2'], ['delete', '/products/delete/5']])(
        '%s %s ya no existe', async (metodo, ruta) => {
            await request(app)[metodo](ruta).expect(404);
        });

    it('una API inexistente responde 404 en JSON', async () => {
        const { body } = await request(app).get('/api/nada').expect(404);
        expect(body).toEqual({ error: expect.any(String) });
    });
});
