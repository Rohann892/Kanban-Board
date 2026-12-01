import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import connectToDb from "./config/db.js";
import eventRoutes from "./routes/event.route.js";
import taskRoutes from "./routes/task.route.js";
import { errorHandler, notFound } from "./middlewares/errorHandler.js";

dotenv.config();

const app = express();
const port = process.env.PORT || 8000;

const configuredOrigins = (
    process.env.CORS_ORIGIN ||
    process.env.CLIENT_URL ||
    "http://localhost:5173"
)
    .split(",")
    .map((origin) => origin.trim().replace(/\/+$/, ""))
    .filter(Boolean);

const allowedOrigins = new Set(["http://localhost:5173", ...configuredOrigins]);

app.use(
    cors({
        origin: (origin, callback) => {
            if (!origin) {
                return callback(null, true);
            }

            const normalizedOrigin = origin.replace(/\/+$/, "");
            if (allowedOrigins.has(normalizedOrigin)) {
                return callback(null, true);
            }

            const error = new Error(`CORS blocked for origin: ${origin}`);
            error.statusCode = 403;
            return callback(error);
        },
        methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
        allowedHeaders: ["Content-Type", "x-simulate-failure"],
    })
);

app.use(express.json());

app.get("/health", (_req, res) => {
    res.status(200).json({ status: "ok" });
});

// routes
app.use("/api", taskRoutes);
app.use("/api", eventRoutes);

app.use(notFound);
app.use(errorHandler);

const startServer = async () => {
    await connectToDb();
    app.listen(port, () => {
        console.log(`Server is listening on port ${port}`);
    });
};

startServer();
