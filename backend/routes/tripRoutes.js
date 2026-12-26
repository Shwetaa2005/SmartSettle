import express from 'express';
import {
  createTrip, getTripById, joinTrip, joinStatus, listRequests, answerRequest,
  listMyTrips, manageTrip, removeMember, deleteExpense, changeCode, unblockMember,
  updateUpi, editExpense, addGuest
} from '../controllers/tripController.js';

const router = express.Router();

router.get('/', listMyTrips);
router.post('/', createTrip);
router.get('/:tripId/manage', manageTrip);
router.delete('/:tripId/members/:memberId', removeMember);
router.delete('/:tripId/expenses/:expenseId', deleteExpense);
router.post('/:tripId/code', changeCode);
router.get('/:tripId', getTripById);
router.post('/:tripId/join', joinTrip);
router.get('/:tripId/status', joinStatus);
router.get('/:tripId/requests', listRequests);
router.post('/:tripId/requests/:requestId', answerRequest);
router.post('/:tripId/blocked/:memberId', unblockMember);
router.put('/:tripId/upi', updateUpi);
router.put('/:tripId/expenses/:expenseId', editExpense);
router.post('/:tripId/guests', addGuest);

export default router;
