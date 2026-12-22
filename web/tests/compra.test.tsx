import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider } from 'react-redux';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Encabezado } from '../src/componentes/Encabezado';
import { Pantalla } from '../src/componentes/Pantalla';
import { crearTienda } from '../src/estado';
import { irALogin } from '../src/navegacion';
import type { Carrito, DetalleProducto, Producto, Sesion } from '../src/tipos';

vi.mock('../src/navegacion', () => ({ irALogin: vi.fn() }));

const PRODUCTO: Producto = { id: 1, titulo: 'Casco', imagen: '/img/c.jpg', precio: 1000, descuento: 50, precioFinal: 500, disponible: true };
const DETALLE: DetalleProducto = {
    ...PRODUCTO, descripcion: 'Liviano', especificaciones: 'Talle M', garantia: 6, stock: 3, marca: 'Giro', marcaId: 4, categoria: { id: 1, nombre: 'Cascos' }
};
const CLIENTE: Sesion = { usuario: { nombre: 'Ana', esAdmin: false }, cantidadCarrito: 0 };
const VACIO: Carrito = { productos: [], cantidad: 0, total: 0 };
const conCascos = (cantidad: number): Carrito => ({
    productos: [{ id: 1, titulo: 'Casco', imagen: '/img/c.jpg', precioFinal: 500, stock: 3, cantidad, subtotal: 500 * cantidad }],
    cantidad, total: 500 * cantidad
});

type Respuesta = [cuerpo: unknown, estado?: number];

function abrir(ruta: string, respuestas: Record<string, Respuesta>, sesion = CLIENTE) {
    const pedidos: [string, unknown][] = [];
    const todas: Record<string, Respuesta> = { 'GET /api/sesion': [sesion], ...respuestas };
    vi.stubGlobal('fetch', vi.fn(async (url: string, { method = 'GET', body }: RequestInit = {}) => {
        const clave = `${method} ${url}`;
        if (method !== 'GET') {
            pedidos.push([clave, body ? JSON.parse(String(body)) : undefined]);
        }
        const [cuerpo, estado = 200] = todas[clave] ?? [{ error: `Sin respuesta para ${clave}` }, 500];
        return new Response(JSON.stringify(cuerpo), { status: estado });
    }));
    render(<Provider store={crearTienda()}><Encabezado /><Pantalla ruta={ruta} /></Provider>);
    return { pedidos, respuestas: todas, usuario: userEvent.setup() };
}

beforeEach(() => vi.mocked(irALogin).mockClear());

describe('detalle de producto', () => {
    it('muestra los datos, agrega la cantidad elegida y actualiza el contador', async () => {
        const { pedidos, usuario } = abrir('/catalogo/producto/1', { 'GET /api/productos/1': [DETALLE], 'POST /api/carrito': [conCascos(2)] });
        expect(await screen.findByRole('heading', { name: 'Casco' })).toBeInTheDocument();
        expect(screen.getByText('$500')).toBeInTheDocument();
        expect(screen.getByText('Garantía de 6 meses')).toBeInTheDocument();
        const cantidad = screen.getByLabelText('Cantidad');
        await usuario.clear(cantidad);
        await usuario.type(cantidad, '2');
        await usuario.click(screen.getByRole('button', { name: 'Agregar al carrito' }));
        expect(await screen.findByText(/Agregaste Casco/)).toBeInTheDocument();
        expect(pedidos).toEqual([['POST /api/carrito', { productoId: 1, cantidad: 2 }]]);
        expect(screen.getByRole('link', { name: 'Carrito, 2 productos' })).toHaveAttribute('href', '/catalogo/carrito');
    });

    it('sin sesión manda al login', async () => {
        const { usuario } = abrir('/catalogo/producto/1', { 'GET /api/productos/1': [DETALLE], 'POST /api/carrito': [{ error: 'Debes iniciar sesion' }, 401] });
        await usuario.click(await screen.findByRole('button', { name: 'Agregar al carrito' }));
        await waitFor(() => expect(irALogin).toHaveBeenCalledOnce());
    });

    it('sin stock no se puede comprar', async () => {
        abrir('/catalogo/producto/1', { 'GET /api/productos/1': [{ ...DETALLE, stock: 0, disponible: false }] });
        expect(await screen.findByText('Sin stock')).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Agregar al carrito' })).not.toBeInTheDocument();
    });

    it('el administrador edita en lugar de comprar', async () => {
        abrir('/catalogo/producto/1', { 'GET /api/productos/1': [DETALLE] }, { usuario: { nombre: 'Ana', esAdmin: true }, cantidadCarrito: 0 });
        expect(await screen.findByRole('link', { name: 'Editar' })).toHaveAttribute('href', '/catalogo/producto/1/editar');
        expect(screen.queryByRole('button', { name: 'Agregar al carrito' })).not.toBeInTheDocument();
    });

    it('avisa si el producto no existe', async () => {
        abrir('/catalogo/producto/9', { 'GET /api/productos/9': [{ error: 'Producto no encontrado' }, 404] });
        expect(await screen.findByRole('alert')).toHaveTextContent('Producto no encontrado');
    });
});

