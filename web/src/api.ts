import type { ErroresCampos } from './tipos';

interface Opciones {
    signal?: AbortSignal;
    metodo?: 'GET' | 'POST' | 'PUT' | 'DELETE';
    cuerpo?: unknown;
}

export class ErrorApi extends Error {
    // Redux Toolkit conserva "code" al guardar el error de un thunk
    code: string;
    campos: ErroresCampos;

    constructor(mensaje: string, estado: number, campos: ErroresCampos = {}) {
        super(mensaje);
        this.code = String(estado);
        this.campos = campos;
    }
}

export async function pedir<T>(ruta: string, { signal, metodo = 'GET', cuerpo }: Opciones = {}): Promise<T> {
    const respuesta = await fetch(ruta, {
        signal,
        method: metodo,
        ...(cuerpo instanceof FormData && { body: cuerpo }),
        ...(cuerpo !== undefined && !(cuerpo instanceof FormData) && { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo) })
    });
    if (!respuesta.ok) {
        const { error, campos }: { error?: string; campos?: ErroresCampos } = await respuesta.json().catch(() => ({}));
        throw new ErrorApi(error ?? 'No pudimos conectarnos con la tienda', respuesta.status, campos);
    }
    return respuesta.json();
}
