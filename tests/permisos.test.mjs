import { createRequire } from 'node:module';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

const require = createRequire(import.meta.url);
const { hashSync, compareSync } = require('bcryptjs');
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
    await agente.post('/login').type('form').send({ email: `u${id}@prueba.com`, password: CLAVE }).expect(302);
    return agente;
};

const rolDe = (id) => usuarios.find(u => u.id === id).rol;

beforeAll(() => {
    vi.spyOn(db.User, 'findOne').mockImplementation(async ({ where }) => usuarios.find(u => u.email === where.email) || null);
    vi.spyOn(db.User, 'findByPk').mockImplementation(async (id) => usuarios.find(u => u.id === Number(id)) || null);
    vi.spyOn(db.User, 'findAll').mockImplementation(async () => usuarios);
    vi.spyOn(db.User, 'update').mockImplementation(async (datos, { where }) => {
        Object.assign(usuarios.find(u => u.id === where.id), datos);
        return [1];
    });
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

describe('cambio de contraseña', () => {
    const cambiar = (agente, datos) => agente.put('/editUserPass/').type('form')
        .send({ passwordOld: CLAVE, passwordNew: 'Nueva1234!', passwordConfirmation: 'Nueva1234!', ...datos });

    it.each([
        ['la actual es incorrecta', { passwordOld: 'Otra1234!' }, 'La contraseña actual no es correcta'],
        ['falta la actual', { passwordOld: undefined }, 'Debes ingresar tu contraseña actual'],
        ['la nueva es debil', { passwordNew: 'abc', passwordConfirmation: 'abc' }, 'al menos 8 caracteres'],
        ['la confirmacion es distinta', { passwordConfirmation: 'Nueva1234?' }, 'La contraseña no coincide']
    ])('se rechaza si %s', async (_caso, datos, mensaje) => {
        const respuesta = await cambiar(await ingresar(2), datos).expect(400);
        expect(respuesta.text).toContain(mensaje);
        expect(usuarios[1].password_user).toBe(HASH);
    });

    it('se guarda si todo es valido', async () => {
        await cambiar(await ingresar(2), {}).expect(302);
        expect(compareSync('Nueva1234!', usuarios[1].password_user)).toBe(true);
    });
});

describe('rangos', () => {
    it('subir convierte a un cliente en administrador', async () => {
        await (await ingresar(1)).put('/userListUp/2').expect(302);
        expect(rolDe(2)).toBe('1');
    });

    it('bajar convierte a otro administrador en cliente', async () => {
        await (await ingresar(1)).put('/userListDown/3').expect(302);
        expect(rolDe(3)).toBe('2');
    });

    it('no se puede salir del rango ni cambiar el propio', async () => {
        const admin = await ingresar(1);
        await admin.put('/userListDown/2').expect(400);
        await admin.put('/userListUp/3').expect(400);
        await admin.put('/userListDown/1').expect(400);
        expect(usuarios.map(u => u.rol)).toEqual(['1', '2', '1']);
    });

    it('un cliente no puede cambiar rangos', async () => {
        await (await ingresar(2)).put('/userListUp/2').expect(403);
        expect(rolDe(2)).toBe('2');
    });
});
