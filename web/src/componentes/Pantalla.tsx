import type { ComponentType } from 'react';
import { Carrito } from './Carrito';
import { Catalogo } from './Catalogo';
import { DetalleProducto } from './DetalleProducto';
import { Login } from './Login';
import { MiPerfil } from './MiPerfil';
import { Registro } from './Registro';

const PANTALLAS: Record<string, ComponentType> = {
    '/catalogo/carrito': Carrito,
    '/catalogo/login': Login,
    '/catalogo/registro': Registro,
    '/catalogo/perfil': MiPerfil
};

interface Props {
    ruta: string;
}

export function Pantalla({ ruta }: Props) {
    const id = /^\/catalogo\/producto\/([^/]+)\/?$/.exec(ruta)?.[1];
    if (id) {
        return <DetalleProducto id={id} />;
    }
    const Elegida = PANTALLAS[ruta.replace(/\/$/, '')] ?? Catalogo;
    return <Elegida />;
}
