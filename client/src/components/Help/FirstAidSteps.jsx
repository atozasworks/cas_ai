import React, { useEffect, useState } from 'react';
import { FIRST_AID_STEPS, FIRST_STEP, stepSpeech } from '../../utils/firstAid';
import { EMERGENCY_NUMBERS, telLink } from '../../utils/emergency';
import { speakAlert } from '../../utils/voice';

const stopSpeech = () => window.speechSynthesis?.cancel();

/** One first-aid step at a time. Works without login and without internet. */
export default function FirstAidSteps() {
  const [path, setPath] = useState([FIRST_STEP]);
  const step = FIRST_AID_STEPS[path[path.length - 1]];

  useEffect(() => stopSpeech, [path]);

  const goTo = (key) => setPath((p) => [...p, key]);

  return (
    <div className="first-aid" aria-live="polite">
      <div className="first-aid__title">
        <span aria-hidden>{step.icon}</span>
        <h3>{step.title.kn}<small>{step.title.en}</small></h3>
      </div>
      <ul className="help-list">
        {step.points.map((p) => <li key={p.en}>{p.kn}<small>{p.en}</small></li>)}
      </ul>
      {step.call && <a href={telLink(EMERGENCY_NUMBERS.helpline)} className="help-call">📞 112</a>}
      {step.choices && (
        <div className="first-aid__choices">
          {step.choices.map((c) => (
            <button key={c.to} type="button" onClick={() => goTo(c.to)} className="help-btn">
              {c.kn}<small>{c.en}</small>
            </button>
          ))}
        </div>
      )}
      <div className="first-aid__nav">
        {path.length > 1 && (
          <button type="button" onClick={() => setPath((p) => p.slice(0, -1))} className="help-btn">← ಹಿಂದೆ<small>Back</small></button>
        )}
        <button type="button" onClick={() => speakAlert(stepSpeech(step), 'kn')} className="help-btn">🔊 ಕೇಳಿ<small>Listen</small></button>
        {step.again && (
          <button type="button" onClick={() => setPath([FIRST_STEP])} className="help-btn">↺ ಮೊದಲಿಂದ<small>Start again</small></button>
        )}
        {step.next && (
          <button type="button" onClick={() => goTo(step.next)} className="help-btn is-primary">ಮುಂದೆ →<small>Next</small></button>
        )}
      </div>
    </div>
  );
}
