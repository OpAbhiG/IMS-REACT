const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const Asset = require('./Asset')(sequelize, DataTypes);
const Relocation = require('./Relocation')(sequelize, DataTypes);
const Hospital = require('./Hospital')(sequelize, DataTypes);

Hospital.hasMany(Asset, { foreignKey: 'hospitalId' });
Asset.belongsTo(Hospital, { foreignKey: 'hospitalId' });

module.exports = { sequelize, Asset, Relocation, Hospital };