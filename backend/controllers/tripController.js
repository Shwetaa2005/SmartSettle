import Trip from '../models/Trip.js';
import { calculateMinSettlements } from '../utils/settlementEngine.js';
import { findMember, publicParticipants, publicTrip } from '../utils/access.js';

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
  if (await Trip.exists({ tripId })) return fail(res, 400, 'Trip ID already exists. Try another.');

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
  const trip = await Trip.findOne({ tripId: req.params.tripId });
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
  const name = req.body.name?.trim();
  const trip = await Trip.findOne({ tripId: req.params.tripId });
  if (!trip) return fail(res, 404, 'Trip not found');

  const member = findMember(trip, uid);
  if (member) return res.json({ success: true, status: 'approved', name: member.name, upiId: member.upiId });
  if (trip.joinRequests.some((r) => r.userId === uid)) return res.json({ success: true, status: 'pending' });

  if (!name) return fail(res, 400, 'Name is required');
  if ([...trip.participants, ...trip.joinRequests].some((p) => same(p.name, name))) {
    return fail(res, 400, 'That name is already used in this trip. Try another.');
  }
  trip.joinRequests.push({ userId: uid, email, name, upiId: req.body.upiId || null });
  await trip.save();
  res.json({ success: true, status: 'pending' });
});

export const joinStatus = handle(async (req, res) => {
  const trip = await Trip.findOne({ tripId: req.params.tripId });
  const member = findMember(trip, req.user.uid);
  if (member) return res.json({ status: 'approved', name: member.name, upiId: member.upiId });
  const waiting = trip?.joinRequests.some((r) => r.userId === req.user.uid);
  res.json({ status: waiting ? 'pending' : 'declined' });
});

export const listRequests = handle(async (req, res) => {
  const trip = await Trip.findOne({ tripId: req.params.tripId });
  if (trip?.hostId !== req.user.uid) return fail(res, 403, 'Host only');
  res.json({ requests: trip.joinRequests.map(({ _id, name, email }) => ({ _id, name, email })) });
});

export const answerRequest = handle(async (req, res) => {
  const { tripId, requestId } = req.params;
  const trip = await Trip.findOne({ tripId });
  if (trip?.hostId !== req.user.uid) return fail(res, 403, 'Host only');
  const request = trip.joinRequests.id(requestId);
  if (!request) return fail(res, 404, 'Request not found');

  if (req.body.approve) {
    const { userId, email, name, upiId } = request;
    trip.participants.push({ userId, email, name, upiId });
  }
  trip.joinRequests.pull(requestId);
  await trip.save();
  req.app.get('io').to(tripId).emit('participants_updated', { participants: publicParticipants(trip) });
  res.json({ success: true });
});


export const listMyTrips = handle(async (req, res) => {
  const { uid } = req.user;
  const trips = await Trip.find({ 'participants.userId': uid }).sort({ updatedAt: -1 });
  res.json({
    success: true,
    trips: trips.map((t) => {
      const me = findMember(t, uid);
      return {
        tripId: t.tripId,
        title: t.title,
        name: me.name,
        upiId: me.upiId,
        isHost: t.hostId === uid,
        members: t.participants.length,
      };
    }),
  });
});