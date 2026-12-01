import Task from "../models/task.js";
import mongoose from "mongoose";
import { reorderTask } from "../utils/taskPosition.js";
import { broadcastEvent } from "../services/sseService.js";
// 1. Get all tasks
export const getBoard = async (req, res) => {
    try {
        const tasks = await Task.find().sort({
            position: 1
        });

        return res.status(200).json(tasks);

    } catch (error) {
        return res.status(500).json({
            message: error.message
        });
    }
};

// 2. Create a new task

export const createTask = async (req, res) => {
    try {
        const {
            title,
            description,
            priority,
            assignee,
            status = "Backlog"
        } = req.body;

        const lastTask = await Task.findOne({
            status
        }).sort({ position: -1 });

        const position = lastTask
            ? lastTask.position + 1
            : 0;

        const task = await Task.create({
            title,
            description,
            priority,
            assignee,
            status,
            position
        });

        // Broadcast newly created task
        broadcastEvent("task:created", task);

        return res.status(201).json(task);

    } catch (error) {
        return res.status(
            error.name === "ValidationError" ? 400 : 500
        ).json({
            message: error.message
        });
    }
};



// 3. Update an existing task


export const updateTask = async (req, res) => {

    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
        return res.status(400).json({
            message: "Invalid task ID"
        });
    }

    // Validate request body
    const allowedFields = [
        "title",
        "description",
        "priority",
        "assignee",
        "status",
        "position"
    ];

    if (!allowedFields.some(
        field => Object.hasOwn(req.body ?? {}, field)
    )) {
        return res.status(400).json({
            message: "No valid fields to update"
        });
    }

    let session;

    try {
        session = await mongoose.startSession();

        let updatedTask;

        await session.withTransaction(async () => {

            const task = await Task.findById(id)
                .session(session);

            if (!task) {
                const error = new Error("Task not found");
                error.statusCode = 404;
                throw error;
            }

            const {
                title,
                description,
                priority,
                assignee,
                status,
                position
            } = req.body;

            const validStatuses = [
                "Backlog",
                "Todo",
                "In Progress",
                "Done"
            ];

            // Validate status
            if (
                status !== undefined &&
                !validStatuses.includes(status)
            ) {
                const error = new Error("Invalid status");
                error.statusCode = 400;
                throw error;
            }

            // Validate position
            if (
                position !== undefined &&
                (!Number.isInteger(position) || position < 0)
            ) {
                const error = new Error("Invalid position");
                error.statusCode = 400;
                throw error;
            }

            // Handle drag and drop
            if (
                status !== undefined ||
                position !== undefined
            ) {
                const newStatus = status ?? task.status;

                let newPosition = position;

                if (newPosition === undefined) {
                    newPosition = newStatus !== task.status
                        ? await Task.countDocuments({
                            status: newStatus
                        }).session(session)
                        : task.position;
                }

                await reorderTask(
                    task,
                    newStatus,
                    newPosition,
                    session
                );
            }

            // Update other task details
            if (title !== undefined)
                task.title = title;

            if (description !== undefined)
                task.description = description;

            if (priority !== undefined)
                task.priority = priority;

            if (assignee !== undefined)
                task.assignee = assignee;

            updatedTask = await task.save({ session });

        });

        // NEW: Broadcast after transaction commits
        broadcastEvent("board:updated", {
            id: updatedTask.id
        });

        return res.status(200).json(updatedTask);

    } catch (error) {

        return res.status(
            error.statusCode ||
            (error.name === "ValidationError" ||
                error.name === "CastError" ? 400 : 500)
        ).json({
            message: error.message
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
            message: "Invalid task ID"
        });
    }

    let session;

    try {
        session = await mongoose.startSession();

        await session.withTransaction(async () => {

            const task = await Task.findById(id)
                .session(session);

            if (!task) {
                const error = new Error("Task not found");
                error.statusCode = 404;
                throw error;
            }

            const { status, position } = task;

            // Delete the task
            await Task.deleteOne(
                { _id: id },
                { session }
            );

            // Rearrange remaining task positions
            await Task.updateMany(
                {
                    status,
                    position: { $gt: position }
                },
                {
                    $inc: { position: -1 }
                },
                { session }
            );
        });

        // Broadcast only after transaction commits
        broadcastEvent("task:deleted", { id });

        broadcastEvent("board:updated", { id });

        return res.status(200).json({
            message: "Task deleted successfully",
            id
        });

    } catch (error) {
        return res.status(
            error.statusCode || 500
        ).json({
            message: error.message
        });

    } finally {
        if (session) {
            await session.endSession();
        }
    }
};

