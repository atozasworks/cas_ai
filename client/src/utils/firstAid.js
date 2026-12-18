/**
 * First-aid steps for an untrained person at a road accident.
 * Checked against the UK Highway Code annex 7 (first aid on the road), St John Ambulance
 * (CPR, severe bleeding, spinal injury) and St John New Zealand (helmets).
 * Keep the text in the app bundle: it must open without internet.
 * A doctor should review every change of wording.
 */

/** `next` goes on to another step; `choices` lets the helper say what they see. */
export const FIRST_AID_STEPS = {
  safety: {
    icon: '⚠️',
    title: { kn: 'ಮೊದಲು ನಿಮ್ಮ ಸುರಕ್ಷತೆ', en: 'Your own safety first' },
    points: [
      { kn: 'ವಾಹನವನ್ನು ದೂರದಲ್ಲಿ ನಿಲ್ಲಿಸಿ, hazard light ಹಾಕಿ.', en: 'Park well away and switch on the hazard lights.' },
      { kn: 'ಬರುವ ವಾಹನಗಳನ್ನು ಎಚ್ಚರಿಸಲು ಇನ್ನೊಬ್ಬರಿಗೆ ಹೇಳಿ.', en: 'Ask someone to warn the traffic.' },
      { kn: 'ಅಪಘಾತವಾದ ವಾಹನದ engine ಆಫ್ ಮಾಡಿ. ಹತ್ತಿರ ಬೆಂಕಿ ಅಥವಾ ಸಿಗರೇಟ್ ಬೇಡ.', en: 'Switch off the engine of the crashed vehicle. No flames or cigarettes nearby.' },
    ],
    next: 'call',
  },
  call: {
    icon: '📞',
    call: true,
    title: { kn: '112 ಗೆ ಕರೆ ಮಾಡಿ', en: 'Call 112' },
    points: [
      { kn: 'ಜಾಗ, ಎಷ್ಟು ಜನರಿಗೆ ಗಾಯ ಮತ್ತು ಅವರ ಸ್ಥಿತಿ ಹೇಳಿ.', en: 'Tell them the place, how many people are hurt and their condition.' },
      { kn: 'Speaker ಹಾಕಿ. 112 ಹೇಳುವುದನ್ನೇ ಮೊದಲು ಅನುಸರಿಸಿ.', en: 'Use the speaker. What 112 tells you comes first.' },
    ],
    next: 'bleeding',
  },
  bleeding: {
    icon: '🩸',
    title: { kn: 'ರಕ್ತ ಜೋರಾಗಿ ಸುರಿಯುತ್ತಿದೆಯೇ?', en: 'Is there heavy bleeding?' },
    points: [
      { kn: 'ಶುದ್ಧ ಬಟ್ಟೆಯಿಂದ ಗಾಯವನ್ನು ಗಟ್ಟಿಯಾಗಿ ಒತ್ತಿ ಹಿಡಿಯಿರಿ.', en: 'Press firmly on the wound with a clean cloth and keep pressing.' },
      { kn: 'ಸಾಧ್ಯವಾದರೆ ಕೈಗೆ glove ಅಥವಾ plastic ಚೀಲ ಹಾಕಿ.', en: 'Cover your hands with gloves or a plastic bag if you can.' },
      { kn: 'ಗಾಯದಲ್ಲಿ ಏನಾದರೂ ಚುಚ್ಚಿದ್ದರೆ ತೆಗೆಯಬೇಡಿ. ಅದರ ಎರಡೂ ಪಕ್ಕ ಒತ್ತಿ.', en: 'Do not pull out anything stuck in the wound. Press on both sides of it.' },
    ],
    next: 'check',
  },
  check: {
    icon: '👂',
    title: { kn: 'ಎಚ್ಚರವಿದ್ದಾರೆಯೇ? ಉಸಿರಾಡುತ್ತಿದ್ದಾರೆಯೇ?', en: 'Are they awake? Are they breathing?' },
    points: [
      { kn: 'ಭುಜ ತಟ್ಟಿ, ಜೋರಾಗಿ ಕರೆಯಿರಿ. ತಲೆ ಮತ್ತು ಕುತ್ತಿಗೆ ಅಲುಗಾಡಿಸಬೇಡಿ.', en: 'Tap the shoulders and call loudly. Do not shake the head or neck.' },
      { kn: 'ಉತ್ತರ ಇಲ್ಲದಿದ್ದರೆ, 10 ಸೆಕೆಂಡು ಎದೆ ಏರಿಳಿಯುವುದನ್ನು ನೋಡಿ.', en: 'If there is no answer, watch the chest for 10 seconds.' },
      { kn: 'ಆಗಾಗ ಏದುಸಿರು ಬಿಡುವುದು ಸರಿಯಾದ ಉಸಿರಾಟ ಅಲ್ಲ.', en: 'Occasional gasping is not normal breathing.' },
    ],
    choices: [
      { to: 'awake', kn: 'ಮಾತನಾಡುತ್ತಾರೆ', en: 'Awake' },
      { to: 'unconscious', kn: 'ಎಚ್ಚರ ಇಲ್ಲ, ಉಸಿರು ಇದೆ', en: 'Not awake, breathing normally' },
      { to: 'cpr', kn: 'ಸರಿಯಾಗಿ ಉಸಿರಾಡುತ್ತಿಲ್ಲ', en: 'Not breathing normally' },
    ],
  },
  awake: {
    icon: '🗣️',
    title: { kn: 'ಎಚ್ಚರವಿದ್ದರೆ', en: 'If they are awake' },
    points: [
      { kn: 'ಅಲುಗಾಡದೆ ಇರಲು ಹೇಳಿ. ಧೈರ್ಯ ಹೇಳಿ, ಮಾತನಾಡುತ್ತಿರಿ.', en: 'Tell them to keep still. Reassure them and keep talking.' },
      { kn: 'ಬಟ್ಟೆ ಹೊದಿಸಿ ಬೆಚ್ಚಗಿಡಿ.', en: 'Cover them to keep them warm.' },
      { kn: 'ನೀರು ಅಥವಾ ಆಹಾರ ಕೊಡಬೇಡಿ.', en: 'Do not give water or food.' },
    ],
    again: true,
  },
  unconscious: {
    icon: '🛌',
    title: { kn: 'ಎಚ್ಚರ ಇಲ್ಲ, ಉಸಿರು ಇದೆ', en: 'Not awake but breathing' },
    points: [
      { kn: 'ತಲೆ ಮತ್ತು ಕುತ್ತಿಗೆಯನ್ನು ಅಲುಗಾಡದಂತೆ ಹಿಡಿಯಿರಿ.', en: 'Hold the head and neck still.' },
      { kn: 'ವಾಂತಿ ಬಂದರೆ ಅಥವಾ ಉಸಿರು ಕಟ್ಟುವಂತಿದ್ದರೆ, ತಲೆ, ಕುತ್ತಿಗೆ ಮತ್ತು ಬೆನ್ನು ಒಂದೇ ನೇರದಲ್ಲಿರುವಂತೆ ಪಕ್ಕಕ್ಕೆ ತಿರುಗಿಸಿ.', en: 'If they vomit or the breathing is blocked, roll them onto their side with the head, neck and back in one line.' },
      { kn: 'ಉಸಿರಾಟವನ್ನು ನೋಡುತ್ತಲೇ ಇರಿ. ಅದು ನಿಂತರೆ CPR ಆರಂಭಿಸಿ.', en: 'Keep watching the breathing. If it stops, start CPR.' },
    ],
    choices: [{ to: 'cpr', kn: 'ಉಸಿರಾಟ ನಿಂತಿದೆ', en: 'Breathing has stopped' }],
    again: true,
  },
  cpr: {
    icon: '🫀',
    call: true,
    title: { kn: 'CPR: ಎದೆ ಒತ್ತಿ', en: 'CPR: press the chest' },
    points: [
      { kn: '112 ಗೆ ಹೇಳಿ, speaker ಹಾಕಿ. ಗಟ್ಟಿ ನೆಲದ ಮೇಲೆ ಅಂಗಾತ ಮಲಗಿಸಿ.', en: 'Tell 112 and use the speaker. Lay them on their back on firm ground.' },
      { kn: 'ಎದೆಯ ಮಧ್ಯದಲ್ಲಿ ಒಂದು ಅಂಗೈ, ಅದರ ಮೇಲೆ ಇನ್ನೊಂದು ಕೈ ಇಡಿ.', en: 'Put the heel of one hand on the middle of the chest and the other hand on top.' },
      { kn: 'ಕೈ ನೇರವಾಗಿಟ್ಟು 5 ರಿಂದ 6 cm ಆಳಕ್ಕೆ, ಸೆಕೆಂಡಿಗೆ ಸುಮಾರು 2 ಬಾರಿ ಒತ್ತಿ. ಪ್ರತಿ ಬಾರಿ ಎದೆ ಮೇಲೆ ಬರಲು ಬಿಡಿ.', en: 'With straight arms press 5 to 6 cm deep, about 2 times a second. Let the chest rise each time.' },
      { kn: 'ಸಹಾಯ ಬರುವವರೆಗೆ ಅಥವಾ ಉಸಿರಾಟ ಸರಿಯಾಗುವವರೆಗೆ ನಿಲ್ಲಿಸಬೇಡಿ. ದಣಿದರೆ ಇನ್ನೊಬ್ಬರಿಗೆ ಕೊಡಿ.', en: 'Do not stop until help takes over or they breathe normally. Swap with someone when tired.' },
      { kn: 'ಮಗುವಿಗೆ ಒಂದು ಕೈ ಸಾಕು, ಕಡಿಮೆ ಆಳಕ್ಕೆ ಒತ್ತಿ. ಕೂಸಿಗೆ ಎರಡು ಬೆರಳು.', en: 'For a child use one hand and press less deeply. For a baby use two fingers.' },
      { kn: 'Helmet ಉಸಿರಾಟಕ್ಕೆ ಅಡ್ಡವಾದರೆ ಮಾತ್ರ ತೆಗೆಯಿರಿ: ಒಬ್ಬರು ತಲೆ ಮತ್ತು ಕುತ್ತಿಗೆ ಹಿಡಿಯಿರಿ, ಇನ್ನೊಬ್ಬರು ನಿಧಾನವಾಗಿ ತೆಗೆಯಿರಿ.', en: 'Take off a helmet only if it is in the way of breathing: one person holds the head and neck, another removes it gently.' },
    ],
    again: true,
  },
};

