import { withTaskLock } from "../utils/taskLock.js";

export const taskLockMiddleware = (controller) => {
    return async (req, res, next) => {
        try {
            await withTaskLock(async () => {
                await controller(req, res, next);
            });
        } catch (error) {
            next(error);
        }
    };
};