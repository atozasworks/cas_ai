/** Draws the picture that people share. It shows no place, vehicle or phone number. */

export const BADGES = {
  first50: { emoji: '🚗', kn: 'ಮೊದಲ 50 ಕಿ.ಮೀ.', en: 'First 50 km', unit: 'km' },
  km500: { emoji: '🛣️', kn: '500 ಕಿ.ಮೀ. ಚಾಲನೆ', en: '500 km driven', unit: 'km' },
  speed100: { emoji: '🐢', kn: '100 ಕಿ.ಮೀ. ವೇಗ ಮಿತಿಯಲ್ಲಿ', en: '100 km within the speed limit', unit: 'km' },
  smooth7: { emoji: '🌿', kn: '7 ದಿನ ನಯವಾದ ಚಾಲನೆ', en: '7 driving days without hard braking', unit: 'days' },
  score90: { emoji: '🏆', kn: 'ಸುರಕ್ಷಿತ ಚಾಲಕ', en: 'Safe driver: score 90 or more', unit: 'points' },
  helper: { emoji: '🤝', kn: 'ರಸ್ತೆ ಸ್ನೇಹಿತ', en: 'Reported a danger that others confirmed', unit: 'reports' },
};

const SIZE = 1080;
const FONT = '"Noto Sans Kannada", "Nirmala UI", system-ui, sans-serif';

export const scoreColor = (score) => {
  if (score >= 75) return '#22c55e';
  return score >= 55 ? '#f59e0b' : '#ef4444';
};

/** @returns {Promise<Blob>} a PNG picture */
export function drawScoreCard({ name, score, km, badges, sample }) {
  const canvas = document.createElement('canvas');
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext('2d');
  const middle = SIZE / 2;
  const text = (value, y, size, color, weight = 700, x = middle) => {
    let fitted = size;
    do {
      ctx.font = `${weight} ${fitted}px ${FONT}`;
      fitted -= 2;
    } while (ctx.measureText(value).width > SIZE - 120 && fitted > 20);
    ctx.fillStyle = color;
    ctx.fillText(value, x, y);
  };

  const background = ctx.createLinearGradient(0, 0, SIZE, SIZE);
  background.addColorStop(0, '#0f172a');
  background.addColorStop(1, '#1e3a8a');
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, SIZE, SIZE);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  text('🛡️ UCASAAPP', 90, 52, '#ffffff', 800);
  text('ನನ್ನ ಸುರಕ್ಷಿತ ಚಾಲನೆ · My safe driving', 165, 36, '#93c5fd', 600);
  if (name) text(name, 245, 52, '#ffffff');

  const y = 480;
  ctx.lineWidth = 34;
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
  ctx.beginPath();
  ctx.arc(middle, y, 165, 0, Math.PI * 2);
  ctx.stroke();
  if (score > 0) {
    ctx.strokeStyle = scoreColor(score);
    ctx.beginPath();
    ctx.arc(middle, y, 165, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * score) / 100);
    ctx.stroke();
  }
  text(String(score), y - 12, 140, '#ffffff', 800);
  text('/ 100', y + 80, 38, '#cbd5e1', 600);
  text(`ಕಳೆದ 30 ದಿನ · ${km} ಕಿ.ಮೀ. · Last 30 days`, 715, 36, '#e2e8f0', 600);

  if (badges.length) {
    const step = Math.min(160, (SIZE - 120) / badges.length);
    badges.forEach((id, i) => {
      const x = middle + (i - (badges.length - 1) / 2) * step;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
      ctx.beginPath();
      ctx.arc(x, 835, 62, 0, Math.PI * 2);
      ctx.fill();
      text(BADGES[id].emoji, 840, 62, '#ffffff', 400, x);
    });
  }
  text('Phone GPS ನಿಂದ UCASAAPP ಮಾಡಿದ ಅಂದಾಜು, ಪ್ರಮಾಣಪತ್ರ ಅಲ್ಲ', 975, 28, '#94a3b8', 500);
  text('UCASAAPP estimate from phone GPS. Not a certificate.', 1018, 28, '#94a3b8', 500);

  if (sample) {
    ctx.save();
    ctx.translate(middle, y);
    ctx.rotate(-Math.PI / 8);
    text('ಮಾದರಿ · SAMPLE', 0, 120, 'rgba(255, 255, 255, 0.55)', 800, 0);
    ctx.restore();
  }
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('No picture'))), 'image/png');
  });
}