it('desde el catálogo se compra sin salir y se avisa si falta stock', async () => {
    const { respuestas, usuario } = abrir('/catalogo/', {
        'GET /api/productos': [{ productos: [PRODUCTO], marcas: [] }], 'POST /api/carrito': [conCascos(1)]
    });
    await usuario.click(await screen.findByRole('button', { name: 'Comprar Casco' }));
    expect(await screen.findByRole('link', { name: 'Ver carrito' })).toHaveAttribute('href', '/catalogo/carrito');
    respuestas['POST /api/carrito'] = [{ error: 'Stock insuficiente' }, 409];
    await usuario.click(screen.getByRole('button', { name: 'Comprar Casco' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Stock insuficiente');
});

describe('carrito', () => {
    it('cambia la cantidad y elimina', async () => {
        const { pedidos, usuario } = abrir('/catalogo/carrito', {
            'GET /api/carrito': [conCascos(1)], 'PUT /api/carrito/1': [conCascos(3)], 'DELETE /api/carrito/1': [VACIO]
        });
        const cantidad = await screen.findByLabelText('Cantidad de Casco');
        await usuario.clear(cantidad);
        await usuario.type(cantidad, '3');
        await usuario.click(screen.getByRole('button', { name: 'Actualizar Casco' }));
        await waitFor(() => expect(screen.getAllByText('$1.500')).toHaveLength(2));
        await usuario.click(screen.getByRole('button', { name: 'Eliminar Casco' }));
        expect(await screen.findByText(/El carrito está vacío/)).toBeInTheDocument();
        expect(pedidos).toEqual([['PUT /api/carrito/1', { cantidad: 3 }], ['DELETE /api/carrito/1', undefined]]);
        expect(screen.getByRole('link', { name: 'Carrito, 0 productos' })).toBeInTheDocument();
    });

    it('vacía solo si se confirma', async () => {
        const confirmar = vi.fn().mockReturnValueOnce(false).mockReturnValueOnce(true);
        vi.stubGlobal('confirm', confirmar);
        const { pedidos, usuario } = abrir('/catalogo/carrito', { 'GET /api/carrito': [conCascos(1)], 'DELETE /api/carrito': [VACIO] });
        const boton = await screen.findByRole('button', { name: 'Vaciar carrito' });
        await usuario.click(boton);
        expect(pedidos).toEqual([]);
        await usuario.click(boton);
        expect(await screen.findByText(/El carrito está vacío/)).toBeInTheDocument();
    });

    it('compra enviando el total visto y muestra la confirmación', async () => {
        const { pedidos, usuario } = abrir('/catalogo/carrito', { 'GET /api/carrito': [conCascos(2)], 'POST /api/compras': [{ id: 7, total: 1000 }, 201] });
        await usuario.click(await screen.findByRole('button', { name: 'Finalizar compra' }));
        expect(await screen.findByRole('link', { name: 'Ver compra #7' })).toHaveAttribute('href', '/catalogo/compras/7');
        expect(pedidos).toEqual([['POST /api/compras', { total: 1000 }]]);
        expect(screen.queryByRole('button', { name: 'Finalizar compra' })).not.toBeInTheDocument();
    });

    it('si la compra se rechaza muestra el motivo y recarga los datos', async () => {
        const { respuestas, usuario } = abrir('/catalogo/carrito', {
            'GET /api/carrito': [conCascos(2)], 'POST /api/compras': [{ error: 'El total del carrito cambio' }, 409]
        });
        const boton = await screen.findByRole('button', { name: 'Finalizar compra' });
        respuestas['GET /api/carrito'] = [{ ...conCascos(2), total: 1800 }];
        await usuario.click(boton);
        expect(await screen.findByText('$1.800')).toBeInTheDocument();
        expect(screen.getByRole('alert')).toHaveTextContent('El total del carrito cambio');
    });

    it('sin sesión manda al login', async () => {
        abrir('/catalogo/carrito', { 'GET /api/carrito': [{ error: 'Debes iniciar sesion' }, 401] });
        await waitFor(() => expect(irALogin).toHaveBeenCalledOnce());
    });
});
