import { User, Video } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import useSocket from "./context/useSocket";
import peerService from "./peer/peerServer";

const Room = () => {
  const socket = useSocket();

  const [remoteSocketId, setRemoteSocketId] = useState("");
  const [myStream, setMyStream] = useState<null | MediaStream>(null);

  const myVideoRef = useRef<null | HTMLVideoElement>(null);
  const remoteVideoRef = useRef<null | HTMLVideoElement>(null);

  const sendMediaHandler = (stream: MediaStream) => {
    stream.getTracks().forEach((track) => {
      peerService.peer.addTrack(track, stream);
    });
  };

  const someoneJoined = useCallback((data: { remoteSocketId: string }) => {
    setRemoteSocketId(data.remoteSocketId);
  }, []);

  useEffect(() => {
    (async () => {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: true,
      });
      setMyStream(stream);
      sendMediaHandler(stream);
    })();
  }, []);

  const handleCallUser = useCallback(async () => {
    if (!socket) return;

    const offer = await peerService.createOffer();
    socket.emit("callUser", { offer, to: remoteSocketId });
  }, [socket, remoteSocketId]);

  useEffect(() => {
    if (myStream && myVideoRef.current) myVideoRef.current.srcObject = myStream;
  }, [myStream]);

  const handleIncommingCall = useCallback(
    async ({
      from,
      offer,
    }: {
      from: string;
      offer: RTCSessionDescriptionInit;
    }) => {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: true,
      });

      setMyStream(stream);

      const answer = await peerService.acceptOffer(offer);

      socket?.emit("userAnswered", { ans: answer, to: from });
      sendMediaHandler(stream);
    },
    [socket]
  );

  const getAnswerHandler = useCallback(
    async (data: { from: string; ans: RTCSessionDescriptionInit }) => {
      await peerService.setRemoteDescription(data.ans);
    },
    []
  );

  const handleAcceptNegotiation = useCallback(
    async (data: { from: string; offer: RTCSessionDescriptionInit }) => {
      const { from, offer } = data;
      const ans = await peerService.acceptOffer(offer);
      socket?.emit("negotiationOfferAccepted", { to: from, ans });
    },
    [socket]
  );

  const handleNegotiationOfferAccepted = useCallback(
    async ({ ans }: { from: string; ans: RTCSessionDescriptionInit }) => {
      await peerService.setRemoteDescription(ans);
    },
    []
  );

  useEffect(() => {
    if (!socket) return;

    socket.on("someoneJoined", someoneJoined);
    socket.on("incommingCall", handleIncommingCall);
    socket.on("getAnswer", getAnswerHandler);
    socket.on("acceptNegotiation", handleAcceptNegotiation);
    socket.on("negotiationOfferAccepted", handleNegotiationOfferAccepted);

    return () => {
      socket.off("someoneJoined", someoneJoined);
      socket.off("incommingCall", handleIncommingCall);
      socket.off("getAnswer", getAnswerHandler);
      socket.off("acceptNegotiation", handleAcceptNegotiation);
      socket.off("negotiationOfferAccepted", handleNegotiationOfferAccepted);
    };
  }, [
    socket,
    someoneJoined,
    handleIncommingCall,
    getAnswerHandler,
    handleAcceptNegotiation,
    handleNegotiationOfferAccepted,
  ]);

  const handleGetRemoteMedia = useCallback(async (ev: RTCTrackEvent) => {
    const stream = ev.streams[0];
    if (!remoteVideoRef.current) return;
    remoteVideoRef.current.srcObject = stream;
  }, []);

  const handlingPeerConnectionState = useCallback(async () => {
    const state = peerService.peer.connectionState;
    switch (state) {
      case "disconnected":
        console.log("Peer disconnected");
        break;
    }
  }, []);

  const negotiationHandler = useCallback(async () => {
    const offer = await peerService.createOffer();
    socket?.emit("negotiationNeeded", { offer, to: remoteSocketId });
  }, [socket, remoteSocketId]);

  useEffect(() => {
    peerService.peer.addEventListener("track", handleGetRemoteMedia);
    peerService.peer.addEventListener("negotiationneeded", negotiationHandler);
    peerService.peer.addEventListener(
      "connectionstatechange",
      handlingPeerConnectionState
    );

    return () => {
      peerService.peer.removeEventListener("track", handleGetRemoteMedia);
      peerService.peer.removeEventListener(
        "negotiationneeded",
        negotiationHandler
      );
      peerService.peer.removeEventListener(
        "connectionstatechange",
        handlingPeerConnectionState
      );
    };
  }, [handleGetRemoteMedia, negotiationHandler, handlingPeerConnectionState]);

  useEffect(() => {
    if (remoteSocketId) {
      handleCallUser();
    }
  }, [remoteSocketId, handleCallUser]);
  return (
    <div className="flex flex-col items-center min-h-screen bg-gray-900 text-white p-6">
      <h1 className="text-2xl font-bold mb-6 flex items-center gap-2">
        <Video className="w-6 h-6 text-indigo-400" />
        You are in the room
      </h1>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full max-w-5xl">
        <div className="bg-gray-800 rounded-2xl shadow-lg p-4 flex flex-col items-center">
          <h3 className="flex items-center gap-2 text-lg font-semibold mb-3">
            <User className="w-5 h-5 text-indigo-400" />
            You
          </h3>
          <video
            autoPlay
            muted
            playsInline
            ref={myVideoRef}
            className="w-full h-72 object-cover rounded-xl border border-indigo-500"
          />
        </div>

        <div className="bg-gray-800 rounded-2xl shadow-lg p-4 flex flex-col items-center">
          <h3 className="flex items-center gap-2 text-lg font-semibold mb-3">
            <User className="w-5 h-5 text-green-400" />
            Remote User
          </h3>
          <video
            autoPlay
            playsInline
            ref={remoteVideoRef}
            className="w-full h-72 object-cover rounded-xl border border-green-500"
          />
        </div>
      </div>

      {remoteSocketId && (
        <p className="text-gray-400 mt-6">Connected to: {remoteSocketId}</p>
      )}
    </div>
  );
};

export default Room;
