
const clients = new Set();

// Add a new connected client
export const addClient = (res) => {
    clients.add(res);
};

// Remove a disconnected client
export const removeClient = (res) => {
    clients.delete(res);
};

// Broadcast an event to all connected clients
export const broadcastEvent = (type, data) => {

    const event = `event: ${type}\ndata: ${JSON.stringify(data)}\n\n`;

    for (const client of clients) {
        if (client.writableEnded || client.destroyed) {
            clients.delete(client);
            continue;
        }

        try {
            client.write(event);
        } catch (error) {
            clients.delete(client);
        }
    }
};

// Return the number of connected clients
export const getClientCount = () => {
    return clients.size;
};
