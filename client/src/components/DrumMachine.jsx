const TRACKS = ['kick', 'snare', 'hihat', 'clap'];
const LABELS = { kick: 'Kick', snare: 'Snare', hihat: 'Hi-Hat', clap: 'Clap' };

export default function DrumMachine({ drum, currentStep, isOwner, onToggle }) {
  return (
    <section className={`panel drum-machine ${isOwner ? 'owner' : 'readonly'}`}>
      <h2 className="panel-title">
        Drum Machine
        <span className="owner-badge">{isOwner ? 'あなた' : '相手'}</span>
      </h2>
      <div className="drum-grid">
        {TRACKS.map((track) => (
          <div key={track} className="drum-row">
            <span className="track-label">{LABELS[track]}</span>
            <div className="steps">
              {drum[track].map((on, step) => (
                <button
                  key={step}
                  className={[
                    'step',
                    on ? 'on' : '',
                    step === currentStep ? 'current' : '',
                    step % 4 === 0 ? 'beat-start' : '',
                  ].join(' ')}
                  onClick={() => isOwner && onToggle(track, step)}
                  disabled={!isOwner}
                />
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
