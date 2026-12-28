import { randomBytes } from 'crypto';
import Trip from '../models/Trip.js';
import { calculateMinSettlements } from '../utils/settlementEngine.js';
import { findMember, publicParticipants, publicTrip, byCode, liveExpenses } from '../utils/access.js';

const handle = (fn) => async (req, res) => {
  try {
    await fn(req, res);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
};
const fail = (res, code, error) => res.status(code).json({ error });
const same = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();

export const createTrip = handle(async (req, res) => {
  const { tripId, title, hostName, hostUpiId } = req.body;
  if (!tripId || !title || !hostName?.trim()) return fail(res, 400, 'Trip code, title and name are required');
  if (await Trip.exists(byCode(tripId))) return fail(res, 400, 'Trip ID already exists. Try another.');

  const { uid, email } = req.user;
  const trip = await Trip.create({
    tripId,
    title,
    hostId: uid,
    participants: [{ userId: uid, email, name: hostName, upiId: hostUpiId || null }],
  });
  res.status(201).json({ success: true, trip: publicTrip(trip) });
});

export const getTripById = handle(async (req, res) => {
  const trip = await Trip.findOne(byCode(req.params.tripId));
  if (!trip) return fail(res, 404, 'Trip not found');
  if (!findMember(trip, req.user.uid)) return fail(res, 403, 'You are not a member of this trip');

  res.json({
    success: true,
    trip: publicTrip(trip),
    optimizedSettlements: calculateMinSettlements(trip.participants, trip.expenses),
  });
});

export const joinTrip = handle(async (req, res) => {
  const { uid, email } = req.user;
  const trip = await Trip.findOne({ tripId: req.params.tripId });
  if (!trip) return fail(res, 404, 'Trip not found');

  const member = findMember(trip, uid);
  if (member) return res.json({ success: true, status: 'approved', name: member.name, upiId: member.upiId });
  if (trip.joinRequests.some((r) => r.userId === uid)) return res.json({ success: true, status: 'pending' });

  if (trip.formerMembers.some((p) => p.userId === uid)) {
    return fail(res, 403, 'You were removed from this trip by the host.');
  }
  const name = req.body.name?.trim();
  if (!name) return fail(res, 400, 'Name is required');
  if ([...trip.participants.filter((p) => !p.isGuest), ...trip.joinRequests, ...trip.formerMembers.filter((p) => p.userId !== uid)].some((p) => same(p.name, name))) {
    return fail(res, 400, 'That name is already used in this trip. Try another.');
  }
  trip.joinRequests.push({ userId: uid, email, name, upiId: req.body.upiId || null });
  await trip.save();
  res.json({ success: true, status: 'pending' });
});

export const joinStatus = handle(async (req, res) => {
  const trip = await Trip.findOne(byCode(req.params.tripId));
  const member = findMember(trip, req.user.uid);
  if (member) return res.json({ status: 'approved', name: member.name, upiId: member.upiId });
  const waiting = trip?.joinRequests.some((r) => r.userId === req.user.uid);
  res.json({ status: waiting ? 'pending' : 'declined' });
});

export const listRequests = handle(async (req, res) => {
  const trip = await Trip.findOne(byCode(req.params.tripId));
  if (trip?.hostId !== req.user.uid) return fail(res, 403, 'Host only');
  res.json({ requests: trip.joinRequests.map(({ _id, name, email }) => ({ _id, name, email })) });
});

export const answerRequest = handle(async (req, res) => {
  const { tripId, requestId } = req.params;
  const trip = await Trip.findOne(byCode(tripId));
  if (trip?.hostId !== req.user.uid) return fail(res, 403, 'Host only');
  const request = trip.joinRequests.id(requestId);
  if (!request) return fail(res, 404, 'Request not found');

  if (req.body.approve) {
    const { userId, email, name, upiId } = request;
    const guest = req.body.guestId && trip.participants.id(req.body.guestId);
    if (guest?.isGuest) {
      // Link the account to the guest, keeping the guest's name and history
      Object.assign(guest, { userId, email, isGuest: false, upiId: upiId || guest.upiId });
    } else if (trip.participants.some((p) => same(p.name, name))) {
      return fail(res, 400, 'That name belongs to a guest. Link them or decline.');
    } else {
      trip.participants.push({ userId, email, name, upiId });
    }
    trip.formerMembers = trip.formerMembers.filter((p) => p.userId !== userId);
  }
  trip.joinRequests.pull(requestId);
  await trip.save();
  req.app.get('io').to(trip.tripId).emit('participants_updated', { participants: publicParticipants(trip) });
  res.json({ success: true });
});

export const listMyTrips = handle(async (req, res) => {
  const { uid } = req.user;
  const trips = await Trip.find({ 'participants.userId': uid }).sort({ updatedAt: -1 });
  res.json({
    success: true,
    trips: trips.map((t) => {
      const me = findMember(t, uid);
      const balance = calculateMinSettlements(t.participants, t.expenses)
        .reduce((sum, s) => sum + (s.to === me.name ? s.amount : 0) - (s.from === me.name ? s.amount : 0), 0);
      return {
        tripId: t.tripId, title: t.title, name: me.name, upiId: me.upiId,
        isHost: t.hostId === uid, members: t.participants.length,
        waiting: t.hostId === uid ? t.joinRequests.length : 0, // host only
        balance,
      };
    }),
  });
});

// ---- Host controls ----
const asHost = (fn) => handle(async (req, res) => {
  const trip = await Trip.findOne(byCode(req.params.tripId));
  if (trip?.hostId !== req.user.uid) return fail(res, 403, 'Host only');
  await fn(req, res, trip, req.app.get('io'));
});

const sendExpenses = (io, trip) =>
  io.to(trip.tripId).emit('expense_updated', {
    allExpenses: liveExpenses(trip),
    settlements: calculateMinSettlements(trip.participants, trip.expenses),
  });

export const manageTrip = asHost(async (req, res, trip) => {
  res.json({
    members: trip.participants
      .filter((p) => p.userId !== trip.hostId)
      .map(({ _id, name, email }) => ({ _id, name, email })),
    expenses: liveExpenses(trip),
    blocked: trip.formerMembers.map(({ _id, name, email }) => ({ _id, name, email })),
  });
});

export const removeMember = asHost(async (req, res, trip, io) => {
  const member = trip.participants.id(req.params.memberId);
  if (!member || member.userId === trip.hostId) return fail(res, 400, 'Cannot remove this person');

  if (member.isGuest) {
    const used =
      liveExpenses(trip).some((e) => e.paidBy === member.name || e.splitAmong.includes(member.name)) ||
      trip.settlementRequests.some((s) => s.status !== 'rejected' && [s.from, s.to].includes(member.name));
    if (used) return fail(res, 400, 'This guest has expenses or payments');
    trip.participants.pull(member._id);
    await trip.save();
    io.to(trip.tripId).emit('participants_updated', { participants: publicParticipants(trip) });
    return res.json({ success: true });
  }

  const { userId, email, name, upiId } = member;
  trip.formerMembers.push({ userId, email, name, upiId });
  trip.participants.pull(member._id);
  trip.settlementRequests.forEach((s) => {
    if (s.status === 'awaiting_confirmation' && (s.from === name || s.to === name)) s.status = 'rejected';
  });
  await trip.save();

  const sockets = await io.in(trip.tripId).fetchSockets();
  sockets
    .filter((s) => s.data.user.uid === userId)
    .forEach((s) => {
      s.emit('removed');
      s.leave(trip.tripId);
  });
  io.to(trip.tripId).emit('participants_updated', { participants: publicParticipants(trip) });
  io.to(trip.tripId).emit('settlement_requests_updated', { settlementRequests: trip.settlementRequests });
  res.json({ success: true });
});

export const deleteExpense = asHost(async (req, res, trip, io) => {
  const expense = trip.expenses.find((e) => e.expenseId === req.params.expenseId);
  if (!expense) return fail(res, 404, 'Expense not found');
  expense.deletedAt = new Date();
  expense.deletedBy = findMember(trip, req.user.uid).name;
  await trip.save();
  sendExpenses(io, trip);
  res.json({ success: true });
});

export const changeCode = asHost(async (req, res, trip, io) => {
  const old = trip.tripId;
  const code = `TRIP-${randomBytes(4).toString('hex').toUpperCase()}`;
  trip.previousCodes.push(old);
  trip.tripId = code;
  await trip.save();
  io.in(old).socketsJoin(code);
  io.in(code).socketsLeave(old);
  res.json({ success: true, tripId: code });
});

export const unblockMember = asHost(async (req, res, trip, io) => {
  const person = trip.formerMembers.id(req.params.memberId);
  if (!person) return fail(res, 404, 'Person not found');

  const { userId, email, name, upiId } = person;
  trip.participants.push({ userId, email, name, upiId });
  trip.formerMembers.pull(person._id);
  await trip.save();

  io.to(trip.tripId).emit('participants_updated', { participants: publicParticipants(trip) });
  res.json({ success: true });
});

export const updateUpi = handle(async (req, res) => {
  const upiId = req.body.upiId?.trim() || null;
  if (upiId && !/^[\w.-]{2,}@[a-zA-Z][\w.-]+$/.test(upiId)) return fail(res, 400, 'Invalid UPI ID');

  const trip = await Trip.findOne(byCode(req.params.tripId));
  const me = findMember(trip, req.user.uid);
  if (!me) return fail(res, 403, 'You are not a member of this trip');

  me.upiId = upiId;
  await trip.save();
  req.app.get('io').to(trip.tripId).emit('participants_updated', { participants: publicParticipants(trip) });
  res.json({ success: true });
});


export const editExpense = handle(async (req, res) => {
  const trip = await Trip.findOne(byCode(req.params.tripId));
  const me = findMember(trip, req.user.uid);
  if (!me) return fail(res, 403, 'You are not a member of this trip');

  const expense = trip.expenses.find((e) => e.expenseId === req.params.expenseId && !e.deletedAt);
  if (!expense) return fail(res, 404, 'Expense not found');
  if (expense.isSettlement || expense.addedBy !== me.name) {
    return fail(res, 403, 'Only the person who added this can edit it');
  }

  const { description, amount, paidBy, splitAmong } = req.body;
  const names = new Set(trip.participants.map((p) => p.name));
  if (!description?.trim() || !(amount > 0) || !names.has(paidBy) ||
      !splitAmong?.length || !splitAmong.every((n) => names.has(n))) {
    return fail(res, 400, 'Invalid expense details');
  }

  expense.editHistory.push({
    description: expense.description, amount: expense.amount,
    paidBy: expense.paidBy, splitAmong: [...expense.splitAmong], at: new Date(),
  });
  Object.assign(expense, { description, amount, paidBy, splitAmong, editedAt: new Date() });
  await trip.save();
  sendExpenses(req.app.get('io'), trip);
  res.json({ success: true });
});

export const addGuest = asHost(async (req, res, trip, io) => {
  const name = req.body.name?.trim();
  if (!name) return fail(res, 400, 'Name is required');
  if ([...trip.participants, ...trip.joinRequests, ...trip.formerMembers].some((p) => same(p.name, name))) {
    return fail(res, 400, 'That name is already used in this trip');
  }
  trip.participants.push({ name, isGuest: true });
  await trip.save();
  io.to(trip.tripId).emit('participants_updated', { participants: publicParticipants(trip) });
  res.json({ success: true });
});