import express from "express";
import http from "http";
import { Server } from "socket.io";
import cors from "cors";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const server = http.createServer(app);

// Convert allowed origins from .env to an array
const allowedOrigins = process.env.CLIENT_ORIGINS.split(",");
console.log('process.env.CLIENT_ORIGINS', allowedOrigins)

const io = new Server(server, {
	cors: {
		origin: (origin, callback) => {
			if (!origin || allowedOrigins.includes(origin)) {
				callback(null, true);
			} else {
				callback(new Error("Not allowed by CORS"));
			}
		},
		methods: ["GET", "POST"],
		credentials: true,
	},
});

// Middleware
app.use(
	cors({
		origin: (origin, callback) => {
			if (!origin || allowedOrigins.includes(origin)) {
				callback(null, true);
			} else {
				callback(new Error("Not allowed by CORS"));
			}
		},
		credentials: true,
	})
);

// Simple route
app.get("/", (req, res) => {
  res.send("Socket.io server is running with CORS protection!");
});

import Main from './modem.js'

app.get('/list-com', function(req, res) {
    console.log('main', Main.list())
    res.send([])
})

app.get('/send', function(req, res) {
  console.log('send', Main.sample())
  res.send([])
})

app.get('/modem-serial', function(req, res) {
  console.log('send', Main.model_serial())
  res.send([])
})

app.get('/my-number', function(req, res) {
  console.log('send', Main.own_number())
  res.send([])
})

const onlineUsers = new Set()

// Handle socket connections
io.on("connection", (socket) => {
  console.log(`User connected: ${socket.id}`);

  // 1. Handle initial user authentication
  socket.on('authenticate', (user) => {
  	// console.log(`authenticate: ${userId}`);
    // socket.userId = userId;
    // onlineUsers.set(userId, socket.id);

    // // Notify all clients this user is online
    // io.emit('user:online', userId);

	// socket.emit('users:online', Array.from(onlineUsers))
	socket.userId = user.id
    onlineUsers.add(user.id)
	console.log('user', user)
	console.log('onlineUsers', onlineUsers)

    // Notify others
    socket.broadcast.emit('user:online', user)

    // ✅ Send the full list of currently online users to the newly connected user
    io.emit('users:online', Array.from(onlineUsers))
  });

  // 2. Listen for new message from sender
  socket.on('chat:send', (params) => {
    // const { conversation_id, message, from_user_id, to_user_id } = data;
    // console.log(`📨 Message from ${from_user_id} to ${to_user_id}: ${message}`);

    // // 3. Emit to recipient if connected
    // const recipientSocketId = users.get(to_user_id);
    // if (recipientSocketId) {
    //   io.to(recipientSocketId).emit('chat:message', {
    //     conversation_id,
    //     message,
    //     from_user_id,
    //     sent_at: new Date().toISOString(),
    //   });
    // }
	console.log('chat:message', params);

    // (Optional) Emit back to sender for local echo
    socket.broadcast.emit('chat:message', params);

	// io.emit('chat:messages', {
    //   user_id: user.user_id
    // })
  });

  // 4. Handle disconnect
  socket.on('disconnected', (user) => {
    const userId = user.id;
    if (userId) {
      onlineUsers.delete(userId);
      socket.broadcast.emit('user:offline', {
        user,
        onlineUsers: Array.from(onlineUsers)
	    }); // Notify all clients
    }
  });
});

// Start the server
const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});