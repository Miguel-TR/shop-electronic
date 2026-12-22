import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider } from 'react-redux';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Encabezado } from '../src/componentes/Encabezado';
import { Pantalla } from '../src/componentes/Pantalla';
import { crearTienda } from '../src/estado';
import { leerVolver } from '../src/navegacion';
import type { Perfil, Sesion } from '../src/tipos';

const asignar = vi.hoisted(() => vi.fn());
vi.mock('../src/navegacion', async (original) => ({ ...await original<typeof import('../src/navegacion')>(), irA: asignar }));

const INVITADO: Sesion = { usuario: null, cantidadCarrito: 0 };
const CLIENTE: Sesion = { usuario: { nombre: 'Ana', esAdmin: false }, cantidadCarrito: 0 };
const PERFIL: Perfil = { nombre: 'Ana', apellido: 'Lopez', telefono: '3885000111', email: 'ana@prueba.com', imagen: '/img/user/a.png' };

type Respuesta = [cuerpo: unknown, estado?: number];

function abrir(ruta: string, sesion: Sesion, respuestas: Record<string, Respuesta> = {}) {
    window.history.replaceState(null, '', ruta);
    const pedidos: [string, unknown][] = [];
    vi.stubGlobal('fetch', vi.fn(async (url: string, { method = 'GET', body }: RequestInit = {}) => {
        const clave = `${method} ${url}`;
        if (method !== 'GET') {
            pedidos.push([clave, body instanceof FormData ? Object.fromEntries(body) : body && JSON.parse(String(body))]);
        }
        const [cuerpo, estado = 200] = { 'GET /api/sesion': [sesion] as Respuesta, ...respuestas }[clave] ?? [{ error: clave }, 500];
        return new Response(JSON.stringify(cuerpo), { status: estado });
    }));
    render(<Provider store={crearTienda()}><Encabezado /><Pantalla ruta={window.location.pathname} /></Provider>);
    return { pedidos, usuario: userEvent.setup() };
}

const completar = async (usuario: ReturnType<typeof userEvent.setup>, datos: Record<string, string>) => {
    for (const [etiqueta, valor] of Object.entries(datos)) {
        const campo = screen.getByLabelText(etiqueta);
        await usuario.clear(campo);
        await usuario.type(campo, valor);
    }
};

beforeEach(() => asignar.mockClear());

it.each([
    ['?volver=/catalogo/carrito', '/catalogo/carrito'], ['?volver=https://otro.com', '/catalogo/'],
    ['?volver=javascript:alert(1)', '/catalogo/'], ['', '/catalogo/']
])('leerVolver(%s) devuelve %s', (busqueda, destino) => expect(leerVolver(busqueda)).toBe(destino));

describe('login', () => {
    const CREDENCIALES = { Email: 'ana@prueba.com', Contraseña: 'Actual123!' };

    it('ingresa y vuelve a la pantalla pedida', async () => {
        const { pedidos, usuario } = abrir('/catalogo/login?volver=%2Fcatalogo%2Fcarrito', INVITADO, { 'POST /api/sesion': [CLIENTE] });
        await completar(usuario, CREDENCIALES);
        await usuario.click(screen.getByLabelText(/Recordarme/));
        await usuario.click(screen.getByRole('button', { name: 'Ingresar' }));
        await waitFor(() => expect(asignar).toHaveBeenCalledWith('/catalogo/carrito'));
        expect(pedidos).toEqual([['POST /api/sesion', { email: 'ana@prueba.com', password: 'Actual123!', recordarme: true }]]);
    });

    it('muestra el error y no navega', async () => {
        const { usuario } = abrir('/catalogo/login', INVITADO, { 'POST /api/sesion': [{ error: 'Datos incorrectos' }, 401] });
        await completar(usuario, CREDENCIALES);
        await usuario.click(screen.getByRole('button', { name: 'Ingresar' }));
        expect(await screen.findByRole('alert')).toHaveTextContent('Datos incorrectos');
        expect(asignar).not.toHaveBeenCalled();
    });

    it('con la sesión iniciada sigue de largo', async () => {
        abrir('/catalogo/login', CLIENTE);
        await waitFor(() => expect(asignar).toHaveBeenCalledWith('/catalogo/'));
    });
});

