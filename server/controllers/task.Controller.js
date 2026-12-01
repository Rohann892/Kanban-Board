import Task from "../models/task.js";
import mongoose from "mongoose";
import { reorderTask } from "../utils/taskPosition.js";
import { broadcastEvent } from "../services/sseService.js";

const VALID_STATUSES = ["Backlog", "Todo", "In Progress", "Done"];
const VALID_PRIORITIES = ["low", "medium", "high"];

// 1. Get all tasks
export const getBoard = async (_req, res) => {
    try {
        const tasks = await Task.find().sort({
            status: 1,
            position: 1,
        });

        return res.status(200).json(tasks);
    } catch (error) {
        return res.status(500).json({
            message: error.message,
        });
    }
};

// 2. Create a new task
export const createTask = async (req, res) => {
    try {
        const {
            title,
            description = "",
            priority = "medium",
            assignee = "",
            status = "Backlog",
        } = req.body ?? {};

        if (typeof title !== "string" || !title.trim()) {
            return res.status(400).json({
                message: "Task title is required",
            });
        }

        if (!VALID_STATUSES.includes(status)) {
            return res.status(400).json({
                message: "Invalid status",
            });
        }

        if (!VALID_PRIORITIES.includes(priority)) {
            return res.status(400).json({
                message: "Invalid priority",
            });
        }

        if (typeof description !== "string" || typeof assignee !== "string") {
            return res.status(400).json({
                message: "Description and assignee must be strings",
            });
        }

        const lastTask = await Task.findOne({ status }).sort({ position: -1 });
        const position = lastTask ? lastTask.position + 1 : 0;

        const task = await Task.create({
            title: title.trim(),
            description: description.trim(),
            priority,
            assignee: assignee.trim(),
            status,
            position,
        });

        // Broadcast newly created task after DB write succeeds
        broadcastEvent("task:created", task);

        return res.status(201).json(task);
    } catch (error) {
        return res
            .status(error.name === "ValidationError" ? 400 : 500)
            .json({
                message: error.message,
            });
    }
};

// 3. Update an existing task
export const updateTask = async (req, res) => {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
        return res.status(400).json({
            message: "Invalid task ID",
        });
    }

    const body = req.body ?? {};
    const allowedFields = [
        "title",
        "description",
        "priority",
        "assignee",
        "status",
        "position",
    ];

    if (!allowedFields.some((field) => Object.hasOwn(body, field))) {
        return res.status(400).json({
            message: "No valid fields to update",
        });
    }

    const { title, description, priority, assignee, status, position } = body;

    if (title !== undefined && (typeof title !== "string" || !title.trim())) {
        return res.status(400).json({
            message: "Task title cannot be empty",
        });
    }

    if (description !== undefined && typeof description !== "string") {
        return res.status(400).json({
            message: "Invalid description",
        });
    }

    if (assignee !== undefined && typeof assignee !== "string") {
        return res.status(400).json({
            message: "Invalid assignee",
        });
    }

    if (priority !== undefined && !VALID_PRIORITIES.includes(priority)) {
        return res.status(400).json({
            message: "Invalid priority",
        });
    }

    if (status !== undefined && !VALID_STATUSES.includes(status)) {
        return res.status(400).json({
            message: "Invalid status",
        });
    }

    if (
        position !== undefined &&
        (!Number.isInteger(position) || position < 0)
    ) {
        return res.status(400).json({
            message: "Invalid position",
        });
    }

    let session;

    try {
        session = await mongoose.startSession();

        let updatedTask;

        await session.withTransaction(async () => {
            const task = await Task.findById(id).session(session);

            if (!task) {
                const error = new Error("Task not found");
                error.statusCode = 404;
                throw error;
            }

            // Handle drag and drop or column change
            if (status !== undefined || position !== undefined) {
                const newStatus = status ?? task.status;

                let newPosition = position;

                if (newPosition === undefined) {
                    newPosition =
                        newStatus !== task.status
                            ? await Task.countDocuments({
                                  status: newStatus,
                              }).session(session)
                            : task.position;
                }

                await reorderTask(task, newStatus, newPosition, session);
            }

            // Update other task details
            if (title !== undefined) task.title = title.trim();
            if (description !== undefined) task.description = description.trim();
            if (priority !== undefined) task.priority = priority;
            if (assignee !== undefined) task.assignee = assignee.trim();

            updatedTask = await task.save({ session });
        });

        // Broadcast only after transaction commits
        broadcastEvent("board:updated", {
            id: updatedTask.id,
        });

        return res.status(200).json(updatedTask);
    } catch (error) {
        return res
            .status(
                error.statusCode ||
                    (error.name === "ValidationError" ||
                    error.name === "CastError"
                        ? 400
                        : 500)
            )
            .json({
                message: error.message,
            });
    } finally {
        if (session) {
            await session.endSession();
        }
    }
};

// 4. Delete a task
export const deleteTask = async (req, res) => {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
        return res.status(400).json({
            message: "Invalid task ID",
        });
    }

    let session;

    try {
        session = await mongoose.startSession();

        await session.withTransaction(async () => {
            const task = await Task.findById(id).session(session);

            if (!task) {
                const error = new Error("Task not found");
                error.statusCode = 404;
                throw error;
            }

            const { status, position } = task;

            // Delete the task
            await Task.deleteOne({ _id: id }, { session });

            // Rearrange remaining task positions
            await Task.updateMany(
                {
                    status,
                    position: { $gt: position },
                },
                {
                    $inc: { position: -1 },
                },
                { session }
            );
        });

        // Broadcast only after transaction commits
        broadcastEvent("task:deleted", { id });
        broadcastEvent("board:updated", { id });

        return res.status(200).json({
            message: "Task deleted successfully",
            id,
        });
    } catch (error) {
        return res.status(error.statusCode || 500).json({
            message: error.message,
        });
    } finally {
        if (session) {
            await session.endSession();
        }
    }
};
