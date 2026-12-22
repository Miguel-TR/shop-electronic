import { readdirSync, unlinkSync } from 'node:fs';
import { createRequire } from 'node:module';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

const require = createRequire(import.meta.url);
const { compareSync, hashSync } = require('bcryptjs');
const db = require('../src/database/models');
const app = require('../src/app');

const CLAVE = 'Actual123!';
const HASH = hashSync(CLAVE, 4);
const CARPETA = new URL('../public/img/user/', import.meta.url);
const DATOS = { nombre: 'Ana', apellido: 'Lopez', telefono: '3885000111', email: 'ana@prueba.com' };
const NUEVO = { ...DATOS, password: 'Nueva1234!', passwordConfirmation: 'Nueva1234!' };
const PERFIL = { nombre: 'Usuario1', apellido: 'Prueba', telefono: '12345678', email: 'u1@prueba.com', imagen: '/img/user/default-image.png' };
let usuarios;

const entrar = (agente, datos = {}) => agente.post('/api/sesion').send({ email: 'u1@prueba.com', password: CLAVE, ...datos });
const ingresar = async () => {
    const agente = request.agent(app);
    await entrar(agente).expect(200);
    return agente;
};
// permisos.test.mjs corre en paralelo y usa la misma carpeta con otra extension
const subidos = () => readdirSync(CARPETA).filter((archivo) => /\.(svg|png)$/.test(archivo));
const cookie = (respuesta, nombre) => (respuesta.headers['set-cookie'] || []).find((c) => c.startsWith(`${nombre}=`));

beforeAll(() => {
    vi.spyOn(db.User, 'findOne').mockImplementation(async ({ where }) => usuarios.find((u) => u.email === where.email) || null);
    vi.spyOn(db.User, 'findByPk').mockImplementation(async (id) => usuarios.find((u) => u.id === Number(id)) || null);
    vi.spyOn(db.User, 'create').mockImplementation(async (datos) => {
        usuarios.push({ id: 9, ...datos });
        return usuarios.at(-1);
    });
    vi.spyOn(db.User, 'update').mockImplementation(async (datos, { where }) => {
        const i = usuarios.findIndex((u) => u.id === where.id);
        usuarios[i] = { ...usuarios[i], ...datos };
        return [1];
    });
});

beforeEach(() => {
    usuarios = [1, 2].map((id) => ({
        id, rol: '2', firstName: `Usuario${id}`, lastName: 'Prueba', phone: '12345678',
        email: `u${id}@prueba.com`, password_user: HASH, avatar: 'default-image.png'
    }));
});

afterAll(() => vi.restoreAllMocks());

describe('/api/sesion', () => {
    it('ingresa con un id de sesion nuevo y sale', async () => {
        const agente = request.agent(app);
        const antes = cookie(await agente.get('/login?volver=/catalogo/'), 'connect.sid');
        const respuesta = await entrar(agente).expect(200);
        expect(respuesta.body).toEqual({ usuario: { nombre: 'Usuario1', esAdmin: false }, cantidadCarrito: 0 });
        expect(cookie(respuesta, 'connect.sid').split(';')[0]).not.toBe(antes.split(';')[0]);
        expect(cookie(respuesta, 'user')).toBeUndefined();
        expect((await agente.delete('/api/sesion').expect(200)).body).toEqual({ usuario: null, cantidadCarrito: 0 });
        await agente.get('/api/perfil').expect(401);
    });

    it('recordarme guarda una cookie que el navegador no expone', async () => {
        const respuesta = await entrar(request(app), { recordarme: true }).expect(200);
        expect(cookie(respuesta, 'user')).toContain('HttpOnly');
    });

    it('responde lo mismo si falla el email o la clave', async () => {
        const clave = await entrar(request(app), { password: 'Otra1234!' }).expect(401);
        const email = await entrar(request(app), { email: 'nadie@prueba.com' }).expect(401);
        expect(clave.body).toEqual({ error: expect.any(String) });
        expect(email.body).toEqual(clave.body);
    });

    it.each([[{ email: '' }], [{ password: undefined }], [{ email: { ne: '' } }], [{ email: ['u1@prueba.com'] }], [{ password: 1 }]])(
        'responde 400 a %j', async (datos) => {
            await entrar(request(app), datos).expect(400);
        });
});

