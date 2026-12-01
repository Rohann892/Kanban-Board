
import express from "express";

import {
    getBoard,
    createTask,
    updateTask,
    deleteTask
} from "../controllers/taskController.js";

import {
    simulateFailure
} from "../middleware/simulateFailure.js";

import {
    taskLockMiddleware
} from "../middleware/taskLockMiddleware.js";

const router = express.Router();

// Fetch board
router.get("/board", getBoard);

// Create task
router.post(
    "/tasks",
    simulateFailure,
    taskLockMiddleware(createTask)
);

// Update task
router.patch(
    "/tasks/:id",
    simulateFailure,
    taskLockMiddleware(updateTask)
);

// Delete task
router.delete(
    "/tasks/:id",
    simulateFailure,
    taskLockMiddleware(deleteTask)
);

export default router;
