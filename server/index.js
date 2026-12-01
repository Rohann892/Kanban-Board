import express from 'express';
import dotenv from 'dotenv';
import connectToDb from './config/db.js';
import eventRoutes from "./routes/event.route.js";
import taskRoutes from "./routes/task.route.js"
import cors from 'cors';
import {
    errorHandler,
    notFound
} from "./middlewares/errorHandler.js";

dotenv.config();

const app = express();
const port = process.env.PORT || 8000;

app.use(cors({
    origin: "http://localhost:5173",
    methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "x-simulate-failure"]
}));
app.use(express.json());

// routes
app.use("/api", taskRoutes);
app.use("/api", eventRoutes);

app.use(notFound);
app.use(errorHandler);

app.listen(port, () => {
    connectToDb();
    console.log(`server is listening at the ${port}`);
})