
import express from "express";

import {
    streamEvents
} from "../controllers/eventController.js";

const router = express.Router();

router.get("/events", streamEvents);

export default router;
