const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const mongoose = require("mongoose");

const app = express();
const server = http.createServer(app);
const io = new Server(server);

// Serve static files from public folder
app.use(express.static("public"));

// MongoDB connection
const MONGO_URL = process.env.MONGO_URL || "mongodb://mongodb:27017/chatapp";

mongoose.connect(MONGO_URL)
  .then(() => console.log("✅ MongoDB connected"))
  .catch((err) => console.error("❌ MongoDB error:", err));

// Message schema
const messageSchema = new mongoose.Schema({
  username: String,
  message: String,
  timestamp: { type: Date, default: Date.now }
});

const Message = mongoose.model("Message", messageSchema);

// Socket.io
io.on("connection", async (socket) => {
  console.log("🟢 User connected:", socket.id);

  // Send last 20 messages to new user
  const oldMessages = await Message.find().sort({ timestamp: -1 }).limit(20);
  socket.emit("load_messages", oldMessages.reverse());

  // When a message is received
  socket.on("send_message", async (data) => {
    const msg = new Message({ username: data.username, message: data.message });
    await msg.save();
    io.emit("receive_message", { username: data.username, message: data.message, timestamp: msg.timestamp });
  });

  socket.on("disconnect", () => {
    console.log("🔴 User disconnected:", socket.id);
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
});
