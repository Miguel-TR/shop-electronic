interface Opciones {
    signal?: AbortSignal;
    metodo?: 'GET' | 'POST' | 'PUT' | 'DELETE';
    cuerpo?: unknown;
}

export class ErrorApi extends Error {
    // Redux Toolkit conserva "code" al guardar el error de un thunk
    code: string;

    constructor(mensaje: string, estado: number) {
        super(mensaje);
        this.code = String(estado);
    }
}

export async function pedir<T>(ruta: string, { signal, metodo = 'GET', cuerpo }: Opciones = {}): Promise<T> {
    const respuesta = await fetch(ruta, {
        signal,
        method: metodo,
        ...(cuerpo !== undefined && { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo) })
    });
    if (!respuesta.ok) {
        const { error }: { error?: string } = await respuesta.json().catch(() => ({}));
        throw new ErrorApi(error ?? 'No pudimos conectarnos con la tienda', respuesta.status);
    }
    return respuesta.json();
}
