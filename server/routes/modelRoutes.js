// server/routes/modelRoutes.js
import express from "express";
import verifyToken from "../middleware/authMiddleware.js";
import { recommendActivities, recommendHotels, recommendFlights, recommendTrains, generateAndSave, refineAndSave } from "../controllers/modelController.js";

const router = express.Router();

router.use(verifyToken);

router.get("/activities", recommendActivities);  // ?city=Paris&budget=moderate
router.get("/hotels",     recommendHotels);      // ?city=Paris&budget=moderate
router.get("/flights",    recommendFlights);     // ?from=Mumbai&to=Delhi
router.get("/trains",     recommendTrains);      // ?from=Mumbai&to=Delhi
router.post("/generate",  generateAndSave);      // { source, destination, days, budget, preferences }
router.post("/refine",    refineAndSave);        // { tripId, instruction }

export default router;
