import express from "express";

import {
    getBoard,
    createTask,
    updateTask,
    deleteTask
} from "../controllers/task.Controller.js";

import {
    simulateFailure
} from "../middlewares/simulateFailure.js";

import {
    taskLockMiddleware
} from "../middlewares/taskLockMiddleware.js";

const router = express.Router();

router.get("/board", getBoard);

router.post(
    "/tasks",
    simulateFailure,
    taskLockMiddleware(createTask)
);

router.patch(
    "/tasks/:id",
    simulateFailure,
    taskLockMiddleware(updateTask)
);

router.delete(
    "/tasks/:id",
    simulateFailure,
    taskLockMiddleware(deleteTask)
);

export default router;