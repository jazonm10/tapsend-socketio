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
    Main.list().then((ports) => res.send(ports))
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

import Turnstile from './turnstile.js'

app.get('/serial', function(req, res) {
  console.log('send', Turnstile.own_number())
  res.send([])
})


// import ISAPI from './ISAPI.js'
import DigestFetch from 'digest-fetch';
// import https from 'https';

app.get('/test-hik', async function (req, res) {
  const serialNumber = req.query.number;
  console.log('send', serialNumber);
  
  const username = 'admin';
  const password = 'AdV@nce25!';
  const deviceUrl = 'http://localhost:8000/ISAPI/System/deviceInfo?format=json';

  const client = new DigestFetch(username, password);
  const result = await client.fetch(deviceUrl);
  const data = await result.json();
  console.log(data);
  res.send(data);

  // await client.fetch(deviceUrl)
  // .then(response => {
  //   console.log('Device info:', response.json());
    
  //   res.send(response)
  // })
  // .catch(error => {
  //   if (error.response) {
  //     console.error(`Request failed: ${error.response.status} ${error.response.statusText}`);
  //     console.error('Response body:', error.response.data);
  //   } else {
  //     console.error('Error:', error.message);
  //   }
  // });
})

app.get('/test-turnstile', async function (req, res) {
  const mainUrl = 'http://localhost:8000'
  const devIndex = req.query.devIndex || '710E3906-C7D2-40BB-8B9B-82F7DBCEE7E2'
  const door = req.query.door || 1
  const username = 'admin';
  const password = 'AdV@nce25!';
  const deviceUrl = mainUrl + `/ISAPI/AccessControl/RemoteControl/door/${door}?format=json&devIndex=${devIndex}`;

  const client = new DigestFetch(username, password);
  const result = await client.fetch(deviceUrl);
  const data = await result.json();
  console.log(data);
  res.send(data);
})

app.get('/open-turnstile', async function (req, res) {
  const mainUrl = 'http://localhost:8000'
  const devIndex = req.query.devIndex || '710E3906-C7D2-40BB-8B9B-82F7DBCEE7E2'
  const door = req.query.door || 1
  const username = 'admin';
  const password = 'AdV@nce25!';
  const payload = {
    RemoteControlDoor: {
        cmd: 'open'
    }
  };
  const deviceUrl = mainUrl + `/ISAPI/AccessControl/RemoteControl/door/${door}?format=json&devIndex=${devIndex}`;

  const client = new DigestFetch(username, password);
  const result = await client.fetch(deviceUrl, {
    method: 'PUT',
    headers: {
      'X-Custom-Header': 'value',
    },
    body: JSON.stringify(payload)
  });
  const data = await result.json();
  console.log(data);
  res.send(data);
})

app.get('/test-turnstile', async function (req, res) {
  const ___host = reseq.query.host || 'http://localhost:8000'
  const ___index = req.query.devIndex || '710E3906-C7D2-40BB-8B9B-82F7DBCEE7E2'
  const ___door = req.query.door || 1
  const ___username = reseq.query.username ||'admin';
  const ___password = reseq.query.password ||'AdV@nce25!';
  const payload = {
    RemoteControlDoor: {
        cmd: 'open'
    }
  };
  const ___url = ___host + `/ISAPI/AccessControl/RemoteControl/door/${___door}?format=json&devIndex=${___index}`;

  const client = new DigestFetch(___username, ___password);
  const result = await client.fetch(___url, {
    method: 'PUT',
    headers: {
      'X-Custom-Header': 'value',
    },
    body: JSON.stringify(payload)
  });
  const data = await result.json();
  console.log(data);
  res.send(data);
})


const onlineUsers = new Set()

// Handle socket connections
io.on("connection", (socket) => {
  // console.log(`User connected: ${socket.id}`);

  // 1. Handle initial user authentication
  socket.on('authenticate', (user) => {

	socket.userId = user.id
    onlineUsers.add(user.id)
	// console.log('user', user)
	// console.log('onlineUsers', onlineUsers)

    // Notify others
    socket.broadcast.emit('user:online', user)

    // ✅ Send the full list of currently online users to the newly connected user
    io.emit('users:online', Array.from(onlineUsers))
  });

  // 2. Listen for new message from sender
  socket.on('chat:send', (params) => {
	console.log('chat:message', params);

    // (Optional) Emit back to sender for local echo
    socket.broadcast.emit('chat:message', params);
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