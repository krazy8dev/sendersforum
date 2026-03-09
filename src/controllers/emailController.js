const emailService = require("../services/emailService");

async function sendBulk(req, res) {
  const { message, recipients, provider, credentials } = req.body;

  if (
    !message ||
    !recipients ||
    !Array.isArray(recipients) ||
    !recipients.length
  ) {
    return res.status(400).json({
      message: "message and recipients (as an array) are required",
    });
  }

  const flatRecipients = [];
  let hasInvalid = false;

  for (const group of recipients) {
    if (!group.workers || !Array.isArray(group.workers)) {
      hasInvalid = true;
      break;
    }
    for (const w of group.workers) {
      if (!w || !w.email) {
        hasInvalid = true;
      } else {
        flatRecipients.push({
          worker: group.decision_maker,
          receiver: {
            name: w.name,
            email: w.email,
          },
        });
      }
    }
  }

  if (hasInvalid || flatRecipients.length === 0) {
    return res.status(400).json({
      message:
        'Each item must have a "workers" array containing objects with an "email" property.',
    });
  }

  if (flatRecipients.length > 1000) {
    return res.status(400).json({ message: "Max 1000 total recipients per batch" });
  }

  try {
    await emailService.sendBulkEmails(
      message,
      flatRecipients,
      provider,
      credentials,
    );
    res.json({ message: `✅ Sent to ${flatRecipients.length} recipients!` });
  } catch (err) {
    console.error("Email sending error:", err);
    res.status(500).json({ message: `❌ Error: ${err.message}` });
  }
}

module.exports = {
  sendBulk,
};
