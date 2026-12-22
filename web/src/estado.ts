import { configureStore, createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { useDispatch, useSelector } from 'react-redux';
import { pedir } from './api';
import { escribirParametros, leerParametros } from './filtros';
import type { Estado, Filtros, RespuestaCatalogo, Sesion } from './tipos';

export const cargarCatalogo = createAsyncThunk('catalogo/cargar', (filtros: Filtros, { signal }) =>
    pedir<RespuestaCatalogo>(`/api/productos${escribirParametros(filtros)}`, signal));

export const cargarSesion = createAsyncThunk('sesion/cargar', (_: void, { signal }) =>
    pedir<Sesion>('/api/sesion', signal));

interface EstadoCatalogo extends RespuestaCatalogo {
    filtros: Filtros;
    estado: Estado;
    error: string | null;
}

const catalogo = createSlice({
    name: 'catalogo',
    initialState: (): EstadoCatalogo => ({
        filtros: leerParametros(window.location.search), productos: [], marcas: [], estado: 'inactivo', error: null
    }),
    reducers: {
        filtrosCambiados: (estado, { payload }: PayloadAction<Filtros>) => {
            estado.filtros = payload;
        }
    },
    extraReducers: (constructor) => constructor
        .addCase(cargarCatalogo.pending, (estado) => {
            estado.estado = 'cargando';
            estado.error = null;
        })
        .addCase(cargarCatalogo.fulfilled, (estado, { payload }) => {
            Object.assign(estado, payload, { estado: 'listo' });
        })
        .addCase(cargarCatalogo.rejected, (estado, { error, meta }) => {
            // un pedido cancelado ya fue reemplazado por otro mas nuevo
            if (!meta.aborted) {
                estado.estado = 'error';
                estado.error = error.message ?? 'No pudimos cargar los productos';
            }
        })
});

interface EstadoSesion extends Sesion {
    estado: Estado;
}

const sesion = createSlice({
    name: 'sesion',
    initialState: { usuario: null, cantidadCarrito: 0, estado: 'inactivo' } as EstadoSesion,
    reducers: {},
    extraReducers: (constructor) => constructor
        .addCase(cargarSesion.pending, (estado) => {
            estado.estado = 'cargando';
        })
        .addCase(cargarSesion.fulfilled, (_, { payload }) => ({ ...payload, estado: 'listo' }))
        .addCase(cargarSesion.rejected, (estado, { meta }) => {
            if (!meta.aborted) {
                estado.estado = 'error';
            }
        })
});

export const { filtrosCambiados } = catalogo.actions;

export const crearTienda = () => configureStore({ reducer: { catalogo: catalogo.reducer, sesion: sesion.reducer } });

type Tienda = ReturnType<typeof crearTienda>;
export const useDespacho = useDispatch.withTypes<Tienda['dispatch']>();
export const useSelectorTienda = useSelector.withTypes<ReturnType<Tienda['getState']>>();
