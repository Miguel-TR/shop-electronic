import { configureStore, createAsyncThunk, createSlice, isAnyOf, type PayloadAction } from '@reduxjs/toolkit';
import { useDispatch, useSelector } from 'react-redux';
import { ErrorApi, pedir } from './api';
import { escribirParametros, leerParametros } from './filtros';
import { irALogin } from './navegacion';
import type { Carrito, Compra, DetalleProducto, Estado, Filtros, Ingreso, Perfil, Rechazo, RespuestaCatalogo, Sesion } from './tipos';

export const cargarCatalogo = createAsyncThunk('catalogo/cargar', (filtros: Filtros, { signal }) =>
    pedir<RespuestaCatalogo>(`/api/productos${escribirParametros(filtros)}`, { signal }));

export const cargarSesion = createAsyncThunk('sesion/cargar', (_: void, { signal }) =>
    pedir<Sesion>('/api/sesion', { signal }));

export const cargarDetalle = createAsyncThunk('detalle/cargar', (id: string, { signal }) =>
    pedir<DetalleProducto>(`/api/productos/${id}`, { signal }));

async function pedirConSesion<T>(...parametros: Parameters<typeof pedir>): Promise<T> {
    try {
        return await pedir<T>(...parametros);
    } catch (error) {
        if (error instanceof ErrorApi && error.code === '401') {
            irALogin();
        }
        throw error;
    }
}

export const cargarCarrito = createAsyncThunk('carrito/cargar', (_: void, { signal }) =>
    pedirConSesion<Carrito>('/api/carrito', { signal }));

export const agregarAlCarrito = createAsyncThunk('carrito/agregar', (cuerpo: { productoId: number; cantidad: number }) =>
    pedirConSesion<Carrito>('/api/carrito', { metodo: 'POST', cuerpo }));

export const cambiarCantidad = createAsyncThunk('carrito/cambiar', ({ id, cantidad }: { id: number; cantidad: number }) =>
    pedirConSesion<Carrito>(`/api/carrito/${id}`, { metodo: 'PUT', cuerpo: { cantidad } }));

export const quitarDelCarrito = createAsyncThunk('carrito/quitar', (id: number) =>
    pedirConSesion<Carrito>(`/api/carrito/${id}`, { metodo: 'DELETE' }));

export const vaciarCarrito = createAsyncThunk('carrito/vaciar', () =>
    pedirConSesion<Carrito>('/api/carrito', { metodo: 'DELETE' }));

export const comprar = createAsyncThunk('carrito/comprar', (total: number) =>
    pedirConSesion<Compra>('/api/compras', { metodo: 'POST', cuerpo: { total } }));

const enviar = <Respuesta, Dato>(tipo: string, pedido: (dato: Dato) => Promise<Respuesta>) =>
    createAsyncThunk<Respuesta, Dato, { rejectValue: Rechazo }>(tipo, async (dato, { rejectWithValue }) => {
        try {
            return await pedido(dato);
        } catch (error) {
            const mensaje = error instanceof Error ? error.message : 'No pudimos conectarnos con la tienda';
            return rejectWithValue({ mensaje, campos: error instanceof ErrorApi ? error.campos : {} });
        }
    });

export const ingresar = enviar('cuenta/ingresar', (cuerpo: Ingreso) => pedir<Sesion>('/api/sesion', { metodo: 'POST', cuerpo }));

export const registrar = enviar('cuenta/registrar', (cuerpo: FormData) =>
    pedir<{ email: string }>('/api/usuarios', { metodo: 'POST', cuerpo }));

export const guardarPerfil = enviar('cuenta/guardarPerfil', (cuerpo: FormData) =>
    pedirConSesion<Perfil>('/api/perfil', { metodo: 'PUT', cuerpo }));

export const cambiarClave = enviar('cuenta/cambiarClave', (cuerpo: Record<string, FormDataEntryValue>) =>
    pedirConSesion<{ ok: boolean }>('/api/perfil/clave', { metodo: 'PUT', cuerpo }));

export const salir = enviar<Sesion, void>('cuenta/salir', () => pedir<Sesion>('/api/sesion', { metodo: 'DELETE' }));

export const cargarPerfil = createAsyncThunk('cuenta/cargarPerfil', (_: void, { signal }) =>
    pedirConSesion<Perfil>('/api/perfil', { signal }));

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

interface EstadoDetalle {
    producto: DetalleProducto | null;
    estado: Estado;
    error: string | null;
}

const detalle = createSlice({
    name: 'detalle',
    initialState: { producto: null, estado: 'inactivo', error: null } as EstadoDetalle,
    reducers: {},
    extraReducers: (constructor) => constructor
        .addCase(cargarDetalle.pending, () => ({ producto: null, estado: 'cargando', error: null }))
        .addCase(cargarDetalle.fulfilled, (_, { payload }) => ({ producto: payload, estado: 'listo', error: null }))
        .addCase(cargarDetalle.rejected, (estado, { error, meta }) => {
            if (!meta.aborted) {
                estado.estado = 'error';
                estado.error = error.message ?? 'No pudimos cargar el producto';
            }
        })
});

interface EstadoCarrito extends Carrito {
    estado: Estado;
    error: string | null;
    procesando: boolean;
    errorAccion: string | null;
    agregado: string | null;
    compra: Compra | null;
}

