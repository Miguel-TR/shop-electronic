import type { EstadoPedido } from './tipos';

export const CANTIDAD_MAXIMA = 255;

export const formatear = (precio: number) => `$${precio.toLocaleString('es-AR')}`;

export const formatearFecha = (fecha: string) => new Date(fecha).toLocaleDateString('es-AR');

export const NOMBRES_ESTADO: Record<EstadoPedido, string> = {
    pendiente: 'Pendiente', preparado: 'Preparado', entregado: 'Entregado', cancelado: 'Cancelado'
};

export const ESTADOS_PEDIDO = Object.keys(NOMBRES_ESTADO) as EstadoPedido[];
