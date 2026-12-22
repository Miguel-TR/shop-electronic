const { hashSync, compareSync } = require('bcryptjs');
const db = require("../database/models");

const controller = {
  search: (req, res) => {
    res.redirect(`/products/search?search=${encodeURIComponent(req.query.search || '')}`);
  },

  renderLogin: (req, res) => {
    if (req.session.userLogin) {
      return res.redirect('/');
    }
    const { volver } = req.query;
    if (typeof volver === 'string' && volver.startsWith('/catalogo/')) {
      req.session.returnTo = volver;
    }
    res.render('login', {
      title: 'Iniciar Sesion',
      old: {},
      errors: {}
    });
  },

  createUser: (req, res) => {
    if (req.session.userLogin) {
      return res.redirect('/');
    }
    res.render('register', {
      title: 'Crear Cuenta',
      old: {},
      errors: {}
    });
  },

  storeUser: (req, res) => {
    const passHash = hashSync(req.body.password, 10);
    db.User.create({
      firstName: req.body.nombre,
      lastName: req.body.apellido,
      phone: req.body.telefono,
      email: req.body.email,
      password_user: passHash,
      rol: 2,
      avatar: req.file?.filename || 'default-image.png',
    })
      .then(() => {
        res.redirect('/login');
      })
      .catch(error => {
        console.error(error);
        res.status(500).send('Error al registrar el usuario');
      });
  },

  loginProcess: (req, res) => {
    const { email, password, remember } = req.body;
    db.User.findOne({ where: { email } })
      .then(function (user) {
        if (!user) {
          return res.status(401).send('Error en correo');
        }
        const isValid = compareSync(password, user.password_user);
        if (isValid !== true) {
          return res.status(401).send('Error contra');
        }
        req.session.userLogin = user;
        if (remember) {
          res.cookie('user', user.email, { maxAge: 7 * 24 * 60 * 60 * 1000, httpOnly: true, sameSite: 'lax', signed: true });
        }
        const destino = req.session.returnTo || '/';
        delete req.session.returnTo;
        return res.redirect(destino);
      })
      .catch(error => {
        console.error(error);
        res.status(500).send('Error al iniciar sesion');
      });
  },

  logOut: (req, res) => {
    req.session.destroy((err) => {
      if (err) {
        return console.log(err);
      }
      res.clearCookie('user');
      res.redirect('/login');
    });
  },

  renderProfile: (req, res) => {
    res.redirect('/');
  },

  renderDetail: (req, res) => {
    db.User.findByPk(req.session.userLogin.id)
      .then(function (user) {
        if (!user) {
          return res.status(404).send('Usuario no encontrado');
        }
        res.render("userDetail", { title: 'Perfil', user: user });
      })
      .catch(error => {
        console.error(error);
        res.status(500).send('Error al cargar el perfil');
      });
  },

  renderEdit: (req, res) => {
    db.User.findByPk(req.session.userLogin.id)
      .then(function (user) {
        res.render("edit-user", { title: 'Editar perfil', user: user });
      })
      .catch(error => {
        console.error(error);
        res.status(500).send('Error al cargar el formulario');
      });
  },

  renderUpdate: (req, res) => {
    const emailAnterior = req.session.userLogin.email;
    let updateData = {
      firstName: req.body.nombre,
      lastName: req.body.apellido,
      phone: req.body.telefono,
      email: req.body.email
    };
    if (req.file && req.file.filename) {
      updateData.avatar = req.file.filename;
    }
    db.User.update(updateData, {
      where: {
        id: req.session.userLogin.id
      }
    })
      .then(() => db.User.findByPk(req.session.userLogin.id))
      .then(user => {
        if (user.email !== emailAnterior) {
          res.clearCookie('user');
        }
        req.session.userLogin = user;
        res.redirect("/userDetail/");
      })
      .catch(error => {
        console.error(error);
        res.status(500).send('Error al actualizar el perfil');
      });
  },

  renderEditPass: (req, res) => {
    db.User.findByPk(req.session.userLogin.id)
      .then(function (user) {
        res.render("edit-user-pass", { title: 'Cambiar contraseña', user: user });
      })
      .catch(error => {
        console.error(error);
        res.status(500).send('Error al cargar el formulario');
      });
  },

  renderUpdatePass: (req, res) => {
    db.User.update({
      password_user: hashSync(req.body.passwordNew, 10)
    }, {
      where: {
        id: req.session.userLogin.id
      }
    })
      .then(() => {
        req.session.userLogin.password_user = hashSync(req.body.passwordNew, 10);
        res.redirect("/userDetail/");
      })
      .catch(error => {
        console.error(error);
        res.status(500).send('Error al cambiar la contraseña');
      });
  },

  renderList: (req, res) => {
    const currentUser = req.session.userLogin;
    db.User.findAll({ order: [['id', 'ASC']] })
      .then(function (users) {
        res.render("listUser", { title: 'Usuarios', user: currentUser, users: users });
      })
      .catch(error => {
        console.error(error);
        res.status(500).send('Error al cargar los usuarios');
      });
  },

  changeRol: (delta) => (req, res) => {
    const targetId = Number(req.params.id);
    if (targetId === req.session.userLogin.id) {
      return res.status(400).send('No podes cambiar tu propio rol');
    }
    db.User.findByPk(targetId)
      .then(user => {
        if (!user) {
            res.status(404).send('Usuario no encontrado');
            return null;
        }
        const currentRol = Number(user.rol);
        const newRol = currentRol + delta;
        if (newRol < 1 || newRol > 2) {
            res.status(400).send('Rango invalido');
            return null;
        }
        return db.User.update({ rol: String(newRol) }, { where: { id: targetId } }).then(() => true);
      })
      .then((updated) => {
          if (!updated) {
              return;
          }
          res.redirect("/userList/");
      })
      .catch(error => {
          console.error(error);
          res.status(500).send('Error al cambiar el rango');
      });
  },

};

// rol 1 = administrador, rol 2 = cliente: subir de rango es restar
controller.renderListUpdateUp = controller.changeRol(-1);
controller.renderListUpdateDown = controller.changeRol(1);

module.exports = controller;
