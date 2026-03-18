import Cargo from '../models/Cargo.js';

const CARGOS_DEFAULT = [
  { nombre: 'Presidente del Partido', nivel: 1, puedeRegistrar: true },
  { nombre: 'Secretario General', nivel: 2, puedeRegistrar: true },
  { nombre: 'Coordinador General', nivel: 3, puedeRegistrar: true },
  { nombre: 'Coordinador Regional', nivel: 4, puedeRegistrar: true },
  { nombre: 'Coordinador Distrital', nivel: 5, puedeRegistrar: true },
  { nombre: 'Coordinador de Centro de Votación', nivel: 6, puedeRegistrar: true },
];

// GET /api/v1/cargos
export async function listCargos(req, res, next) {
  try {
    const cargos = await Cargo.find({ activo: true }).sort({ nivel: 1 });
    res.json({ data: cargos });
  } catch (error) {
    next(error);
  }
}

// POST /api/v1/cargos
export async function createCargo(req, res, next) {
  try {
    const { nombre, nivel, puedeRegistrar } = req.body;
    if (!nombre || nivel == null) {
      return res.status(400).json({ error: 'Nombre y nivel son requeridos' });
    }
    const cargo = await Cargo.create({ nombre, nivel, puedeRegistrar: puedeRegistrar ?? false });
    res.status(201).json({ data: cargo });
  } catch (error) {
    next(error);
  }
}

// PUT /api/v1/cargos/:id
export async function updateCargo(req, res, next) {
  try {
    const { nombre, nivel, puedeRegistrar } = req.body;
    const cargo = await Cargo.findByIdAndUpdate(
      req.params.id,
      { nombre, nivel, puedeRegistrar },
      { new: true, runValidators: true }
    );
    if (!cargo) return res.status(404).json({ error: 'Cargo no encontrado' });
    res.json({ data: cargo });
  } catch (error) {
    next(error);
  }
}

// DELETE /api/v1/cargos/:id  (soft delete)
export async function deleteCargo(req, res, next) {
  try {
    const cargo = await Cargo.findByIdAndUpdate(
      req.params.id,
      { activo: false },
      { new: true }
    );
    if (!cargo) return res.status(404).json({ error: 'Cargo no encontrado' });
    res.json({ data: cargo, message: 'Cargo desactivado' });
  } catch (error) {
    next(error);
  }
}

// POST /api/v1/cargos/seed
export async function seedCargos(req, res, next) {
  try {
    const created = [];
    for (const c of CARGOS_DEFAULT) {
      const exists = await Cargo.findOne({ nombre: c.nombre });
      if (!exists) {
        const cargo = await Cargo.create(c);
        created.push(cargo);
      }
    }
    res.json({ message: `${created.length} cargos creados`, data: created });
  } catch (error) {
    next(error);
  }
}
