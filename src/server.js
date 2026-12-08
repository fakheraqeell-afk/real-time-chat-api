import dotenv from "dotenv";
import http from "http";
import { Server } from "socket.io";

import app from "./app.js";
import { AppDataSource } from "./config/data-source.js";
import { initializeSocket } from "./sockets/socket.js";

dotenv.config();

const PORT = process.env.PORT || 3000;

const server = http.createServer(app);

const io = new Server(server, {
    cors: {
        origin: "*"
    }
});

app.set("io", io);

AppDataSource.initialize()
    .then(() => {
        console.log("MongoDB connected successfully");

        initializeSocket(io);

        server.listen(PORT, () => {
            console.log(`Server running on port ${PORT}`);
        });
    })
    .catch((error) => {
        console.error("Database connection error:", error);
        process.exit(1);
    });
