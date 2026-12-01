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
        _id: { $ne: task._id },
    }).session(session);

    newPosition = Math.max(0, Math.min(newPosition, count));

    if (oldStatus === newStatus) {
        if (newPosition < oldPosition) {
            await Task.updateMany(
                {
                    status: oldStatus,
                    position: {
                        $gte: newPosition,
                        $lt: oldPosition,
                    },
                    _id: { $ne: task._id },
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
                        $lte: newPosition,
                    },
                    _id: { $ne: task._id },
                },
                { $inc: { position: -1 } },
                { session }
            );
        }
    } else {
        await Task.updateMany(
            {
                status: oldStatus,
                position: { $gt: oldPosition },
            },
            { $inc: { position: -1 } },
            { session }
        );

        await Task.updateMany(
            {
                status: newStatus,
                position: { $gte: newPosition },
            },
            { $inc: { position: 1 } },
            { session }
        );
    }

    task.status = newStatus;
    task.position = newPosition;

    return task;
};
