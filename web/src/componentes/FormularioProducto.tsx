import { useEffect, type FormEvent } from 'react';
import { cargarOpciones, guardarProducto } from '../administracion';
import { cargarDetalle, useDespacho, useSelectorTienda } from '../estado';
import { irA } from '../navegacion';
import { Campo } from './Campo';
import { CampoLargo, CampoOpciones } from './CamposExtra';
import { EstadoCarga } from './EstadoCarga';
import estilos from './Formulario.module.css';

interface Props {
    id?: string;
}

export function FormularioProducto({ id }: Props) {
    const despachar = useDespacho();
    const opciones = useSelectorTienda((tienda) => tienda.opciones);
    const detalle = useSelectorTienda((tienda) => tienda.detalle);
    const { enviando, rechazo } = useSelectorTienda((tienda) => tienda.tareas);
    const errores = rechazo?.campos ?? {};
    const titulo = id ? 'Editar producto' : 'Crear producto';
    const producto = id ? detalle.producto : null;
    const pendiente = id && opciones.estado === 'listo' ? detalle : opciones;

    useEffect(() => {
        document.title = `${titulo} | BikeJuy`;
        const pedidos = [despachar(cargarOpciones()), ...(id ? [despachar(cargarDetalle(id))] : [])];
        return () => pedidos.forEach((pedido) => pedido.abort());
    }, [despachar, id, titulo]);

    const reintentar = () => {
        despachar(cargarOpciones());
        if (id) {
            despachar(cargarDetalle(id));
        }
    };
    const enviar = (evento: FormEvent<HTMLFormElement>) => {
        evento.preventDefault();
        despachar(guardarProducto({ id, datos: new FormData(evento.currentTarget) })).unwrap()
            .then((guardado) => irA(`/catalogo/producto/${guardado.id}`), () => {});
    };

    return (
        <main className={estilos.pagina}>
            <h1>{titulo}</h1>
            <EstadoCarga estado={pendiente.estado} error={pendiente.error} alReintentar={reintentar} />
            {rechazo && <p role="alert" className={estilos.alerta}>{rechazo.mensaje}</p>}
            {opciones.datos && (!id || producto) && (
                <form className={estilos.formulario} onSubmit={enviar}>
                    <Campo name="title" etiqueta="Nombre" required minLength={5} maxLength={50} defaultValue={producto?.titulo} error={errores.title} />
                    <CampoLargo name="description" etiqueta="Descripción" required minLength={20} maxLength={200} rows={3} defaultValue={producto?.descripcion} error={errores.description} ayuda="Entre 20 y 200 caracteres." />
                    <CampoOpciones name="category" etiqueta="Categoría" opciones={opciones.datos.categorias} required defaultValue={producto?.categoria?.id ?? ''} error={errores.category} />
                    <CampoOpciones name="brand" etiqueta="Marca" opciones={opciones.datos.marcas} required defaultValue={producto?.marcaId ?? ''} error={errores.brand} />
                    <Campo name="price" etiqueta="Precio ($)" type="number" required min={1} max={99999999} defaultValue={producto?.precio} error={errores.price} />
                    <Campo name="discount" etiqueta="Descuento % (opcional)" type="number" min={0} max={99} defaultValue={producto?.descuento || ''} error={errores.discount} />
                    <Campo name="stock" etiqueta="Stock" type="number" required min={0} max={1000000} defaultValue={producto?.stock} error={errores.stock} ayuda="Con 0 se muestra como sin stock." />
                    <Campo name="warranty" etiqueta="Garantía en meses (opcional)" type="number" min={0} max={999} defaultValue={producto?.garantia ?? ''} error={errores.warranty} />
                    <CampoLargo name="specifications" etiqueta="Especificaciones" required maxLength={5000} rows={5} defaultValue={producto?.especificaciones} error={errores.specifications} />
                    {producto && <input type="hidden" name="stockVisto" value={producto.stock} />}
                    {producto && <img className={estilos.vista} src={producto.imagen} alt={`Foto actual de ${producto.titulo}`} />}
                    <Campo
                        name="img" etiqueta={id ? 'Cambiar la foto (opcional)' : 'Foto'} type="file" accept=".jpg,.jpeg,.png,.gif,.webp" required={!id}
                        error={errores.img} ayuda="JPG, PNG, GIF o WEBP de hasta 5 MB."
                    />
                    <button type="submit" disabled={enviando}>{enviando ? 'Guardando…' : 'Guardar producto'}</button>
                </form>
            )}
        </main>
    );
}
