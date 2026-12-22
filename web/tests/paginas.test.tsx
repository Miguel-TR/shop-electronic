import { render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { beforeEach, expect, it, vi } from 'vitest';
import { Pantalla } from '../src/componentes/Pantalla';
import { Pie } from '../src/componentes/Pie';
import { crearTienda } from '../src/estado';

const abrir = (ruta: string) => {
    window.history.replaceState(null, '', ruta);
    render(<Provider store={crearTienda()}><Pantalla ruta={window.location.pathname} /><Pie /></Provider>);
};

beforeEach(() => vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ productos: [], marcas: [] })))));

it('los enlaces del pie llevan a pantallas que existen', () => {
    abrir('/catalogo/nosotros');
    expect(screen.getByRole('heading', { level: 1, name: 'Sobre nosotros' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Contacto' })).toHaveAttribute('href', '/catalogo/contacto');
    expect(screen.getByRole('link', { name: 'Créditos de las fotos' })).toHaveAttribute('href', '/catalogo/creditos');
});

it('los créditos enlazan cada foto y su licencia', () => {
    abrir('/catalogo/creditos');
    expect(screen.getByRole('link', { name: 'Jersey' })).toHaveAttribute('href', expect.stringContaining('commons.wikimedia.org'));
    expect(screen.getAllByRole('link', { name: 'CC0' })[0]).toHaveAttribute('href', expect.stringContaining('creativecommons.org'));
});

it('el contacto pide todos los datos antes de enviar', () => {
    abrir('/catalogo/contacto');
    ['Nombre', 'Email', 'Tema', 'Mensaje'].forEach((etiqueta) => expect(screen.getByLabelText(etiqueta)).toBeRequired());
});

it('la portada aparece solo sin filtros', async () => {
    abrir('/catalogo/');
    expect(await screen.findByRole('heading', { name: 'Pedaleá más lejos' })).toBeInTheDocument();
});

it('con una categoría no hay portada', async () => {
    abrir('/catalogo/?categoria=1');
    expect(await screen.findByRole('heading', { level: 1, name: 'Cascos' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: /Pedaleá/ })).not.toBeInTheDocument();
});
