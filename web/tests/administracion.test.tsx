import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider } from 'react-redux';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Encabezado } from '../src/componentes/Encabezado';
import { Pantalla } from '../src/componentes/Pantalla';
import { crearTienda } from '../src/estado';
import type { DetalleCompra, DetalleProducto, Opciones, Sesion, Usuario } from '../src/tipos';

const asignar = vi.hoisted(() => vi.fn());
vi.mock('../src/navegacion', async (original) => ({ ...await original<typeof import('../src/navegacion')>(), irA: asignar }));

const ADMIN: Sesion = { usuario: { nombre: 'Ana', esAdmin: true }, cantidadCarrito: 0 };
const CLIENTE: Sesion = { usuario: { nombre: 'Eva', esAdmin: false }, cantidadCarrito: 0 };
const COMPRA: DetalleCompra = {
    id: 9, fecha: '2026-12-22T15:00:00.000Z', total: 2000, estado: 'pendiente', cantidad: 2, siguientes: ['preparado', 'cancelado'],
    cliente: { nombre: 'Eva Paz', email: 'eva@prueba.com', telefono: '' },
    productos: [{ id: 5, titulo: 'Casco', imagen: '/img/c.jpg', cantidad: 2, subtotal: 2000 }]
};
const PRODUCTO: DetalleProducto = {
    id: 5, titulo: 'Casco', imagen: '/img/c.jpg', precio: 1000, descuento: 0, precioFinal: 1000, disponible: true, stock: 4,
    descripcion: 'Un casco liviano y ventilado', especificaciones: 'Talle M', garantia: null, marca: 'Giro', marcaId: 7, categoria: { id: 1, nombre: 'Cascos' }
};
const OPCIONES: Opciones = { marcas: [{ id: 7, nombre: 'Giro' }], categorias: [{ id: 1, nombre: 'Cascos' }] };
const USUARIOS: Usuario[] = [{ id: 2, nombre: 'Eva Paz', email: 'eva@prueba.com', rol: 'cliente' }];

type Respuesta = [cuerpo: unknown, estado?: number];

function abrir(ruta: string, sesion: Sesion, respuestas: Record<string, Respuesta>) {
    const pedidos: [string, unknown][] = [];
    const todas: Record<string, Respuesta> = { 'GET /api/sesion': [sesion], ...respuestas };
    vi.stubGlobal('confirm', vi.fn(() => true));
    vi.stubGlobal('fetch', vi.fn(async (url: string, { method = 'GET', body }: RequestInit = {}) => {
        pedidos.push([`${method} ${url}`, body instanceof FormData ? Object.fromEntries(body) : body && JSON.parse(String(body))]);
        const [cuerpo, estado = 200] = todas[`${method} ${url}`] ?? [{ error: `Sin respuesta: ${method} ${url}` }, 500];
        return new Response(JSON.stringify(cuerpo), { status: estado });
    }));
    render(<Provider store={crearTienda()}><Encabezado /><Pantalla ruta={ruta} /></Provider>);
    return { pedidos, respuestas: todas, usuario: userEvent.setup() };
}

beforeEach(() => asignar.mockClear());

describe('compras', () => {
    it('el cliente ve su historial y filtra por estado', async () => {
        const propia = { ...COMPRA, cliente: undefined };
        const { usuario } = abrir('/catalogo/compras', CLIENTE, {
            'GET /api/compras': [{ compras: [propia] }], 'GET /api/compras?estado=cancelado': [{ compras: [] }]
        });
        const fila = (await screen.findByRole('link', { name: 'Compra #9' })).closest('li')!;
        expect(within(fila).getByText('Pendiente')).toBeInTheDocument();
        expect(within(fila).getByText('$2.000')).toBeInTheDocument();
        expect(await screen.findByRole('heading', { level: 1, name: 'Mis compras' })).toBeInTheDocument();
        await usuario.selectOptions(screen.getByLabelText('Filtrar por estado'), 'cancelado');
        expect(await screen.findByText('No hay compras para mostrar.')).toBeInTheDocument();
    });

    it('el cliente no puede cambiar el estado', async () => {
        abrir('/catalogo/compras/9', CLIENTE, { 'GET /api/compras/9': [{ ...COMPRA, cliente: undefined, siguientes: [] }] });
        expect(await screen.findByRole('link', { name: 'Casco' })).toHaveAttribute('href', '/catalogo/producto/5');
        expect(screen.queryByRole('button', { name: /Marcar|Cancelar/ })).not.toBeInTheDocument();
    });

    it('el administrador avanza el pedido y confirma antes de cancelar', async () => {
        const { pedidos, usuario } = abrir('/catalogo/compras/9', ADMIN, {
            'GET /api/compras/9': [COMPRA], 'PUT /api/compras/9/estado': [{ ...COMPRA, estado: 'preparado', siguientes: ['entregado', 'cancelado'] }]
        });
        await usuario.click(await screen.findByRole('button', { name: 'Marcar preparado' }));
        expect(await screen.findByText('Preparado')).toBeInTheDocument();
        vi.mocked(window.confirm).mockReturnValueOnce(false);
        await usuario.click(screen.getByRole('button', { name: 'Cancelar pedido' }));
        expect(pedidos.filter(([clave]) => clave.startsWith('PUT'))).toEqual([['PUT /api/compras/9/estado', { estado: 'preparado' }]]);
    });

    it('si el cambio se rechaza muestra el motivo y el estado real', async () => {
        const { respuestas, usuario } = abrir('/catalogo/compras/9', ADMIN, {
            'GET /api/compras/9': [COMPRA], 'PUT /api/compras/9/estado': [{ error: 'Un pedido cancelado no puede pasar a preparado' }, 409]
        });
        const boton = await screen.findByRole('button', { name: 'Marcar preparado' });
        respuestas['GET /api/compras/9'] = [{ ...COMPRA, estado: 'cancelado', siguientes: [] }];
        await usuario.click(boton);
        expect(await screen.findByText('Cancelado')).toBeInTheDocument();
        expect(screen.getByRole('alert')).toHaveTextContent('no puede pasar');
    });
});