describe('registro', () => {
    const DATOS = {
        Nombre: 'Ana', Apellido: 'Lopez', Email: 'ana@prueba.com', Teléfono: '3885000111', Contraseña: 'Nueva1234!', 'Repetí la contraseña': 'Nueva1234!'
    };

    it('crea la cuenta y lleva al login conservando el destino', async () => {
        const { pedidos, usuario } = abrir('/catalogo/registro?volver=/catalogo/carrito', INVITADO, { 'POST /api/usuarios': [{ email: 'ana@prueba.com' }, 201] });
        await completar(usuario, DATOS);
        await usuario.click(screen.getByRole('button', { name: 'Crear cuenta' }));
        await waitFor(() => expect(asignar).toHaveBeenCalledWith('/catalogo/login?registrado=1&volver=%2Fcatalogo%2Fcarrito'));
        expect(pedidos[0][1]).toMatchObject({ nombre: 'Ana', telefono: '3885000111', passwordConfirmation: 'Nueva1234!' });
    });

    it('señala el campo rechazado y conserva lo escrito', async () => {
        const { usuario } = abrir('/catalogo/registro', INVITADO, {
            'POST /api/usuarios': [{ error: 'Ya registrado', campos: { email: 'Este email ya existe' } }, 409]
        });
        await completar(usuario, DATOS);
        await usuario.click(screen.getByRole('button', { name: 'Crear cuenta' }));
        await waitFor(() => expect(screen.getByLabelText('Email')).toHaveAccessibleDescription('Este email ya existe'));
        expect(screen.getByLabelText('Email')).toBeInvalid();
        expect(screen.getByLabelText('Nombre')).toHaveValue('Ana');
    });
});

describe('mi cuenta', () => {
    it('guarda los datos y actualiza el nombre del encabezado', async () => {
        const { usuario } = abrir('/catalogo/perfil', CLIENTE, { 'GET /api/perfil': [PERFIL], 'PUT /api/perfil': [{ ...PERFIL, nombre: 'Eva' }] });
        expect(await screen.findByLabelText('Email')).toHaveValue('ana@prueba.com');
        await completar(usuario, { Nombre: 'Eva' });
        await usuario.click(screen.getByRole('button', { name: 'Guardar datos' }));
        expect(await screen.findByText('Guardamos tus datos.')).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Mi cuenta' })).toHaveTextContent('Eva');
    });

    it('cambia la contraseña solo si el servidor la acepta', async () => {
        const respuestas: Record<string, Respuesta> = {
            'GET /api/perfil': [PERFIL], 'PUT /api/perfil/clave': [{ error: 'Revisa los datos', campos: { passwordOld: 'No es correcta' } }, 400]
        };
        const { usuario } = abrir('/catalogo/perfil', CLIENTE, respuestas);
        await screen.findByLabelText('Contraseña actual');
        await completar(usuario, { 'Contraseña actual': 'Mala1234!', 'Contraseña nueva': 'Nueva1234!', 'Repetí la contraseña': 'Nueva1234!' });
        const boton = screen.getByRole('button', { name: 'Cambiar contraseña' });
        await usuario.click(boton);
        await waitFor(() => expect(screen.getByLabelText('Contraseña actual')).toHaveAccessibleDescription('No es correcta'));
    });

    it('cierra la sesión y vuelve al catálogo', async () => {
        const { usuario } = abrir('/catalogo/perfil', CLIENTE, { 'GET /api/perfil': [PERFIL], 'DELETE /api/sesion': [INVITADO] });
        await usuario.click(await screen.findByRole('button', { name: 'Cerrar sesión' }));
        await waitFor(() => expect(asignar).toHaveBeenCalledWith('/catalogo/'));
        expect(screen.getByRole('link', { name: 'Ingresar' })).toHaveAttribute('href', '/catalogo/login');
    });
});
