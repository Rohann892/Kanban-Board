
export const errorHandler = (err, req, res, next) => {

    if (res.headersSent) {
        return next(err);
    }

    let statusCode = err.statusCode || err.status || 500;
    let message = err.message || "Internal Server Error";

    // Invalid MongoDB Object ID or field type
    if (err.name === "CastError") {
        statusCode = 400;
        message = "Invalid field value or task ID";
    }

    // Mongoose validation error
    if (err.name === "ValidationError") {
        statusCode = 400;

        message = Object.values(err.errors)
            .map(error => error.message)
            .join(", ");
    }

    // MongoDB duplicate key error
    if (err.code === 11000) {
        statusCode = 409;
        message = "Duplicate field value";
    }

    console.error(err);

    return res.status(statusCode).json({
        success: false,
        message: statusCode >= 500 &&
            process.env.NODE_ENV === "production"
            ? "Internal Server Error"
            : message,

        ...(process.env.NODE_ENV === "development" && {
            stack: err.stack
        })
    });
};


export const notFound = (req, res, next) => {

    const error = new Error(
        `Route not found: ${req.originalUrl}`
    );

    error.statusCode = 404;

    next(error);
};