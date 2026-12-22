export interface Producto {
    id: number;
    titulo: string;
    imagen: string;
    precio: number;
    descuento: number;
    precioFinal: number;
    disponible: boolean;
}

export interface DetalleProducto extends Producto {
    descripcion: string;
    especificaciones: string;
    garantia: number | null;
    stock: number;
    marca: string | null;
    marcaId: number | null;
    categoria: { id: number; nombre: string } | null;
}

export interface ItemCarrito {
    id: number;
    titulo: string;
    imagen: string;
    precioFinal: number;
    stock: number;
    cantidad: number;
    subtotal: number;
}

export interface Carrito {
    productos: ItemCarrito[];
    cantidad: number;
    total: number;
}

export interface Compra {
    id: number;
    total: number;
}

export type EstadoPedido = 'pendiente' | 'preparado' | 'entregado' | 'cancelado';

export interface ResumenCompra extends Compra {
    fecha: string;
    estado: EstadoPedido;
    cantidad: number;
    cliente?: { nombre: string; email: string; telefono: string };
}

export interface DetalleCompra extends ResumenCompra {
    siguientes: EstadoPedido[];
    productos: Pick<ItemCarrito, 'id' | 'titulo' | 'imagen' | 'cantidad' | 'subtotal'>[];
}

export type Rol = 'admin' | 'cliente';

export interface Usuario {
    id: number;
    nombre: string;
    email: string;
    rol: Rol;
}

export interface Opcion {
    id: number;
    nombre: string;
}

export interface Opciones {
    marcas: Opcion[];
    categorias: Opcion[];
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

export interface Perfil {
    nombre: string;
    apellido: string;
    telefono: string;
    email: string;
    imagen: string;
}

export interface Ingreso {
    email: string;
    password: string;
    recordarme: boolean;
}

export type ErroresCampos = Partial<Record<string, string>>;

export interface Rechazo {
    mensaje: string;
    campos: ErroresCampos;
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
