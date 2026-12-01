import {
    addClient,
    removeClient,
    getClientCount,
} from "../services/sseService.js";

export const streamEvents = (req, res) => {
    // Set SSE headers
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("X-Accel-Buffering", "no");

    res.flushHeaders();

    // Register the client
    addClient(res);

    console.log(`Client connected. Total: ${getClientCount()}`);

    // Send initial connection event
    res.write(
        `event: connected\ndata: ${JSON.stringify({
            message: "Connected to Kanban events",
        })}\n\n`
    );

    let closed = false;
    const cleanup = () => {
        if (closed) return;
        closed = true;
        clearInterval(heartbeat);
        removeClient(res);
        console.log(`Client disconnected. Total: ${getClientCount()}`);
    };

    // Keep the connection alive
    const heartbeat = setInterval(() => {
        if (res.writableEnded || res.destroyed) {
            cleanup();
            return;
        }
        try {
            res.write(": heartbeat\n\n");
        } catch {
            cleanup();
        }
    }, 25000);

    // Remove the client on disconnect
    req.on("close", cleanup);
    res.on("close", cleanup);
};
