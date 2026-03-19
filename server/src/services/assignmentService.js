import Mesa from '../models/Mesa.js';
import Personero from '../models/Personero.js';
import Local from '../models/Local.js';
import Assignment from '../models/Assignment.js';
import mongoose from 'mongoose';

/**
 * Auto-assign algorithm:
 * 1. Find personero's local via grupoVotacion
 * 2. Assign to vacant mesas in same local
 * 3. Priority: afiliados > experiencia > oldest registration
 * 4. Excess → "reserva"
 */
export async function autoAssignAll(performedBy) {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const personeros = await Personero.find({ assignmentStatus: 'pendiente' })
      .sort({ afiliado: -1, experiencia: -1, createdAt: 1 })
      .session(session)
      .lean();

    const stats = { totalPersoneros: personeros.length, assigned: 0, reserve: 0, notFound: 0, errors: [] };

    for (const personero of personeros) {
      try {
        const result = await assignSinglePersonero(personero, performedBy, session);
        if (result === 'assigned') stats.assigned++;
        else if (result === 'reserve') stats.reserve++;
        else if (result === 'not_found') stats.notFound++;
      } catch (err) {
        stats.errors.push({ dni: personero.dni, error: err.message });
      }
    }

    await recalculateAllLocals(session);
    await session.commitTransaction();
    return stats;
  } catch (error) {
    await session.abortTransaction();
    throw error;
  } finally {
    session.endSession();
  }
}

async function assignSinglePersonero(personero, performedBy, session) {
  if (!personero.grupoVotacion) return 'not_found';

  const votingMesa = await Mesa.findOne({ mesa: personero.grupoVotacion }).session(session).lean();
  if (!votingMesa) return 'not_found';

  const { ubigeo, idLocal } = votingMesa;
  const vacantMesas = await Mesa.find({ ubigeo, idLocal, status: 0 }).sort('mesa').session(session);

  if (vacantMesas.length === 0) {
    await Personero.findByIdAndUpdate(
      personero._id,
      { assignmentStatus: 'reserva', assignedLocalId: idLocal },
      { session }
    );
    await Assignment.create([{
      personeroId: personero._id, action: 'reserve',
      mesa: '', ubigeo, idLocal, performedBy,
      reason: `Sin mesas vacantes en local ${idLocal}`,
    }], { session });
    return 'reserve';
  }

  const mesa = vacantMesas[0];
  mesa.status = 1;
  mesa.personeroId = personero._id;
  mesa.assignedAt = new Date();
  await mesa.save({ session });

  await Personero.findByIdAndUpdate(
    personero._id,
    { assignmentStatus: 'asignado', assignedLocalId: idLocal, $push: { assignedMesas: mesa.mesa } },
    { session }
  );
  await Assignment.create([{
    personeroId: personero._id, mesa: mesa.mesa, action: 'assign',
    idLocal: mesa.idLocal, ubigeo: mesa.ubigeo, performedBy,
  }], { session });

  return 'assigned';
}

/**
 * Asignación manual estándar (mesa debe estar vacante)
 */
export async function manualAssign(personeroId, mesaNumber, performedBy) {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const mesa = await Mesa.findOne({ mesa: mesaNumber }).session(session);
    if (!mesa) throw new Error(`Mesa ${mesaNumber} no encontrada`);
    if (mesa.status !== 0) throw new Error(`Mesa ${mesaNumber} no está vacante (status: ${mesa.status})`);

    const personero = await Personero.findById(personeroId).session(session);
    if (!personero) throw new Error('Personero no encontrado');

    mesa.status = 1;
    mesa.personeroId = personero._id;
    mesa.assignedAt = new Date();
    await mesa.save({ session });

    personero.assignmentStatus = 'asignado';
    personero.assignedLocalId = mesa.idLocal;
    personero.assignedMesas.push(mesa.mesa);
    await personero.save({ session });

    await Assignment.create([{
      personeroId: personero._id, mesa: mesa.mesa, action: 'assign',
      idLocal: mesa.idLocal, ubigeo: mesa.ubigeo, performedBy, reason: 'Asignación manual',
    }], { session });

    await recalculateLocal(mesa.ubigeo, mesa.idLocal, session);
    await session.commitTransaction();
    return { mesa: mesa.mesa, personero: personero.dni };
  } catch (error) {
    await session.abortTransaction();
    throw error;
  } finally {
    session.endSession();
  }
}

