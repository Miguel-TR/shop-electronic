module.exports = (sequelize, dataTypes) => {

  let alias = 'User';

  let cols = {
    id: {
      type: dataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    firstName: {
      type: dataTypes.STRING(50),
      field: 'firstname',
      allowNull: false
    },
    lastName: {
      type: dataTypes.STRING(50),
      field: 'lastname',
      allowNull: false
    },
    phone: {
      type: dataTypes.STRING(20),
      allowNull: true
    },
    email: {
      type: dataTypes.STRING(50),
      allowNull: false
    },
    password_user: {
      type: dataTypes.STRING(70),
      allowNull: false
    },
    rol: {
      type: dataTypes.STRING(30),
      allowNull: true
    },
    avatar: {
      type: dataTypes.STRING(100),
      allowNull: true
    },
  };

  let config = {
    tableName: 'users',
    timestamps: false
  };

  const User = sequelize.define(alias, cols, config);

  User.associate = function (models) {
    User.hasMany(models.Purchase, {
      as: 'purchases',
      foreignKey: 'id_user'
    });
  };

  return User;

};
