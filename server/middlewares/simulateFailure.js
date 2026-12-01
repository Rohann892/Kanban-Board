
export const simulateFailure = (req, res, next) => {

    const failureRate = Number(
        process.env.API_FAILURE_RATE || 0
    );

    const forceFailure =
        req.headers["x-simulate-failure"] === "true";

    const isEnabled =
        process.env.ENABLE_FAILURE_SIMULATION === "true";

    if (
        isEnabled &&
        (forceFailure || Math.random() < failureRate)
    ) {
        const error = new Error(
            "Simulated API failure. Please try again."
        );

        error.statusCode = 503;

        return next(error);
    }

    next();
};
