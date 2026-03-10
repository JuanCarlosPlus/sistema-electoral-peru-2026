import Mesa from '../models/Mesa.js';
import Personero from '../models/Personero.js';
import Local from '../models/Local.js';
import Assignment from '../models/Assignment.js';
import mongoose from 'mongoose';

/**
 * Auto-assign algorithm:
 * 1. Find personero's local via grupoVotacion (mesa where they vote)
 * 2. Assign them to vacant mesas in that same local
 * 3. Priority: afiliados > experiencia > oldest registration
 * 4. Excess personeros → "reserva" status
 */
export async function autoAssignAll(performedBy) {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    // Get all pending personeros, prioritized
    const personeros = await Personero.find({ assignmentStatus: 'pendiente' })
      .sort({ afiliado: -1, experiencia: -1, createdAt: 1 })
      .session(session)
      .lean();

    const stats = {
      totalPersoneros: personeros.length,
      assigned: 0,
      reserve: 0,
      notFound: 0,
      errors: [],
    };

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

    // Update local stats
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

  // Step 1: Find the mesa where this personero votes
  const votingMesa = await Mesa.findOne({ mesa: personero.grupoVotacion })
    .session(session)
    .lean();

  if (!votingMesa) return 'not_found';

  const { ubigeo, idLocal } = votingMesa;

  // Step 2: Find vacant mesas in the same local
  const vacantMesas = await Mesa.find({
    ubigeo,
    idLocal,
    status: 0,
  })
    .sort('mesa')
    .session(session);

  if (vacantMesas.length === 0) {
    // No vacant mesas → reserve
    await Personero.findByIdAndUpdate(
      personero._id,
      {
        assignmentStatus: 'reserva',
        assignedLocalId: idLocal,
      },
      { session }
    );

    await Assignment.create(
      [
        {
          personeroId: personero._id,
          action: 'reserve',
          localId: idLocal,
          ubigeo,
          performedBy,
          notes: `No vacant mesas in local ${idLocal}`,
        },
      ],
      { session }
    );

    return 'reserve';
  }

  // Step 3: Assign first vacant mesa
  const mesa = vacantMesas[0];

  mesa.status = 1;
  mesa.personeroId = personero._id;
  mesa.assignedAt = new Date();
  await mesa.save({ session });

  await Personero.findByIdAndUpdate(
    personero._id,
    {
      assignmentStatus: 'asignado',
      assignedLocalId: idLocal,
      $push: { assignedMesas: mesa.mesa },
    },
    { session }
  );

  await Assignment.create(
    [
      {
        personeroId: personero._id,
        mesa: mesa.mesa,
        action: 'assign',
        localId: idLocal,
        ubigeo,
        performedBy,
      },
    ],
    { session }
  );

  return 'assigned';
}

/**
 * Manual assignment: assign a specific personero to a specific mesa
 */
