const Vehicle = require('../models/Vehicle');
const { asyncHandler, AppError } = require('../middleware/errorHandler');

// GET /admin/ambulances — the ones waiting for approval first
exports.listForAdmin = asyncHandler(async (req, res) => {
  const vehicles = await Vehicle.find({ type: 'emergency', isActive: true })
    .sort({ createdAt: -1 }).limit(300).populate('owner', 'name email').lean();
  const ambulances = vehicles.map((v) => ({
    id: String(v._id),
    plateNumber: v.plateNumber,
    make: v.make,
    model: v.model,
    phone: v.phone,
    approval: v.ambulanceApproval || 'pending',
    createdAt: v.createdAt,
    owner: v.owner && { name: v.owner.name, email: v.owner.email },
  }));
  ambulances.sort((a, b) => (b.approval === 'pending') - (a.approval === 'pending'));
  res.json({ success: true, ambulances });
});

// PATCH /admin/ambulances/:id  { approval: 'approved' | 'rejected' }
exports.setApproval = asyncHandler(async (req, res) => {
  const vehicle = await Vehicle.findOneAndUpdate(
    { _id: req.params.id, type: 'emergency' }, { ambulanceApproval: req.body.approval }, { new: true }
  );
  if (!vehicle) throw new AppError('Ambulance not found', 404);
  res.json({ success: true });
});
