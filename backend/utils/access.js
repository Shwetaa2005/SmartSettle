export const findMember = (trip, uid) => trip?.participants.find((p) => p.userId === uid);

// Never send account IDs or emails to other members
export const publicParticipants = (trip) =>
  trip.participants.map(({ _id, name, upiId, isGuest }) => ({ _id, name, upiId, isGuest }));

export const publicTrip = (trip) => {
  const { hostId, joinRequests, formerMembers, previousCodes, ...rest } = trip.toObject();
  return { ...rest, expenses: liveExpenses(trip), participants: publicParticipants(trip) };
};

// Old codes still work for existing members (and their queued expenses)
export const byCode = (code) => ({ $or: [{ tripId: String(code) }, { previousCodes: String(code) }] });

export const liveExpenses = (trip) => trip.expenses.filter((e) => !e.deletedAt);
