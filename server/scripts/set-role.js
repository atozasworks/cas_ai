/**
 * Give a user a role (driver | fleet_manager | admin).
 * Admins can add, import and delete black spots in Settings.
 *
 *   node scripts/set-role.js someone@example.com admin
 */
const mongoose = require('mongoose');
const config = require('../config');
const User = require('../models/User');

const ROLES = ['driver', 'fleet_manager', 'admin'];

(async () => {
  const [email, role] = process.argv.slice(2);
  if (!email || !ROLES.includes(role)) {
    console.error(`Usage: node scripts/set-role.js <email> <${ROLES.join('|')}>`);
    process.exit(1);
  }

  await mongoose.connect(config.mongodb.uri, config.mongodb.options);
  const user = await User.findOneAndUpdate(
    { email: email.toLowerCase().trim() },
    { role },
    { new: true }
  );
  await mongoose.disconnect();

  if (!user) {
    console.error(`No user found with email ${email}`);
    process.exit(1);
  }
  console.log(`${user.email} is now "${user.role}". They must log out and log in again to see the change.`);
})().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
