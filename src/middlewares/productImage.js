const multer = require('multer');
const path = require('path');

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, path.join(__dirname, '..', '..', 'public', 'img'));
    },
    filename: (req, file, cb) => {
        cb(null, 'product-' + Date.now() + path.extname(file.originalname).toLowerCase());
    }
});

module.exports = multer({ storage, limits: { fileSize: 5 * 1024 * 1024 } });
