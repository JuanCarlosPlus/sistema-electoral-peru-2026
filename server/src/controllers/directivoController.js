import jwt from 'jsonwebtoken';
import Directivo from '../models/Directivo.js';
import Cargo from '../models/Cargo.js';
import { config } from '../config/env.js';

function signToken(id, type = 'directivo') {
  return jwt.sign({ id, type }, config.jwtSecret, {
    expiresIn: config.jwtExpiresIn,
  });
}

// POST /api/v1/directivos/login
export async function loginDirectivo(req, res, next) {
  try {
    const { dni, password } = req.body;
    if (!dni || !password) {
      return res.status(400).json({ error: 'DNI y contraseña son requeridos' });
    }

    const directivo = await Directivo.findOne({ dni, activo: true }).populate('cargoId');
    if (!directivo || !(await directivo.comparePassword(password))) {
      return res.status(401).json({ error: 'Credenciales inválidas' });
    }

    const token = signToken(directivo._id);
    res.json({
      token,
      directivo: {
        id: directivo._id,
        dni: directivo.dni,
        nombres: directivo.nombres,
        apellidoPaterno: directivo.apellidoPaterno,
        cargo: directivo.cargoId?.nombre,
        puedeRegistrar: directivo.cargoId?.puedeRegistrar,
      },
    });
  } catch (error) {
    next(error);
  }
}

// GET /api/v1/directivos
export async function listDirectivos(req, res, next) {
  try {
    const directivos = await Directivo.find()
      .populate('cargoId', 'nombre nivel puedeRegistrar')
      .select('-password')
      .sort({ createdAt: -1 });
    res.json({ data: directivos });
  } catch (error) {
    next(error);
  }
}

// POST /api/v1/directivos
export async function createDirectivo(req, res, next) {
  try {
    const { dni, nombres, apellidoPaterno, apellidoMaterno, telefono, correo, password, cargoId, referidoPor, region, distrito, ubigeo } = req.body;

    if (!dni || !nombres || !apellidoPaterno || !password || !cargoId) {
      return res.status(400).json({ error: 'DNI, nombres, apellido paterno, contraseña y cargo son requeridos' });
    }

    // Verificar que el cargo existe
    const cargo = await Cargo.findById(cargoId);
    if (!cargo || !cargo.activo) {
      return res.status(400).json({ error: 'Cargo no válido o inactivo' });
    }

    // Verificar que quien registra tiene permiso (si es un directivo quien registra, no admin)
    if (referidoPor) {
      const registrante = await Directivo.findOne({ dni: referidoPor, activo: true }).populate('cargoId');
      if (!registrante) {
        return res.status(403).json({ error: 'El directivo referente no existe o está inactivo' });
      }
      if (!registrante.cargoId?.puedeRegistrar) {
        return res.status(403).json({ error: 'El directivo referente no tiene permisos para registrar' });
      }
    }

    // Verificar DNI único
    const exists = await Directivo.findOne({ dni });
    if (exists) {
      return res.status(409).json({ error: 'Ya existe un directivo con ese DNI' });
    }

    const directivo = await Directivo.create({
      dni, nombres, apellidoPaterno, apellidoMaterno, telefono, correo,
      password, cargoId, referidoPor, region, distrito, ubigeo,
    });

    const populated = await Directivo.findById(directivo._id)
      .populate('cargoId', 'nombre nivel')
      .select('-password');

    res.status(201).json({ data: populated });
  } catch (error) {
    next(error);
  }
}

// GET /api/v1/directivos/:id
export async function getDirectivo(req, res, next) {
  try {
    const directivo = await Directivo.findById(req.params.id)
      .populate('cargoId', 'nombre nivel puedeRegistrar')
      .select('-password');
    if (!directivo) return res.status(404).json({ error: 'Directivo no encontrado' });
    res.json({ data: directivo });
  } catch (error) {
    next(error);
  }
}

// PUT /api/v1/directivos/:id
export async function updateDirectivo(req, res, next) {
  try {
    const { nombres, apellidoPaterno, apellidoMaterno, telefono, correo, cargoId, region, distrito, ubigeo, activo } = req.body;
    const updateData = {};
    if (nombres !== undefined) updateData.nombres = nombres;
    if (apellidoPaterno !== undefined) updateData.apellidoPaterno = apellidoPaterno;
    if (apellidoMaterno !== undefined) updateData.apellidoMaterno = apellidoMaterno;
    if (telefono !== undefined) updateData.telefono = telefono;
    if (correo !== undefined) updateData.correo = correo;
    if (cargoId !== undefined) updateData.cargoId = cargoId;
    if (region !== undefined) updateData.region = region;
    if (distrito !== undefined) updateData.distrito = distrito;
    if (ubigeo !== undefined) updateData.ubigeo = ubigeo;
    if (activo !== undefined) updateData.activo = activo;

    const directivo = await Directivo.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true, runValidators: true }
    ).populate('cargoId', 'nombre nivel').select('-password');

    if (!directivo) return res.status(404).json({ error: 'Directivo no encontrado' });
    res.json({ data: directivo });
  } catch (error) {
    next(error);
  }
}

// DELETE /api/v1/directivos/:id (soft delete)
export async function deleteDirectivo(req, res, next) {
  try {
    const directivo = await Directivo.findByIdAndUpdate(
      req.params.id,
      { activo: false },
      { new: true }
    ).select('-password');
    if (!directivo) return res.status(404).json({ error: 'Directivo no encontrado' });
    res.json({ data: directivo, message: 'Directivo desactivado' });
  } catch (error) {
    next(error);
  }
}
