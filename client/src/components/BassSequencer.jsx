import { CHROMATIC_NOTES } from '../audio/engine';

export default function BassSequencer({ bass, currentStep, isOwner, onToggle, onNoteChange }) {
  const shiftNote = (step, direction) => {
    const idx = CHROMATIC_NOTES.indexOf(bass[step].note);
    const next = idx + direction;
    if (next >= 0 && next < CHROMATIC_NOTES.length) {
      onNoteChange(step, CHROMATIC_NOTES[next]);
    }
  };

  return (
    <section className={`panel bass-sequencer ${isOwner ? 'owner' : 'readonly'}`}>
      <h2 className="panel-title">
        Bass Sequencer
        <span className="owner-badge">{isOwner ? 'あなた' : '相手'}</span>
      </h2>
      <div className="bass-steps">
        {bass.map((s, step) => (
          <div
            key={step}
            className={[
              'bass-step',
              s.on ? 'on' : '',
              step === currentStep ? 'current' : '',
              step % 4 === 0 ? 'beat-start' : '',
            ].join(' ')}
          >
            <button
              className="note-btn"
              onClick={() => isOwner && shiftNote(step, 1)}
              disabled={!isOwner}
            >▲</button>
            <span className="note-name">{s.note}</span>
            <button
              className="note-btn"
              onClick={() => isOwner && shiftNote(step, -1)}
              disabled={!isOwner}
            >▼</button>
            <button
              className={`step-toggle ${s.on ? 'on' : ''}`}
              onClick={() => isOwner && onToggle(step)}
              disabled={!isOwner}
            />
          </div>
        ))}
      </div>
    </section>
  );
}
