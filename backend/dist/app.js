import { createServer } from "node:http";
import express from "express";
import { Server } from "socket.io";
const app = express();
const server = createServer(app);
const port = 4000;
const io = new Server(server);
io.on("connection", () => {
    console.log(`Connected`);
});
server.listen(port, () => {
    console.log(`Server is working on port:${port}`);
});
//# sourceMappingURL=app.js.map