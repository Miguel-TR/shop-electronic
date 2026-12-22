const fs = require('fs');

// multer guarda el archivo antes de validar: si el formulario se rechaza, se borra
function descartarImagen(req) {
    if (req.file) {
        fs.unlink(req.file.path, (error) => error && console.error(error));
    }
}
module.exports = descartarImagen;