describe('POST /api/usuarios', () => {
    const registrar = (datos = {}) => request(app).post('/api/usuarios').field({ ...NUEVO, ...datos });

    it('crea un cliente aunque se envie otro rol', async () => {
        const { body } = await registrar({ rol: '1' }).expect(201);
        expect(body).toEqual({ email: 'ana@prueba.com' });
        expect(usuarios.at(-1)).toMatchObject({ firstName: 'Ana', rol: 2, avatar: 'default-image.png' });
        expect(compareSync(NUEVO.password, usuarios.at(-1).password_user)).toBe(true);
    });

    it.each([
        ['nombre', { nombre: ' ' }], ['email', { email: 'x' }], ['telefono', { telefono: '123' }],
        ['password', { password: 'abc', passwordConfirmation: 'abc' }], ['passwordConfirmation', { passwordConfirmation: 'Otra1234!' }]
    ])('señala el campo %s si es invalido', async (campo, datos) => {
        const { body } = await registrar(datos).expect(400);
        expect(body).toEqual({ error: expect.any(String), campos: { [campo]: expect.any(String) } });
        expect(usuarios).toHaveLength(2);
    });

    it('rechaza listas en lugar de textos', async () => {
        const { body } = await request(app).post('/api/usuarios').send({ ...NUEVO, email: ['a@b.com'], password: [NUEVO.password] }).expect(400);
        expect(Object.keys(body.campos)).toEqual(expect.arrayContaining(['email', 'password']));
    });

    it('responde 409 si el email existe, tambien si lo detecta la base', async () => {
        const { body } = await registrar({ email: 'u1@prueba.com' }).expect(409);
        expect(body.campos.email).toContain('ya está registrado');
        db.User.create.mockRejectedValueOnce(Object.assign(new Error('duplicado'), { name: 'SequelizeUniqueConstraintError' }));
        await registrar().expect(409);
    });

    it('rechaza archivos que no son imagen o son muy grandes, sin dejarlos guardados', async () => {
        const antes = subidos();
        const tipo = await registrar().attach('img', Buffer.from('<script>'), 'x.svg').expect(400);
        expect(tipo.body.campos.img).toContain('JPG');
        const peso = await registrar().attach('img', Buffer.alloc(5 * 1024 * 1024 + 1), 'x.png').expect(400);
        expect(peso.body.campos.img).toContain('5 MB');
        await vi.waitFor(() => expect(subidos()).toEqual(antes));
    });
});

describe('/api/perfil', () => {
    it.each([['get', '/api/perfil'], ['put', '/api/perfil'], ['put', '/api/perfil/clave']])('%s %s responde 401 sin sesion', async (metodo, ruta) => {
        await request(app)[metodo](ruta).expect(401);
    });

    it('devuelve los datos propios sin la clave', async () => {
        expect((await (await ingresar()).get('/api/perfil').expect(200)).body).toEqual(PERFIL);
    });

    it('guarda solo los datos propios y su imagen', async () => {
        const agente = await ingresar();
        const respuesta = await agente.put('/api/perfil').field({ ...DATOS, id: '2', rol: '1' }).attach('img', Buffer.from('x'), 'yo.png').expect(200);
        unlinkSync(new URL(usuarios[0].avatar, CARPETA));
        expect(respuesta.body).toEqual({ ...DATOS, imagen: expect.stringMatching(/^\/img\/user\/user-\d+\.png$/) });
        expect(usuarios[0]).toMatchObject({ firstName: 'Ana', rol: '2' });
        expect(usuarios[1].firstName).toBe('Usuario2');
    });

    it('no permite usar el email de otra cuenta', async () => {
        await (await ingresar()).put('/api/perfil').field({ ...DATOS, email: 'u2@prueba.com' }).expect(409);
        expect(usuarios[0].email).toBe('u1@prueba.com');
    });

    it('cambia la clave solo si la actual es correcta', async () => {
        const agente = await ingresar();
        const datos = { passwordOld: 'Otra1234!', passwordNew: 'Nueva1234!', passwordConfirmation: 'Nueva1234!' };
        const { body } = await agente.put('/api/perfil/clave').send(datos).expect(400);
        expect(body.campos).toEqual({ passwordOld: 'La contraseña actual no es correcta' });
        await agente.put('/api/perfil/clave').send({ ...datos, passwordOld: CLAVE }).expect(200);
        await entrar(request(app)).expect(401);
        await entrar(request(app), { password: 'Nueva1234!' }).expect(200);
    });
});
