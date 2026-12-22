export async function pedir<T>(ruta: string, signal: AbortSignal): Promise<T> {
    const respuesta = await fetch(ruta, { signal });
    if (!respuesta.ok) {
        const cuerpo: { error?: string } = await respuesta.json().catch(() => ({}));
        throw new Error(cuerpo.error ?? 'No pudimos conectarnos con la tienda');
    }
    return respuesta.json();
}
