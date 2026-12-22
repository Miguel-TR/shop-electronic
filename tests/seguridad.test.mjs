import { createRequire } from 'node:module';
import request from 'supertest';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

const require = createRequire(import.meta.url);
const { hashSync } = require('bcryptjs');
const db = require('../src/database/models');
const app = require('../src/app');
const { registrarIntento, olvidarIntentos } = require('../src/services/intentos');

const CLAVE = 'Actual123!';
const NUEVA = 'Nueva1234!';
const HASH = hashSync(CLAVE, 4);
const MINUTO = 60 * 1000;
let usuario;
let ip = 0;

const entrar = (agente, datos = {}) => agente.post('/api/sesion').send({ email: usuario.email, password: CLAVE, ...datos });
const recordado = async () => {
    const agente = request.agent(app);
    const { headers } = await entrar(agente, { recordarme: true }).expect(200);
    return { agente, cookie: headers['set-cookie'].find((c) => c.startsWith('user=')).split(';')[0] };
};
const conCookie = async (cookie) => (await request(app).get('/api/sesion').set('Cookie', cookie)).body.usuario;
const adelantar = (ms) => {
    const ahora = Date.now();
    vi.spyOn(Date, 'now').mockReturnValue(ahora + ms);
};

beforeAll(() => {
    vi.spyOn(db.User, 'findOne').mockImplementation(async ({ where }) => (where.email === usuario.email ? usuario : null));
    vi.spyOn(db.User, 'findByPk').mockImplementation(async (id) => (Number(id) === usuario.id ? usuario : null));
    vi.spyOn(db.User, 'update').mockImplementation(async (datos) => {
        usuario = { ...usuario, ...datos };
        return [1];
    });
});

beforeEach(() => {
    ip += 1;
    usuario = {
        id: 1, rol: '2', firstName: 'Ana', lastName: 'Lopez', phone: '12345678', email: `ana${ip}@prueba.com`,
        password_user: HASH, avatar: 'default-image.png'
    };
});

afterEach(() => {
    if (vi.isMockFunction(Date.now)) {
        Date.now.mockRestore();
    }
});

afterAll(() => vi.restoreAllMocks());

describe('recordarme', () => {
    it('inicia la sesion hasta que vence', async () => {
        const { cookie } = await recordado();
        expect(await conCookie(cookie)).toEqual({ nombre: 'Ana', esAdmin: false });
        adelantar(7 * 24 * 60 * MINUTO + 1);
        expect(await conCookie(cookie)).toBeNull();
    });

    it('no acepta una cookie alterada ni del formato anterior', async () => {
        const { cookie } = await recordado();
        expect(await conCookie(cookie.replace('s%3A1.', 's%3A2.'))).toBeNull();
        expect(await conCookie(`user=${usuario.email}`)).toBeNull();
    });
});

describe.each([
    ['la API', (agente, datos) => agente.put('/api/perfil/clave').send(datos).expect(200)],
    ['la pantalla EJS', (agente, datos) => agente.put('/editUserPass/').type('form').send(datos).expect(302)]
])('cambiar la clave desde %s', (_origen, cambiar) => {
    it('cierra los demas dispositivos y conserva el actual', async () => {
        const actual = await recordado();
        const otro = await recordado();
        const respuesta = await cambiar(actual.agente, { passwordOld: CLAVE, passwordNew: NUEVA, passwordConfirmation: NUEVA });
        await otro.agente.get('/api/perfil').expect(401);
        expect(await conCookie(otro.cookie)).toBeNull();
        await actual.agente.get('/api/perfil').expect(200);
        expect(await conCookie(respuesta.headers['set-cookie'].find((c) => c.startsWith('user=')).split(';')[0])).not.toBeNull();
    });
});

describe('limite de intentos', () => {
    const fallar = async (veces) => {
        for (let i = 0; i < veces; i += 1) {
            await entrar(request(app), { password: 'Mala1234!' }).expect(401);
        }
    };

    it('bloquea al sexto intento, tambien con la clave correcta y en EJS, y se libera a los 15 minutos', async () => {
        await fallar(5);
        const { body, headers } = await entrar(request(app)).expect(429);
        expect(body).toEqual({ error: expect.stringContaining('15 minutos') });
        expect(Number(headers['retry-after'])).toBeGreaterThan(0);
        const ejs = await request(app).post('/login').type('form').send({ email: usuario.email.toUpperCase(), password: CLAVE }).expect(429);
        expect(ejs.text).toContain('Demasiados intentos');
        adelantar(15 * MINUTO + 1);
        await entrar(request(app)).expect(200);
    });

    it('ingresar bien reinicia la cuenta y no afecta a otros usuarios', async () => {
        await fallar(4);
        await entrar(request(app)).expect(200);
        await fallar(5);
        usuario = { ...usuario, email: `otra${ip}@prueba.com` };
        await entrar(request(app)).expect(200);
    });

    it('no se evade con pedidos simultaneos', async () => {
        const respuestas = await Promise.all(Array.from({ length: 10 }, () => entrar(request(app), { password: 'Mala1234!' })));
        expect(respuestas.filter(({ status }) => status === 401)).toHaveLength(5);
    });

    it('limita a 30 fallos por IP aunque cambie el email', () => {
        for (let i = 0; i < 30; i += 1) {
            expect(registrarIntento('10.0.0.1', `u${i}@prueba.com`)).toBe(0);
        }
        expect(registrarIntento('10.0.0.1', 'otro@prueba.com')).toBeGreaterThan(0);
        expect(registrarIntento('10.0.0.2', 'otro@prueba.com')).toBe(0);
        olvidarIntentos('10.0.0.1', 'u1@prueba.com');
        expect(registrarIntento('10.0.0.1', 'otro@prueba.com')).toBe(0);
    });
});
