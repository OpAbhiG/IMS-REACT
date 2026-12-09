module.exports = (sequelize, DataTypes) =>
  sequelize.define('Hospital', {
    code: { type: DataTypes.STRING(30), allowNull: false, unique: true },
    name: { type: DataTypes.STRING(150), allowNull: false },
  }, { tableName: 'hospitals', timestamps: false });