const CARRITO_VACIO: Carrito = { productos: [], cantidad: 0, total: 0 };
const carritoActualizado = isAnyOf(
    cargarCarrito.fulfilled, agregarAlCarrito.fulfilled, cambiarCantidad.fulfilled, quitarDelCarrito.fulfilled, vaciarCarrito.fulfilled
);
const accionIniciada = isAnyOf(
    agregarAlCarrito.pending, cambiarCantidad.pending, quitarDelCarrito.pending, vaciarCarrito.pending, comprar.pending
);
const accionRechazada = isAnyOf(
    agregarAlCarrito.rejected, cambiarCantidad.rejected, quitarDelCarrito.rejected, vaciarCarrito.rejected, comprar.rejected
);

const carrito = createSlice({
    name: 'carrito',
    initialState: {
        ...CARRITO_VACIO, estado: 'inactivo', error: null, procesando: false, errorAccion: null, agregado: null, compra: null
    } as EstadoCarrito,
    reducers: {},
    extraReducers: (constructor) => constructor
        .addCase(cargarCarrito.pending, (estado) => {
            estado.estado = 'cargando';
            estado.error = null;
        })
        .addCase(cargarCarrito.rejected, (estado, { error, meta }) => {
            if (!meta.aborted) {
                estado.estado = 'error';
                estado.error = error.message ?? 'No pudimos cargar el carrito';
            }
        })
        .addCase(agregarAlCarrito.fulfilled, (estado, { payload, meta }) => {
            estado.agregado = payload.productos.find(({ id }) => id === meta.arg.productoId)?.titulo ?? null;
        })
        .addCase(comprar.fulfilled, (estado, { payload }) => {
            Object.assign(estado, CARRITO_VACIO, { compra: payload, procesando: false });
        })
        .addMatcher(accionIniciada, (estado) => {
            Object.assign(estado, { procesando: true, errorAccion: null, agregado: null });
        })
        .addMatcher(accionRechazada, (estado, { error }) => {
            estado.procesando = false;
            estado.errorAccion = error.message ?? 'No pudimos actualizar el carrito';
        })
        .addMatcher(carritoActualizado, (estado, { payload }) => {
            Object.assign(estado, payload, { estado: 'listo' });
        })
        .addMatcher(isAnyOf(agregarAlCarrito.fulfilled, cambiarCantidad.fulfilled, quitarDelCarrito.fulfilled, vaciarCarrito.fulfilled), (estado) => {
            estado.procesando = false;
        })
});

export type Formulario = 'ingresar' | 'registrar' | 'perfil' | 'clave' | 'salir';

interface EstadoCuenta {
    perfil: Perfil | null;
    estado: Estado;
    error: string | null;
    enviando: Formulario | null;
    completado: Formulario | null;
    rechazo: (Rechazo & { formulario: Formulario }) | null;
}

const FORMULARIOS = { ingresar, registrar, perfil: guardarPerfil, clave: cambiarClave, salir };

const cuenta = createSlice({
    name: 'cuenta',
    initialState: { perfil: null, estado: 'inactivo', error: null, enviando: null, completado: null, rechazo: null } as EstadoCuenta,
    reducers: {},
    extraReducers: (constructor) => {
        constructor
            .addCase(cargarPerfil.pending, (estado) => {
                estado.estado = 'cargando';
                estado.error = null;
            })
            .addCase(cargarPerfil.fulfilled, (estado, { payload }) => {
                estado.estado = 'listo';
                estado.perfil = payload;
            })
            .addCase(cargarPerfil.rejected, (estado, { error, meta }) => {
                if (!meta.aborted) {
                    estado.estado = 'error';
                    estado.error = error.message ?? 'No pudimos cargar tu perfil';
                }
            });
        (Object.keys(FORMULARIOS) as Formulario[]).forEach((formulario) => {
            const { pending, fulfilled, rejected } = FORMULARIOS[formulario];
            constructor
                .addCase(pending, (estado) => {
                    Object.assign(estado, { enviando: formulario, completado: null, rechazo: null });
                })
                .addCase(fulfilled, (estado, { payload }) => {
                    Object.assign(estado, { enviando: null, completado: formulario }, formulario === 'perfil' && { perfil: payload });
                })
                .addCase(rejected, (estado, { payload }) => {
                    estado.enviando = null;
                    estado.rechazo = { formulario, mensaje: 'No pudimos completar el pedido', campos: {}, ...payload };
                });
        });
    }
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
        .addCase(comprar.fulfilled, (estado) => {
            estado.cantidadCarrito = 0;
        })
        .addCase(guardarPerfil.fulfilled, (estado, { payload }) => {
            if (estado.usuario) {
                estado.usuario.nombre = payload.nombre;
            }
        })
        .addMatcher(isAnyOf(ingresar.fulfilled, salir.fulfilled), (_, { payload }) => ({ ...payload, estado: 'listo' as const }))
        .addMatcher(carritoActualizado, (estado, { payload }) => {
            estado.cantidadCarrito = payload.cantidad;
        })
});

export const { filtrosCambiados } = catalogo.actions;

export const crearTienda = () => configureStore({
    reducer: { catalogo: catalogo.reducer, detalle: detalle.reducer, carrito: carrito.reducer, cuenta: cuenta.reducer, sesion: sesion.reducer }
});

type Tienda = ReturnType<typeof crearTienda>;
export const useDespacho = useDispatch.withTypes<Tienda['dispatch']>();
export const useSelectorTienda = useSelector.withTypes<ReturnType<Tienda['getState']>>();
