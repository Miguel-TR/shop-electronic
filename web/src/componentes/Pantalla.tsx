import type { ComponentType } from 'react';
import { Carrito } from './Carrito';
import { Catalogo } from './Catalogo';
import { Contacto } from './Contacto';
import { Creditos } from './Creditos';
import { DetalleProducto } from './DetalleProducto';
import { Compra } from './Compra';
import { Compras } from './Compras';
import { FormularioProducto } from './FormularioProducto';
import { Login } from './Login';
import { MiPerfil } from './MiPerfil';
import { Nosotros } from './Nosotros';
import { Registro } from './Registro';
import { Usuarios } from './Usuarios';

const PANTALLAS: Record<string, ComponentType> = {
    '/catalogo/carrito': Carrito,
    '/catalogo/login': Login,
    '/catalogo/registro': Registro,
    '/catalogo/perfil': MiPerfil,
    '/catalogo/compras': Compras,
    '/catalogo/usuarios': Usuarios,
    '/catalogo/nosotros': Nosotros,
    '/catalogo/contacto': Contacto,
    '/catalogo/creditos': Creditos,
    '/catalogo/producto-nuevo': FormularioProducto
};

interface Props {
    ruta: string;
}

export function Pantalla({ ruta }: Props) {
    const [, seccion, id, accion] = /^\/catalogo\/(producto|compras)\/([^/]+)(?:\/(editar))?\/?$/.exec(ruta) ?? [];
    if (seccion === 'compras') {
        return <Compra id={id} />;
    }
    if (seccion === 'producto') {
        return accion ? <FormularioProducto id={id} /> : <DetalleProducto id={id} />;
    }
    const Elegida = PANTALLAS[ruta.replace(/\/$/, '')] ?? Catalogo;
    return <Elegida />;
}