it('cambia el rol de un usuario', async () => {
    const { usuario } = abrir('/catalogo/usuarios', ADMIN, {
        'GET /api/usuarios': [{ usuarios: USUARIOS }], 'PUT /api/usuarios/2/rol': [{ usuarios: [{ ...USUARIOS[0], rol: 'admin' }] }]
    });
    await usuario.click(await screen.findByRole('button', { name: 'Cambiar el rol de Eva Paz' }));
    expect(await screen.findByText('Administrador')).toBeInTheDocument();
});

describe('productos', () => {
    it('crea un producto y abre su detalle', async () => {
        const { pedidos, usuario } = abrir('/catalogo/producto-nuevo', ADMIN, {
            'GET /api/productos/opciones': [OPCIONES], 'POST /api/productos': [PRODUCTO, 201]
        });
        await usuario.type(await screen.findByLabelText('Nombre'), 'Casco');
        await usuario.type(screen.getByLabelText('Descripción'), PRODUCTO.descripcion);
        await usuario.selectOptions(screen.getByLabelText('Categoría'), 'Cascos');
        await usuario.selectOptions(screen.getByLabelText('Marca'), 'Giro');
        await usuario.type(screen.getByLabelText('Precio ($)'), '1000');
        await usuario.type(screen.getByLabelText('Stock'), '4');
        await usuario.type(screen.getByLabelText('Especificaciones'), 'Talle M');
        await usuario.upload(screen.getByLabelText('Foto'), new File(['x'], 'casco.png', { type: 'image/png' }));
        // jsdom no registra el archivo de upload() en la validacion de required
        fireEvent.submit(screen.getByRole('button', { name: 'Guardar producto' }).closest('form')!);
        await waitFor(() => expect(asignar).toHaveBeenCalledWith('/catalogo/producto/5'));
        expect(pedidos.at(-1)?.[1]).toMatchObject({ title: 'Casco', category: '1', brand: '7', price: '1000', stock: '4' });
    });

    it('edita con los datos actuales y señala el campo rechazado', async () => {
        const { usuario } = abrir('/catalogo/producto/5/editar', ADMIN, {
            'GET /api/productos/opciones': [OPCIONES], 'GET /api/productos/5': [PRODUCTO],
            'PUT /api/productos/5': [{ error: 'Repetido', campos: { title: 'Ya existe' } }, 409]
        });
        expect(await screen.findByLabelText('Marca')).toHaveDisplayValue('Giro');
        await usuario.click(screen.getByRole('button', { name: 'Guardar producto' }));
        await waitFor(() => expect(screen.getByLabelText('Nombre')).toHaveAccessibleDescription('Ya existe'));
        expect(asignar).not.toHaveBeenCalled();
    });

    it('explica por qué no se puede eliminar un producto con ventas', async () => {
        const { usuario } = abrir('/catalogo/producto/5', ADMIN, {
            'GET /api/productos/5': [PRODUCTO], 'DELETE /api/productos/5': [{ error: 'El producto tiene ventas' }, 409]
        });
        await usuario.click(await screen.findByRole('button', { name: 'Eliminar' }));
        expect(await screen.findByRole('alert')).toHaveTextContent('El producto tiene ventas');
        expect(asignar).not.toHaveBeenCalled();
    });
});
