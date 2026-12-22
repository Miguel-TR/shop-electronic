const INICIO = '/catalogo/';

export const irA = (ruta: string) => window.location.assign(ruta);

export const conVolver = (ruta: string, destino: string) =>
    (destino === INICIO ? ruta : `${ruta}?volver=${encodeURIComponent(destino)}`);

// solo se vuelve a pantallas propias: evita enlaces que redirigen a otros sitios
export function leerVolver(busqueda: string): string {
    const destino = new URLSearchParams(busqueda).get('volver') ?? '';
    return destino.startsWith(INICIO) ? destino : INICIO;
}

export function irALogin() {
    const { pathname, search } = window.location;
    irA(conVolver('/catalogo/login', pathname + search));
}
