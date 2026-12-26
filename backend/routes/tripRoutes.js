import express from 'express';
import {
  createTrip, getTripById, joinTrip, joinStatus, listRequests, answerRequest, listMyTrips,
} from '../controllers/tripController.js';

const router = express.Router();

router.post('/', createTrip);
router.get('/:tripId', getTripById);
router.post('/:tripId/join', joinTrip);
router.get('/:tripId/status', joinStatus);
router.get('/:tripId/requests', listRequests);
router.post('/:tripId/requests/:requestId', answerRequest);
router.get('/', listMyTrips);

export default router;
