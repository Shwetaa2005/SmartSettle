export const findMember = (trip, uid) => trip?.participants.find((p) => p.userId === uid);

// Never send account IDs or emails to other members
export const publicParticipants = (trip) =>
  trip.participants.map(({ _id, name, upiId }) => ({ _id, name, upiId }));

export const publicTrip = (trip) => {
  const { hostId, joinRequests, ...rest } = trip.toObject();
  return { ...rest, participants: publicParticipants(trip) };
};
