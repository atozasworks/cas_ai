const aiAssistant = require('../services/aiAssistantService');
const { asyncHandler } = require('../middleware/errorHandler');

exports.chatWithAssistant = asyncHandler(async (req, res) => {
  const { message, drivingContext } = req.body;

  // ATOZAS plans: the question was counted by the route. Give it back when no AI model answered
  // (no API key, the provider failed, or the request broke).
  const giveBack = () => { if (req.atozasRefund) req.atozasRefund().catch(() => {}); };
  const result = await aiAssistant.chat(message, drivingContext).catch((err) => { giveBack(); throw err; });
  if (result.provider === 'offline') giveBack();

  res.json({
    success: true,
    reply: result.response,
    provider: result.provider,
    model: result.model,
  });
});

//
