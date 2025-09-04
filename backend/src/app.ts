import express from "express";
import { createServer } from "node:http";

import { Server } from "socket.io";

const app = express();

const server = createServer(app);
const port = 3000;

const io = new Server(server, {
  cors: {
    origin: "http://localhost:5173",
  },
});

io.on("connection", (socket) => {
  socket.on("joinRoom", (data: { roomId: string }) => {
    const { roomId } = data;

    io.to(roomId).emit("someoneJoined", { remoteSocketId: socket.id, roomId });

    socket.join(roomId);

    socket.emit("Ijoined");
  });

  socket.on(
    "callUser",
    (data: { to: string; offer: RTCSessionDescriptionInit }) => {
      console.log(data.to, "Gaui");
      io.to(data.to).emit("incommingCall", {
        from: socket.id,
        offer: data.offer,
      });
    }
  );
  socket.on(
    "userAnswered",
    (data: { to: string; ans: RTCSessionDescriptionInit }) => {
      io.to(data.to).emit("getAnswer", { from: socket.id, ans: data.ans });
    }
  );
  socket.on(
    "negotiationNeeded",
    (data: { offer: RTCSessionDescriptionInit; to: string }) => {
      io.to(data.to).emit("acceptNegotiation", {
        from: socket.id,
        offer: data.offer,
      });
    }
  );
  socket.on(
    "negotiationOfferAccepted",
    (data: { to: string; ans: RTCSessionDescriptionInit }) => {
      io.to(data.to).emit("negotiationOfferAccepted", {
        from: socket.id,
        ans: data.ans,
      });
    }
  );
});
server.listen(port, () => {
  console.log(`Server is working on port:${port}`);
});
