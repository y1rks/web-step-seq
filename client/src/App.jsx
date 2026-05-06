import { useState, useEffect, useRef, useCallback } from 'react';
import socket from './socket';
import Transport from './components/Transport';
import DrumMachine from './components/DrumMachine';
import BassSequencer from './components/BassSequencer';
import { start as toneStart } from 'tone';
import {
  setDrumState,
  setBassState,
  setStepCallback,
  startTransport,
  stopTransport,
  updateBpm,
  setGlobalMuted,
} from './audio/engine';

const INITIAL_DRUM = {
  kick:  Array(16).fill(false),
  snare: Array(16).fill(false),
  hihat: Array(16).fill(false),
  clap:  Array(16).fill(false),
};
const INITIAL_BASS = Array.from({ length: 16 }, () => ({ on: false, note: 'C2' }));

export default function App() {
  const [joined, setJoined] = useState(false);
  const [role, setRole] = useState(null);
  const [roomId, setRoomId] = useState(null);
  const [drum, setDrum] = useState(INITIAL_DRUM);
  const [bass, setBass] = useState(INITIAL_BASS);
  const [bpm, setBpm] = useState(120);
  const [playing, setPlaying] = useState(false);
  const [currentStep, setCurrentStep] = useState(-1);
  const [muted, setMuted] = useState(false);

  const bpmRef = useRef(120);

  useEffect(() => { setDrumState(drum); }, [drum]);
  useEffect(() => { setBassState(bass); }, [bass]);
  useEffect(() => { bpmRef.current = bpm; }, [bpm]);

  useEffect(() => {
    setStepCallback((step) => setCurrentStep(step));
  }, []);

  useEffect(() => {
    if (!joined) return;

    socket.connect();

    socket.on('init', (data) => {
      setRole(data.role);
      setRoomId(data.roomId);
      setDrum(data.drum);
      setBass(data.bass);
      setBpm(data.transport.bpm);
      setPlaying(data.transport.playing);
      if (data.transport.playing) {
        startTransport(data.transport.bpm);
      }
    });

    socket.on('drum:update', ({ track, step, value }) => {
      setDrum((prev) => ({
        ...prev,
        [track]: prev[track].map((v, i) => (i === step ? value : v)),
      }));
    });

    socket.on('bass:update', ({ step, on }) => {
      setBass((prev) => prev.map((s, i) => (i === step ? { ...s, on } : s)));
    });

    socket.on('bass:noteUpdate', ({ step, note }) => {
      setBass((prev) => prev.map((s, i) => (i === step ? { ...s, note } : s)));
    });

    socket.on('transport:play', () => {
      setPlaying(true);
      startTransport(bpmRef.current);
    });

    socket.on('transport:stop', () => {
      setPlaying(false);
      stopTransport();
      setCurrentStep(-1);
    });

    socket.on('transport:bpm', ({ bpm: newBpm }) => {
      setBpm(newBpm);
      updateBpm(newBpm);
    });

    return () => {
      socket.off('init');
      socket.off('drum:update');
      socket.off('bass:update');
      socket.off('bass:noteUpdate');
      socket.off('transport:play');
      socket.off('transport:stop');
      socket.off('transport:bpm');
      socket.disconnect();
    };
  }, [joined]);

  const handleJoin = useCallback(async () => {
    await toneStart();
    setJoined(true);
  }, []);

  const handleDrumToggle = useCallback((track, step) => {
    socket.emit('drum:toggle', { track, step });
  }, []);

  const handleBassToggle = useCallback((step) => {
    socket.emit('bass:toggle', { step });
  }, []);

  const handleBassNote = useCallback((step, note) => {
    socket.emit('bass:note', { step, note });
  }, []);

  const handlePlay = useCallback(() => {
    socket.emit('transport:play');
  }, []);

  const handleStop = useCallback(() => {
    socket.emit('transport:stop');
  }, []);

  const handleBpmChange = useCallback((newBpm) => {
    socket.emit('transport:bpm', { bpm: newBpm });
  }, []);

  const handleMuteToggle = useCallback(() => {
    setMuted((prev) => {
      setGlobalMuted(!prev);
      return !prev;
    });
  }, []);

  if (!joined) {
    return (
      <div className="splash">
        <h1>Web Step Sequencer</h1>
        <p>2人で演奏するシーケンサーです。<br />先にアクセスした人がドラム担当、2人目がベース担当になります。</p>
        <button className="join-btn" onClick={handleJoin}>
          参加する
        </button>
      </div>
    );
  }

  const roleLabel = role === 'drum' ? 'Drum' : role === 'bass' ? 'Bass' : 'Spectator';

  return (
    <div className="app">
      <header className="app-header">
        <h1>Web Step Sequencer</h1>
        <span className={`role-badge role-${role}`}>{roleLabel}</span>
        {roomId && <span className="room-badge">{roomId.replace('room-', 'Room ')}</span>}
      </header>

      <Transport
        bpm={bpm}
        playing={playing}
        muted={muted}
        onPlay={handlePlay}
        onStop={handleStop}
        onBpmChange={handleBpmChange}
        onMuteToggle={handleMuteToggle}
      />

      <DrumMachine
        drum={drum}
        currentStep={currentStep}
        isOwner={role === 'drum'}
        onToggle={handleDrumToggle}
      />

      <BassSequencer
        bass={bass}
        currentStep={currentStep}
        isOwner={role === 'bass'}
        onToggle={handleBassToggle}
        onNoteChange={handleBassNote}
      />
    </div>
  );
}
