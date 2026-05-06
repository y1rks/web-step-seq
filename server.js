const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');
const os = require('os');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*' }
});

app.use(express.static(path.join(__dirname, 'client/dist')));
app.get('*', (_req, res) => {
  res.sendFile(path.join(__dirname, 'client/dist/index.html'));
});

const ROLE_DRUM = 'drum';
const ROLE_BASS = 'bass';

const rooms = new Map();

function createRoomState() {
  return {
    roles: {},
    drum: {
      kick:  Array(16).fill(false),
      snare: Array(16).fill(false),
      hihat: Array(16).fill(false),
      clap:  Array(16).fill(false),
    },
    bass: Array.from({ length: 16 }, () => ({ on: false, note: 'C2' })),
    transport: { bpm: 120, playing: false },
  };
}

function findOrCreateRoom() {
  for (const [roomId, room] of rooms) {
    const taken = Object.values(room.roles);
    if (!taken.includes(ROLE_DRUM) || !taken.includes(ROLE_BASS)) {
      return roomId;
    }
  }
  let n = 1;
  while (rooms.has(`room-${n}`)) n++;
  const roomId = `room-${n}`;
  rooms.set(roomId, createRoomState());
  return roomId;
}

function assignRole(room) {
  const taken = Object.values(room.roles);
  if (!taken.includes(ROLE_DRUM)) return ROLE_DRUM;
  return ROLE_BASS;
}

io.on('connection', (socket) => {
  const roomId = findOrCreateRoom();
  const room = rooms.get(roomId);
  const role = assignRole(room);
  room.roles[socket.id] = role;
  socket.join(roomId);

  socket.emit('init', {
    role,
    roomId,
    drum: room.drum,
    bass: room.bass,
    transport: room.transport,
  });

  socket.to(roomId).emit('peer:joined', { role });

  socket.on('drum:toggle', ({ track, step }) => {
    if (room.roles[socket.id] !== ROLE_DRUM) return;
    room.drum[track][step] = !room.drum[track][step];
    io.to(roomId).emit('drum:update', { track, step, value: room.drum[track][step] });
  });

  socket.on('bass:toggle', ({ step }) => {
    if (room.roles[socket.id] !== ROLE_BASS) return;
    room.bass[step].on = !room.bass[step].on;
    io.to(roomId).emit('bass:update', { step, on: room.bass[step].on });
  });

  socket.on('bass:note', ({ step, note }) => {
    if (room.roles[socket.id] !== ROLE_BASS) return;
    room.bass[step].note = note;
    io.to(roomId).emit('bass:noteUpdate', { step, note });
  });

  socket.on('transport:play', () => {
    room.transport.playing = true;
    io.to(roomId).emit('transport:play');
  });

  socket.on('transport:stop', () => {
    room.transport.playing = false;
    io.to(roomId).emit('transport:stop');
  });

  socket.on('transport:bpm', ({ bpm }) => {
    room.transport.bpm = bpm;
    io.to(roomId).emit('transport:bpm', { bpm });
  });

  socket.on('disconnect', () => {
    const disconnectedRole = room.roles[socket.id];
    delete room.roles[socket.id];
    io.to(roomId).emit('peer:left', { role: disconnectedRole });
    if (Object.keys(room.roles).length === 0) {
      rooms.delete(roomId);
    }
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, '0.0.0.0', () => {
  const nets = os.networkInterfaces();
  console.log('\nServer running on:');
  console.log(`  Local:   http://localhost:${PORT}`);
  for (const name of Object.keys(nets)) {
    for (const net of nets[name]) {
      if (net.family === 'IPv4' && !net.internal) {
        console.log(`  Network: http://${net.address}:${PORT}`);
      }
    }
  }
  console.log('');
});
