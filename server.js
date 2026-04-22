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
const ROLE_SPECTATOR = 'spectator';

const state = {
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

function assignRole(socketId) {
  const taken = Object.values(state.roles);
  if (!taken.includes(ROLE_DRUM)) {
    state.roles[socketId] = ROLE_DRUM;
    return ROLE_DRUM;
  }
  if (!taken.includes(ROLE_BASS)) {
    state.roles[socketId] = ROLE_BASS;
    return ROLE_BASS;
  }
  state.roles[socketId] = ROLE_SPECTATOR;
  return ROLE_SPECTATOR;
}

io.on('connection', (socket) => {
  const role = assignRole(socket.id);

  socket.emit('init', {
    role,
    drum: state.drum,
    bass: state.bass,
    transport: state.transport,
  });

  socket.broadcast.emit('peer:joined', { role });

  socket.on('drum:toggle', ({ track, step }) => {
    if (state.roles[socket.id] !== ROLE_DRUM) return;
    state.drum[track][step] = !state.drum[track][step];
    io.emit('drum:update', { track, step, value: state.drum[track][step] });
  });

  socket.on('bass:toggle', ({ step }) => {
    if (state.roles[socket.id] !== ROLE_BASS) return;
    state.bass[step].on = !state.bass[step].on;
    io.emit('bass:update', { step, on: state.bass[step].on });
  });

  socket.on('bass:note', ({ step, note }) => {
    if (state.roles[socket.id] !== ROLE_BASS) return;
    state.bass[step].note = note;
    io.emit('bass:noteUpdate', { step, note });
  });

  socket.on('transport:play', () => {
    state.transport.playing = true;
    io.emit('transport:play');
  });

  socket.on('transport:stop', () => {
    state.transport.playing = false;
    io.emit('transport:stop');
  });

  socket.on('transport:bpm', ({ bpm }) => {
    state.transport.bpm = bpm;
    io.emit('transport:bpm', { bpm });
  });

  socket.on('disconnect', () => {
    const disconnectedRole = state.roles[socket.id];
    delete state.roles[socket.id];
    io.emit('peer:left', { role: disconnectedRole });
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
