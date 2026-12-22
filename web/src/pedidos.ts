import { createAsyncThunk } from '@reduxjs/toolkit';
import { ErrorApi, pedir } from './api';
import { irALogin } from './navegacion';
import type { Rechazo } from './tipos';

export async function pedirConSesion<T>(...parametros: Parameters<typeof pedir>): Promise<T> {
    try {
        return await pedir<T>(...parametros);
    } catch (error) {
        if (error instanceof ErrorApi && error.code === '401') {
            irALogin();
        }
        throw error;
    }
}

export const enviar = <Respuesta, Dato>(tipo: string, pedido: (dato: Dato) => Promise<Respuesta>) =>
    createAsyncThunk<Respuesta, Dato, { rejectValue: Rechazo }>(tipo, async (dato, { rejectWithValue }) => {
        try {
            return await pedido(dato);
        } catch (error) {
            const mensaje = error instanceof Error ? error.message : 'No pudimos conectarnos con la tienda';
            return rejectWithValue({ mensaje, campos: error instanceof ErrorApi ? error.campos : {} });
        }
    });
