const ORDENES = {
    destacado: null,
    'precio-asc': (a, b) => precioFinal(a) - precioFinal(b),
    'precio-desc': (a, b) => precioFinal(b) - precioFinal(a),
    nombre: (a, b) => a.title.localeCompare(b.title, 'es')
};

function precioFinal(producto) {
    return Math.round(Number(producto.price) * (1 - (Number(producto.discount) || 0) / 100));
}

function leerFiltros(query) {
    const marcas = [].concat(query.marca || []);
    if (!marcas.every(m => /^\d+$/.test(m))) {
        return { error: 'La marca no es valida' };
    }
    const precios = [query.desde, query.hasta].map(p => p || '');
    if (!precios.every(p => /^\d*$/.test(p))) {
        return { error: 'El precio debe ser un numero entero positivo' };
    }
    const orden = query.orden || 'destacado';
    if (!Object.hasOwn(ORDENES, orden)) {
        return { error: 'El orden no es valido' };
    }
    const [desde, hasta] = precios.map(p => (p === '' ? null : Number(p)));
    return { filtros: { marcas: marcas.map(Number), desde, hasta, orden } };
}

function aplicarFiltros(productos, { marcas, desde, hasta, orden }) {
    const filtrados = productos.filter(p => {
        const precio = precioFinal(p);
        return (!marcas.length || marcas.includes(p.id_brand))
            && (desde === null || precio >= desde)
            && (hasta === null || precio <= hasta);
    });
    return ORDENES[orden] ? filtrados.sort(ORDENES[orden]) : filtrados;
}

function contarMarcas(productos) {
    const marcas = new Map();
    productos.filter(p => p.brands).forEach(({ brands: { id, name } }) => {
        marcas.set(id, { id, name, cantidad: (marcas.get(id)?.cantidad || 0) + 1 });
    });
    return [...marcas.values()].sort((a, b) => a.name.localeCompare(b.name, 'es'));
}

module.exports = { precioFinal, leerFiltros, aplicarFiltros, contarMarcas };
