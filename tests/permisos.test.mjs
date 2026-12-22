import { readdirSync } from 'node:fs';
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

describe('edicion del perfil', () => {
    const carpeta = new URL('../public/img/user/', import.meta.url);
    const editar = (agente, datos = {}) => agente.put('/editUser/')
        .field({ nombre: 'Ana', apellido: 'Lopez', telefono: '3885000111', email: 'u2@prueba.com', ...datos });

    it('guarda los datos validos conservando el email propio', async () => {
        await editar(await ingresar(2), { nombre: '  Ana  ' }).expect(302);
        expect(usuarios[1]).toMatchObject({ firstName: 'Ana', lastName: 'Lopez', phone: '3885000111', email: 'u2@prueba.com' });
    });

    it.each([
        ['nombre vacio', { nombre: '   ' }, 'Debes ingresar tu nombre'],
        ['apellido largo', { apellido: 'x'.repeat(51) }, 'entre 2 y 50 caracteres'],
        ['email invalido', { email: 'no-es-email' }, 'correo electrónico válido'],
        ['email de otro usuario', { email: 'u1@prueba.com' }, 'ya está registrado'],
        ['telefono con letras', { telefono: '12345abc' }, 'entre 8 y 10 dígitos']
    ])('rechaza %s', async (_caso, datos, mensaje) => {
        const respuesta = await editar(await ingresar(2), datos).expect(400);
        expect(respuesta.text).toContain(mensaje);
        expect(usuarios[1].firstName).toBe('Usuario2');
    });

    it('rechaza un archivo que no es imagen y no lo deja publicado', async () => {
        const antes = readdirSync(carpeta);
        const respuesta = await editar(await ingresar(2)).attach('img', Buffer.from('<script></script>'), 'x.html').expect(400);
        expect(respuesta.text).toContain('La imagen debe ser un archivo válido');
        await vi.waitFor(() => expect(readdirSync(carpeta)).toEqual(antes));
    });

    it('olvida la cookie de recordarme si cambia el email', async () => {
        const respuesta = await editar(await ingresar(2), { email: 'nuevo@prueba.com' }).expect(302);
        expect(respuesta.headers['set-cookie'].join()).toContain('user=;');
    });
});

describe('acceso del dashboard', () => {
    it('solo autoriza su origen, con credenciales', async () => {
        const respuesta = await (await ingresar(1)).get('/api/users').set('Origin', 'http://otro-sitio.com').expect(200);
        expect(respuesta.headers['access-control-allow-origin']).toBe(process.env.DASHBOARD_URL || 'http://localhost:5173');
        expect(respuesta.headers['access-control-allow-credentials']).toBe('true');
    });

    it('las paginas de la tienda no habilitan otros origenes', async () => {
        const respuesta = await request(app).get('/login').set('Origin', 'http://localhost:5173');
        expect(respuesta.headers['access-control-allow-origin']).toBeUndefined();
    });
});

describe('detalle de compra', () => {
    it('responde 404 si la compra es de otro usuario', async () => {
        db.Purchase.findByPk.mockResolvedValueOnce({ id: 9, id_user: 3, total: '100', products: [] });
        await (await ingresar(2)).get('/carrito/9').expect(404);
    });
});

describe('formulario de productos', () => {
    beforeEach(() => {
        vi.spyOn(db.Brand, 'findAll').mockResolvedValue([{ id: 7, name: 'Marca nueva' }]);
        vi.spyOn(db.Category, 'findAll').mockResolvedValue([{ id: 1, name: 'Cascos' }]);
    });

    it('lista las marcas y categorias de la base', async () => {
        const { text } = await (await ingresar(1)).get('/products/create').expect(200);
        expect(text).toMatch(/<option value="7"\s*>Marca nueva</);
        expect(text).toMatch(/<option value="1"\s*>Cascos</);
    });

    it('conserva lo elegido cuando hay errores', async () => {
        const { text } = await (await ingresar(1)).post('/products/create').field({ title: 'x', brand: '7' }).expect(422);
        expect(text).toContain('<option value="7" selected>Marca nueva</option>');
        expect(text).toContain('El titulo debe tener al menos 5 caracteres');
    });
});
