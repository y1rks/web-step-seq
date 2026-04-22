export default function Transport({ bpm, playing, muted, onPlay, onStop, onBpmChange, onMuteToggle }) {
  return (
    <div className="transport">
      <button
        className={`play-btn ${playing ? 'playing' : ''}`}
        onClick={playing ? onStop : onPlay}
      >
        {playing ? '■ STOP' : '▶ PLAY'}
      </button>
      <div className="bpm-control">
        <span className="bpm-label">BPM</span>
        <input
          type="range"
          min={60}
          max={200}
          value={bpm}
          onChange={(e) => onBpmChange(Number(e.target.value))}
        />
        <span className="bpm-value">{bpm}</span>
      </div>
      <button className={`mute-btn ${muted ? 'muted' : ''}`} onClick={onMuteToggle}>
        {muted ? '🔇 MUTED' : '🔊 MUTE'}
      </button>
    </div>
  );
}