/**
 * ASIGNACIÓN FORZADA — El coordinador decide sin restricciones del algoritmo.
 * - Puede asignar a una mesa ya ocupada (desplaza al personero anterior → reserva)
 * - Puede asignar un personero foráneo (no vota en ese local)
 * - Requiere motivo obligatorio para trazabilidad
 */
export async function forzarAsignacion(personeroId, mesaNumber, performedBy, motivo) {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const mesa = await Mesa.findOne({ mesa: mesaNumber }).session(session);
    if (!mesa) throw new Error(`Mesa ${mesaNumber} no encontrada`);

    const personero = await Personero.findById(personeroId).session(session);
    if (!personero) throw new Error('Personero no encontrado');

    // Si la mesa ya tiene personero asignado, moverlo a reserva
    if (mesa.personeroId && mesa.status > 0) {
      const desplazado = await Personero.findById(mesa.personeroId).session(session);
      if (desplazado) {
        desplazado.assignmentStatus = 'reserva';
        await desplazado.pull(desplazado.assignedMesas, mesaNumber);
        desplazado.assignedMesas = desplazado.assignedMesas.filter(m => m !== mesaNumber);
        await desplazado.save({ session });

        await Assignment.create([{
          personeroId: desplazado._id, mesa: mesaNumber, action: 'reserve',
          idLocal: mesa.idLocal, ubigeo: mesa.ubigeo, performedBy,
          reason: `Desplazado por asignación forzada: ${motivo}`,
        }], { session });
      }
    }

    // Asignar al nuevo personero
    mesa.status = 1;
    mesa.personeroId = personero._id;
    mesa.assignedAt = new Date();
    await mesa.save({ session });

    personero.assignmentStatus = 'asignado';
    personero.assignedLocalId = mesa.idLocal;
    if (!personero.assignedMesas.includes(mesa.mesa)) {
      personero.assignedMesas.push(mesa.mesa);
    }
    await personero.save({ session });

    await Assignment.create([{
      personeroId: personero._id, mesa: mesa.mesa, action: 'assign',
      idLocal: mesa.idLocal, ubigeo: mesa.ubigeo, performedBy,
      reason: `FORZADA: ${motivo}`,
    }], { session });

    await recalculateLocal(mesa.ubigeo, mesa.idLocal, session);
    await session.commitTransaction();
    return { mesa: mesa.mesa, personero: personero.dni, forzada: true };
  } catch (error) {
    await session.abortTransaction();
    throw error;
  } finally {
    session.endSession();
  }
}

/**
 * Confirmar una mesa
 */
export async function confirmMesa(mesaNumber, performedBy) {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const mesa = await Mesa.findOne({ mesa: mesaNumber }).session(session);
    if (!mesa) throw new Error(`Mesa ${mesaNumber} no encontrada`);
    if (mesa.status !== 1) throw new Error(`Mesa ${mesaNumber} no está asignada`);

    mesa.status = 2;
    mesa.confirmedAt = new Date();
    await mesa.save({ session });

    if (mesa.personeroId) {
      await Personero.findByIdAndUpdate(mesa.personeroId, { assignmentStatus: 'confirmado' }, { session });
    }

    await Assignment.create([{
      personeroId: mesa.personeroId, mesa: mesa.mesa, action: 'confirm',
      idLocal: mesa.idLocal, ubigeo: mesa.ubigeo, performedBy,
    }], { session });

    await recalculateLocal(mesa.ubigeo, mesa.idLocal, session);
    await session.commitTransaction();
    return { mesa: mesa.mesa, status: 'confirmed' };
  } catch (error) {
    await session.abortTransaction();
    throw error;
  } finally {
    session.endSession();
  }
}

