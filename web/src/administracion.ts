import { createAsyncThunk, isAnyOf, type AsyncThunk, type UnknownAction } from '@reduxjs/toolkit';
import { enviar, pedirConSesion } from './pedidos';
import type { DetalleCompra, DetalleProducto, Estado, EstadoPedido, Opciones, Rechazo, ResumenCompra, Rol, Usuario } from './tipos';

export const cargarCompras = createAsyncThunk('compras/cargar', (estado: EstadoPedido | '', { signal }) =>
    pedirConSesion<{ compras: ResumenCompra[] }>(`/api/compras${estado && `?estado=${estado}`}`, { signal }));

export const cargarCompra = createAsyncThunk('compra/cargar', (id: string, { signal }) =>
    pedirConSesion<DetalleCompra>(`/api/compras/${id}`, { signal }));

export const cargarUsuarios = createAsyncThunk('usuarios/cargar', (_: void, { signal }) =>
    pedirConSesion<{ usuarios: Usuario[] }>('/api/usuarios', { signal }));

export const cargarOpciones = createAsyncThunk('opciones/cargar', (_: void, { signal }) =>
    pedirConSesion<Opciones>('/api/productos/opciones', { signal }));

export const cambiarEstado = enviar('tareas/cambiarEstado', ({ id, estado }: { id: number; estado: EstadoPedido }) =>
    pedirConSesion<DetalleCompra>(`/api/compras/${id}/estado`, { metodo: 'PUT', cuerpo: { estado } }));

export const cambiarRol = enviar('tareas/cambiarRol', ({ id, rol }: { id: number; rol: Rol }) =>
    pedirConSesion<{ usuarios: Usuario[] }>(`/api/usuarios/${id}/rol`, { metodo: 'PUT', cuerpo: { rol } }));

export const guardarProducto = enviar('tareas/guardarProducto', ({ id, datos }: { id?: string; datos: FormData }) =>
    pedirConSesion<DetalleProducto>(`/api/productos${id ? `/${id}` : ''}`, { metodo: id ? 'PUT' : 'POST', cuerpo: datos }));

export const eliminarProducto = enviar('tareas/eliminarProducto', (id: number) =>
    pedirConSesion<{ ok: boolean }>(`/api/productos/${id}`, { metodo: 'DELETE' }));

interface Recurso<T> {
    datos: T | null;
    estado: Estado;
    error: string | null;
}

type Cumplida<T> = { match: (accion: UnknownAction) => accion is UnknownAction & { payload: T } };

function recurso<T, Dato>(cargar: AsyncThunk<T, Dato, object>, actualizar?: Cumplida<T>) {
    const inicial: Recurso<T> = { datos: null, estado: 'inactivo', error: null };
    return (actual: Recurso<T> = inicial, accion: UnknownAction): Recurso<T> => {
        if (cargar.pending.match(accion)) {
            return { ...actual, estado: 'cargando', error: null };
        }
        if (cargar.fulfilled.match(accion) || actualizar?.match(accion)) {
            return { datos: accion.payload as T, estado: 'listo', error: null };
        }
        if (cargar.rejected.match(accion) && !accion.meta.aborted) {
            return { ...actual, estado: 'error', error: accion.error.message ?? 'No pudimos cargar los datos' };
        }
        return actual;
    };
}

export const compras = recurso(cargarCompras);
export const compra = recurso(cargarCompra, cambiarEstado.fulfilled);
export const usuarios = recurso(cargarUsuarios, cambiarRol.fulfilled);
export const opciones = recurso(cargarOpciones);

interface EstadoTareas {
    enviando: boolean;
    completada: string | null;
    rechazo: Rechazo | null;
}

const iniciada = isAnyOf(cambiarEstado.pending, cambiarRol.pending, guardarProducto.pending, eliminarProducto.pending);
const cumplida = isAnyOf(cambiarEstado.fulfilled, cambiarRol.fulfilled, guardarProducto.fulfilled, eliminarProducto.fulfilled);
const rechazada = isAnyOf(cambiarEstado.rejected, cambiarRol.rejected, guardarProducto.rejected, eliminarProducto.rejected);

const SIN_TAREAS: EstadoTareas = { enviando: false, completada: null, rechazo: null };

export function tareas(actual: EstadoTareas = SIN_TAREAS, accion: UnknownAction): EstadoTareas {
    if (iniciada(accion)) {
        return { ...SIN_TAREAS, enviando: true };
    }
    if (cumplida(accion)) {
        return { ...SIN_TAREAS, completada: accion.type };
    }
    if (rechazada(accion)) {
        return { ...SIN_TAREAS, rechazo: accion.payload ?? { mensaje: 'No pudimos completar el pedido', campos: {} } };
    }
    return actual;
}
