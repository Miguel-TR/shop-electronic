import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider } from 'react-redux';
import { describe, expect, it, vi } from 'vitest';
import { Catalogo } from '../src/componentes/Catalogo';
import { Encabezado } from '../src/componentes/Encabezado';
import { crearTienda } from '../src/estado';
import type { RespuestaCatalogo, Sesion } from '../src/tipos';

const CATALOGO: RespuestaCatalogo = {
    productos: [
        { id: 27, titulo: 'Monitor', imagen: '/img/m.jpg', precio: 800000, descuento: 15, precioFinal: 680000, disponible: true },
        { id: 31, titulo: 'Auriculares', imagen: '/img/a.jpg', precio: 45000, descuento: 0, precioFinal: 45000, disponible: false }
    ],
    marcas: [{ id: 2, nombre: 'LG', cantidad: 1 }, { id: 3, nombre: 'HYPERX', cantidad: 1 }]
};
const INVITADO: Sesion = { usuario: null, cantidadCarrito: 0 };

const responder = (cuerpo: unknown, status = 200) => new Response(JSON.stringify(cuerpo), { status });

function abrir({ ruta = '/catalogo/', sesion = INVITADO, catalogo = () => responder(CATALOGO) } = {}) {
    window.history.replaceState(null, '', ruta);
    const pedidos: string[] = [];
    vi.stubGlobal('fetch', vi.fn(async (url: string) => {
        if (url === '/api/sesion') {
            return responder(sesion);
        }
        pedidos.push(url);
        return catalogo();
    }));
    render(<Provider store={crearTienda()}><Encabezado /><Catalogo /></Provider>);
    return pedidos;
}

describe('catálogo', () => {
    it('muestra precio final, descuento y compra solo si hay stock', async () => {
        abrir();
        const monitor = (await screen.findByRole('heading', { name: 'Monitor' })).closest('article')!;
        expect(within(monitor).getByText('$680.000')).toBeInTheDocument();
        expect(within(monitor).getByText('15% off')).toBeInTheDocument();
        expect(within(monitor).getByRole('button', { name: 'Comprar Monitor' })).toBeEnabled();
        expect(within(monitor).getByRole('link', { name: 'Monitor' })).toHaveAttribute('href', '/catalogo/producto/27');
        expect(screen.getByText('Sin stock')).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Comprar Auriculares' })).not.toBeInTheDocument();
    });

    it('pide los filtros de la URL y muestra el título de la categoría', async () => {
        const pedidos = abrir({ ruta: '/catalogo/?categoria=4&marca=2&orden=nombre' });
        expect(await screen.findByRole('checkbox', { name: /LG/ })).toBeChecked();
        expect(screen.getByRole('heading', { level: 1, name: 'Bolsos' })).toBeInTheDocument();
        expect(pedidos).toEqual(['/api/productos?categoria=4&marca=2&orden=nombre']);
    });

    it('filtra por marca y precio, y el botón atrás recupera los filtros', async () => {
        const usuario = userEvent.setup();
        const pedidos = abrir();
        await usuario.click(await screen.findByRole('checkbox', { name: /LG/ }));
        await usuario.type(screen.getByLabelText('Desde'), '500');
        await usuario.click(screen.getByRole('button', { name: 'Aplicar' }));
        await waitFor(() => expect(pedidos.at(-1)).toBe('/api/productos?desde=500&marca=2'));
        expect(window.location.search).toBe('?desde=500&marca=2');

        window.history.back();
        await waitFor(() => expect(pedidos.at(-1)).toBe('/api/productos?marca=2'));
        expect(screen.getByLabelText('Desde')).toHaveValue(null);
    });

    it('anuncia el error del servidor y permite reintentar', async () => {
        let falla = true;
        abrir({ catalogo: () => (falla ? responder({ error: 'La marca no es valida' }, 400) : responder(CATALOGO)) });
        expect(await screen.findByRole('alert')).toHaveTextContent('La marca no es valida');
        falla = false;
        await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
        expect(await screen.findByRole('heading', { name: 'Monitor' })).toBeInTheDocument();
        expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });

    it('avisa si no hay resultados', async () => {
        abrir({ catalogo: () => responder({ productos: [], marcas: [] }) });
        expect(await screen.findByText('No encontramos productos.')).toBeInTheDocument();
    });

    it('un administrador ve su menú y no puede comprar', async () => {
        abrir({ sesion: { usuario: { nombre: 'Ana', esAdmin: true }, cantidadCarrito: 0 } });
        await screen.findByRole('heading', { name: 'Monitor' });
        await waitFor(() => expect(screen.queryByRole('button', { name: /^Comprar/ })).not.toBeInTheDocument());
        expect(screen.getAllByRole('link', { name: 'Usuarios' })[0]).toHaveAttribute('href', '/catalogo/usuarios');
        expect(screen.queryByRole('link', { name: /Carrito/ })).not.toBeInTheDocument();
    });
});
