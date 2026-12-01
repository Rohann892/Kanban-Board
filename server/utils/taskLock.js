
let taskQueue = Promise.resolve();

export const withTaskLock = (operation) => {

    const result = taskQueue.then(operation);

    taskQueue = result.catch(() => { });

    return result;
};
