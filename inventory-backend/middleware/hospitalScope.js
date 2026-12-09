const { Hospital } = require('../models');

module.exports = async (req, res, next) => {
  try {
    const code = req.header('x-hospital');
    if (!code) return res.status(400).json({ error: 'Hospital not specified' });

    const hospital = await Hospital.findOne({ where: { code } });
    if (!hospital) return res.status(403).json({ error: 'Unknown hospital' });

    req.hospitalId = hospital.id;
    next();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Hospital check failed' });
  }
};