export async function manualAssign(personeroId, mesaNumber, performedBy) {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const mesa = await Mesa.findOne({ mesa: mesaNumber }).session(session);
    if (!mesa) throw new Error(`Mesa ${mesaNumber} not found`);
    if (mesa.status !== 0) throw new Error(`Mesa ${mesaNumber} is not vacant (status: ${mesa.status})`);

    const personero = await Personero.findById(personeroId).session(session);
    if (!personero) throw new Error('Personero not found');

    // Assign
    mesa.status = 1;
    mesa.personeroId = personero._id;
    mesa.assignedAt = new Date();
    await mesa.save({ session });

    personero.assignmentStatus = 'asignado';
    personero.assignedLocalId = mesa.idLocal;
    personero.assignedMesas.push(mesa.mesa);
    await personero.save({ session });

    await Assignment.create(
      [
        {
          personeroId: personero._id,
          mesa: mesa.mesa,
          action: 'assign',
          localId: mesa.idLocal,
          ubigeo: mesa.ubigeo,
          performedBy,
          notes: 'Manual assignment',
        },
      ],
      { session }
    );

    // Recalculate local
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
 * Confirm a mesa assignment
 */
export async function confirmMesa(mesaNumber, performedBy) {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const mesa = await Mesa.findOne({ mesa: mesaNumber }).session(session);
    if (!mesa) throw new Error(`Mesa ${mesaNumber} not found`);
    if (mesa.status !== 1) throw new Error(`Mesa ${mesaNumber} is not assigned (status: ${mesa.status})`);

    mesa.status = 2;
    mesa.confirmedAt = new Date();
    await mesa.save({ session });

    if (mesa.personeroId) {
      await Personero.findByIdAndUpdate(
        mesa.personeroId,
        { assignmentStatus: 'confirmado' },
        { session }
      );
    }

    await Assignment.create(
      [
        {
          personeroId: mesa.personeroId,
          mesa: mesa.mesa,
          action: 'confirm',
          localId: mesa.idLocal,
          ubigeo: mesa.ubigeo,
          performedBy,
        },
      ],
      { session }
    );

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
 * Unassign a mesa
 */
export async function unassignMesa(mesaNumber, performedBy) {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const mesa = await Mesa.findOne({ mesa: mesaNumber }).session(session);
    if (!mesa) throw new Error(`Mesa ${mesaNumber} not found`);
    if (mesa.status === 0) throw new Error(`Mesa ${mesaNumber} is already vacant`);

    const prevPersoneroId = mesa.personeroId;

    mesa.status = 0;
    mesa.personeroId = null;
    mesa.assignedAt = null;
    mesa.confirmedAt = null;
    await mesa.save({ session });

    if (prevPersoneroId) {
      await Personero.findByIdAndUpdate(
        prevPersoneroId,
        {
          assignmentStatus: 'pendiente',
          $pull: { assignedMesas: mesa.mesa },
        },
        { session }
      );
    }

    await Assignment.create(
      [
        {
          personeroId: prevPersoneroId,
          mesa: mesa.mesa,
          action: 'unassign',
          localId: mesa.idLocal,
          ubigeo: mesa.ubigeo,
          performedBy,
        },
      ],
      { session }
    );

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

/**
 * Recalculate a single local's aggregate stats
 */
async function recalculateLocal(ubigeo, idLocal, session) {
  const [stats] = await Mesa.aggregate([
    { $match: { ubigeo, idLocal } },
    {
      $group: {
        _id: null,
        totalMesas: { $sum: 1 },
        totalElectores: { $sum: '$electores' },
        mesasVacias: { $sum: { $cond: [{ $eq: ['$status', 0] }, 1, 0] } },
        mesasAsignadas: { $sum: { $cond: [{ $eq: ['$status', 1] }, 1, 0] } },
        mesasConfirmadas: { $sum: { $cond: [{ $eq: ['$status', 2] }, 1, 0] } },
      },
    },
  ]).session(session);

  if (stats) {
    await Local.findOneAndUpdate(
      { ubigeo, idLocal },
      {
        totalMesas: stats.totalMesas,
        totalElectores: stats.totalElectores,
        mesasVacias: stats.mesasVacias,
        mesasAsignadas: stats.mesasAsignadas,
        mesasConfirmadas: stats.mesasConfirmadas,
      },
      { session }
    );
  }
}

/**
 * Recalculate all locals' aggregate stats
 */
async function recalculateAllLocals(session) {
  const localStats = await Mesa.aggregate([
    {
      $group: {
        _id: { ubigeo: '$ubigeo', idLocal: '$idLocal' },
        totalMesas: { $sum: 1 },
        totalElectores: { $sum: '$electores' },
        mesasVacias: { $sum: { $cond: [{ $eq: ['$status', 0] }, 1, 0] } },
        mesasAsignadas: { $sum: { $cond: [{ $eq: ['$status', 1] }, 1, 0] } },
        mesasConfirmadas: { $sum: { $cond: [{ $eq: ['$status', 2] }, 1, 0] } },
      },
    },
  ]).session(session);

  const bulkOps = localStats.map((s) => ({
    updateOne: {
      filter: { ubigeo: s._id.ubigeo, idLocal: s._id.idLocal },
      update: {
        totalMesas: s.totalMesas,
        totalElectores: s.totalElectores,
        mesasVacias: s.mesasVacias,
        mesasAsignadas: s.mesasAsignadas,
        mesasConfirmadas: s.mesasConfirmadas,
      },
    },
  }));

  if (bulkOps.length > 0) {
    await Local.bulkWrite(bulkOps, { session });
  }
}
