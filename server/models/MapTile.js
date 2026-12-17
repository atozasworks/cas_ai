const mongoose = require('mongoose');

/** Roads and zones of one small map square, kept so OpenStreetMap is not asked on every drive. */
const mapTileSchema = new mongoose.Schema({
  key: { type: String, required: true, unique: true },
  ways: { type: [mongoose.Schema.Types.Mixed], default: [] },
  zones: { type: [mongoose.Schema.Types.Mixed], default: [] },
  fetchedAt: { type: Date, required: true },
});

module.exports = mongoose.model('MapTile', mapTileSchema);