export const FIRST_STEP = 'safety';

export const DO_NOT = [
  { kn: 'ಬೆಂಕಿ ಅಥವಾ ವಾಹನಗಳ ಅಪಾಯ ಇಲ್ಲದಿದ್ದರೆ ಗಾಯಾಳುವನ್ನು ಎಳೆಯಬೇಡಿ, ಎತ್ತಬೇಡಿ.', en: 'Do not drag or lift the person unless there is danger from fire or traffic.' },
  { kn: 'ಸರಿಯಾಗಿ ಉಸಿರಾಡುತ್ತಿದ್ದರೆ helmet ತೆಗೆಯಬೇಡಿ.', en: 'Do not remove the helmet if they are breathing normally.' },
  { kn: 'ನೀರು, ಆಹಾರ ಅಥವಾ ಮಾತ್ರೆ ಕೊಡಬೇಡಿ.', en: 'Do not give water, food or tablets.' },
  { kn: 'ಚುಚ್ಚಿದ ವಸ್ತುವನ್ನು ಹೊರಗೆ ಎಳೆಯಬೇಡಿ.', en: 'Do not pull out anything stuck in a wound.' },
];

/** Everything on one step as one sentence for the voice. The Kannada text is kept for a later language choice. */
export function stepSpeech(step) {
  const join = (lang) => [step.title[lang], ...step.points.map((p) => p[lang])].join(' ');
  return { kn: join('kn'), en: join('en') };
}
