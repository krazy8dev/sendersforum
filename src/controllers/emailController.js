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

  if (recipients.length > 1000) {
    return res.status(400).json({ message: "Max 1000 recipients per batch" });
  }

  // Validate recipients structure
  const invalidRecipients = recipients.filter(
    (r) => !r || !r.receiver || !r.receiver.email,
  );
  if (invalidRecipients.length > 0) {
    return res.status(400).json({
      message:
        'Each recipient must have a "receiver" object with an "email" property.',
    });
  }

  try {
    await emailService.sendBulkEmails(
      message,
      recipients,
      provider,
      credentials,
    );
    res.json({ message: `✅ Sent to ${recipients.length} recipients!` });
  } catch (err) {
    console.error("Email sending error:", err);
    res.status(500).json({ message: `❌ Error: ${err.message}` });
  }
}

module.exports = {
  sendBulk,
};
