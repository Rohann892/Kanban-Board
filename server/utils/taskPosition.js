import Task from "../models/task.js";

export const reorderTask = async (
    task,
    newStatus,
    newPosition,
    session
) => {

    const oldStatus = task.status;
    const oldPosition = task.position;

    const count = await Task.countDocuments({
        status: newStatus,
        _id: { $ne: task._id }
    }).session(session);

    newPosition = Math.max(
        0,
        Math.min(newPosition, count)
    );

    if (oldStatus === newStatus) {

        if (newPosition < oldPosition) {

            await Task.updateMany(
                {
                    status: oldStatus,
                    position: {
                        $gte: newPosition,
                        $lt: oldPosition
                    },
                    _id: { $ne: task._id }
                },
                { $inc: { position: 1 } },
                { session }
            );

        } else if (newPosition > oldPosition) {

            await Task.updateMany(
                {
                    status: oldStatus,
                    position: {
                        $gt: oldPosition,
                        $lte: newPosition
                    },
                    _id: { $ne: task._id }
                },
                { $inc: { position: -1 } },
                { session }
            );
        }

    } else {

        await Task.updateMany(
            {
                status: oldStatus,
                position: { $gt: oldPosition }
            },
            { $inc: { position: -1 } },
            { session }
        );


        await Task.updateMany(
            {
                status: newStatus,
                position: { $gte: newPosition }
            },
            { $inc: { position: 1 } },
            { session }
        );
    }

    task.status = newStatus;
    task.position = newPosition;

    return task;
};



export const updateTask = async (req, res) => {

    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
        return res.status(400).json({
            message: "Invalid task ID"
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

            // Validate status
            const validStatuses = [
                "Backlog",
                "Todo",
                "In Progress",
                "Done"
            ];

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

        return res.status(200).json(updatedTask);

    } catch (error) {

        return res.status(
            error.statusCode ||
            (error.name === "ValidationError" ? 400 : 500)
        ).json({
            message: error.message
        });

    } finally {
        if (session) {
            await session.endSession();
        }
    }
};

