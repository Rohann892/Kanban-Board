import express from "express";

import {
    getBoard,
    createTask,
    updateTask,
    deleteTask
} from "../controllers/taskController.js";

const router = express.Router();

router.get("/board", getBoard);

router.post("/tasks", createTask);

router.patch("/tasks/:id", updateTask);

router.delete("/tasks/:id", deleteTask);

export default router;