/**
 * Desasignar una mesa
 */
export async function unassignMesa(mesaNumber, performedBy) {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const mesa = await Mesa.findOne({ mesa: mesaNumber }).session(session);
    if (!mesa) throw new Error(`Mesa ${mesaNumber} no encontrada`);
    if (mesa.status === 0) throw new Error(`Mesa ${mesaNumber} ya está vacante`);

    const prevPersoneroId = mesa.personeroId;
    mesa.status = 0;
    mesa.personeroId = null;
    mesa.assignedAt = null;
    mesa.confirmedAt = null;
    await mesa.save({ session });

    if (prevPersoneroId) {
      await Personero.findByIdAndUpdate(
        prevPersoneroId,
        { assignmentStatus: 'pendiente', $pull: { assignedMesas: mesa.mesa } },
        { session }
      );
    }

    await Assignment.create([{
      personeroId: prevPersoneroId, mesa: mesa.mesa, action: 'unassign',
      idLocal: mesa.idLocal, ubigeo: mesa.ubigeo, performedBy,
    }], { session });

    await recalculateLocal(mesa.ubigeo, mesa.idLocal, session);
    await session.commitTransaction();
    return { mesa: mesa.mesa, status: 'vacant' };
  } catch (error) {
    await session.abortTransaction();
    throw error;
  } finally {
    session.endSession();
  }
}

async function recalculateLocal(ubigeo, idLocal, session) {
  const [stats] = await Mesa.aggregate([
    { $match: { ubigeo, idLocal } },
    {
      $group: {
        _id: null,
        totalMesas: { $sum: 1 },
        totalElectores: { $sum: '$electores' },
        mesasVacias:     { $sum: { $cond: [{ $eq: ['$status', 0] }, 1, 0] } },
        mesasAsignadas:  { $sum: { $cond: [{ $eq: ['$status', 1] }, 1, 0] } },
        mesasConfirmadas:{ $sum: { $cond: [{ $eq: ['$status', 2] }, 1, 0] } },
      },
    },
  ]).session(session);

  if (stats) {
    await Local.findOneAndUpdate(
      { ubigeo, idLocal },
      { totalMesas: stats.totalMesas, totalElectores: stats.totalElectores,
        mesasVacias: stats.mesasVacias, mesasAsignadas: stats.mesasAsignadas,
        mesasConfirmadas: stats.mesasConfirmadas },
      { session }
    );
  }
}

async function recalculateAllLocals(session) {
  const localStats = await Mesa.aggregate([
    {
      $group: {
        _id: { ubigeo: '$ubigeo', idLocal: '$idLocal' },
        totalMesas: { $sum: 1 },
        totalElectores: { $sum: '$electores' },
        mesasVacias:     { $sum: { $cond: [{ $eq: ['$status', 0] }, 1, 0] } },
        mesasAsignadas:  { $sum: { $cond: [{ $eq: ['$status', 1] }, 1, 0] } },
        mesasConfirmadas:{ $sum: { $cond: [{ $eq: ['$status', 2] }, 1, 0] } },
      },
    },
  ]).session(session);

  const bulkOps = localStats.map(s => ({
    updateOne: {
      filter: { ubigeo: s._id.ubigeo, idLocal: s._id.idLocal },
      update: { totalMesas: s.totalMesas, totalElectores: s.totalElectores,
        mesasVacias: s.mesasVacias, mesasAsignadas: s.mesasAsignadas,
        mesasConfirmadas: s.mesasConfirmadas },
    },
  }));

  if (bulkOps.length > 0) await Local.bulkWrite(bulkOps, { session });
}
