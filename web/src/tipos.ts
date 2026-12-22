export interface Producto {
    id: number;
    titulo: string;
    imagen: string;
    precio: number;
    descuento: number;
    precioFinal: number;
    disponible: boolean;
}

export interface Marca {
    id: number;
    nombre: string;
    cantidad: number;
}

export interface RespuestaCatalogo {
    productos: Producto[];
    marcas: Marca[];
}

export interface Sesion {
    usuario: { nombre: string; esAdmin: boolean } | null;
    cantidadCarrito: number;
}

export interface Filtros {
    categoria: string;
    busqueda: string;
    marcas: string[];
    desde: string;
    hasta: string;
    orden: string;
}

export type Estado = 'inactivo' | 'cargando' | 'listo' | 'error';
