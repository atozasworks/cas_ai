import { checkTranslation, createMatcher, makeBatches, translateWith } from './core';
import catalog from './strings.json';

const match = createMatcher(['Home', 'Accident help', 'Within about {0} m', 'Add your {0} first', 'motorcycle', '{0} events', 'Call {1} for {0}']);
const kn = { Home: 'ಮುಖಪುಟ', 'Accident help': 'ಅಪಘಾತ ಸಹಾಯ', 'Within about {0} m': 'ಸುಮಾರು {0} ಮೀ ಒಳಗೆ', 'Add your {0} first': 'ಮೊದಲು ನಿಮ್ಮ {0} ಸೇರಿಸಿ', motorcycle: 'ಬೈಕ್' };
const t = (text) => translateWith(match, (key) => kn[key], text);

test('translates known text and keeps emojis and spaces', () => {
  expect(t('Home')).toBe('ಮುಖಪುಟ');
  expect(t('🚑 Accident help ')).toBe('🚑 ಅಪಘಾತ ಸಹಾಯ ');
});

test('puts values back in place and translates them when they are known', () => {
  expect(t('Within about 8 m')).toBe('ಸುಮಾರು 8 ಮೀ ಒಳಗೆ');
  expect(t('Add your motorcycle first')).toBe('ಮೊದಲು ನಿಮ್ಮ ಬೈಕ್ ಸೇರಿಸಿ');
});

test('leaves personal and not yet translated text alone', () => {
  expect(t('Ravi Kumar')).toBe('Ravi Kumar');
  expect(match('Ravi Kumar')).toBeNull();
  expect(t('5 events')).toBe('5 events');
});

test('refuses a translation that loses a number or a value', () => {
  expect(checkTranslation('Call 112', '112 ಗೆ ಕರೆ ಮಾಡಿ')).toBe('112 ಗೆ ಕರೆ ಮಾಡಿ');
  expect(checkTranslation('Call 112', '೧೧೨ ಗೆ ಕರೆ ಮಾಡಿ')).toBe('112 ಗೆ ಕರೆ ಮಾಡಿ');
  expect(checkTranslation('Call 112', 'ಕರೆ ಮಾಡಿ')).toBeNull();
  expect(checkTranslation('{0} min ago', '{ 0 } ನಿಮಿಷ ಹಿಂದೆ')).toBe('{0} ನಿಮಿಷ ಹಿಂದೆ');
  expect(checkTranslation('{0} min ago', 'ನಿಮಿಷ ಹಿಂದೆ')).toBeNull();
});

test('batches keep every text in order', () => {
  const batches = makeBatches(catalog.strings);
  expect(batches.flat()).toEqual(catalog.strings);
  expect(batches.length).toBeLessThan(40);
});

test('checked Kannada keeps its numbers', () => {
  Object.entries(catalog.kn).forEach(([en, text]) => expect([en, checkTranslation(en, text)]).toEqual([en, text]));
});
