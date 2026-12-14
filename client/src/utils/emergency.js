/**
 * Emergency helpers: India's public emergency numbers and the
 * links used to call or message someone from the phone.
 */

export const EMERGENCY_NUMBERS = {
  helpline: '112', // national emergency response (police, fire, ambulance)
  ambulance: '108',
  police: '100',
};

export const MAX_EMERGENCY_CONTACTS = 5;

const digitsOnly = (phone) => String(phone || '').replace(/[^\d+]/g, '');

export function telLink(phone) {
  return `tel:${digitsOnly(phone)}`;
}

export function smsLink(phone, body) {
  return `sms:${digitsOnly(phone)}?body=${encodeURIComponent(body || '')}`;
}

/** WhatsApp needs the country code; a bare 10-digit number is treated as Indian. */
export function whatsappLink(phone, body) {
  let digits = String(phone || '').replace(/\D/g, '');
  if (digits.length === 10) digits = `91${digits}`;
  return `https://wa.me/${digits}?text=${encodeURIComponent(body || '')}`;
}

export function mapLink(position) {
  if (!position || !Number.isFinite(position.latitude) || !Number.isFinite(position.longitude)) return null;
  return `https://maps.google.com/?q=${position.latitude.toFixed(6)},${position.longitude.toFixed(6)}`;
}

export function buildEmergencyMessage({ name, position, plateNumber } = {}) {
  const who = name ? `${name} may have been` : 'I may have been';
  const parts = [`EMERGENCY: ${who} in a road accident and may need help.`];
  if (plateNumber) parts.push(`Vehicle: ${plateNumber}.`);
  const link = mapLink(position);
  parts.push(link ? `Location: ${link}` : 'Location not available.');
  parts.push('Sent from UCASAAPP.');
  return parts.join(' ');
}
