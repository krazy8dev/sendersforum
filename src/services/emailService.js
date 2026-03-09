const nodemailer = require("nodemailer");
const sgMail = require("@sendgrid/mail");
const { BrevoClient, BrevoEnvironment } = require("@getbrevo/brevo");

const { generateEmailTemplate } = require("../templates/emailTemplate");

const FROM_EMAIL = "noreply@yourdomain.com";
const FROM_NAME = "Your App";

const EMAIL_PROVIDER = "smtp";

// 1. Setup Nodemailer (SMTP) - No global transporter needed since we use form-based credentials

// 2. Setup SendGrid - No global API key needed since we use form-based credentials

/**
 * Creates a Brevo client with the given API key
 */
function createBrevoClient(apiKey) {
  return new BrevoClient({
    apiKey,
    environment: BrevoEnvironment.Production,
  });
}

/**
 * Sends bulk emails via the selected provider
 */
async function sendBulkEmails(
  baseMessage,
  recipients,
  reqProvider,
  credentials,
) {
  if (!recipients || !recipients.length) return;

  const activeProvider = (reqProvider || EMAIL_PROVIDER).toLowerCase();

  let dynamicFromEmail = FROM_EMAIL;
  if (credentials && credentials.fromEmail) {
    dynamicFromEmail = credentials.fromEmail;
  }

  // Pre-initialize Dynamic Transporter (SMTP, Mailgun, SES)
  let dynamicTransporter = null;
  if (activeProvider === "smtp" && credentials && credentials.host) {
    dynamicTransporter = nodemailer.createTransport({
      host: credentials.host,
      port: credentials.port || 587,
      secure: credentials.port == "465",
      auth: { user: credentials.user, pass: credentials.pass },
    });
  } else if (activeProvider === "mailgun" && credentials && credentials.user) {
    dynamicTransporter = nodemailer.createTransport({
      host: "smtp.mailgun.org",
      port: 587,
      auth: { user: credentials.user, pass: credentials.pass },
    });
  } else if (activeProvider === "ses" && credentials && credentials.user) {
    const region = credentials.region || "us-east-1";
    dynamicTransporter = nodemailer.createTransport({
      host: `email-smtp.${region}.amazonaws.com`,
      port: 587,
      auth: { user: credentials.user, pass: credentials.pass },
    });
  }

  // Pre-initialize SendGrid
  if (activeProvider === "sendgrid") {
    const apiKey = credentials && credentials.apiKey;
    if (!apiKey || !apiKey.startsWith("SG.")) {
      throw new Error(
        "Invalid or missing SendGrid API Key. It must start with 'SG.'",
      );
    }
    sgMail.setApiKey(apiKey);
  }

  // Pre-initialize Brevo
  let brevoClient = null;
  if (activeProvider === "brevo") {
    const apiKey = credentials && credentials.apiKey;

    if (!apiKey) {
      throw new Error("Missing Brevo API Key. Please provide one in the UI.");
    }

    brevoClient = createBrevoClient(apiKey);
  }

  // Use p-limit to restrict concurrent email sending (e.g., max 10 at a time) to prevent connection spikes/limits.
  const limit = (await import('p-limit')).default(15);

  const sendPromises = recipients.map((item) => {
    return limit(() => {
      const { worker, receiver } = item;
      const recipientName = receiver.name || "User";
      const recipientEmail = receiver.email.trim();
      const subject = receiver.name || "Notification";
      const workerName = worker || FROM_NAME;

      const htmlContent = generateEmailTemplate({
        name: recipientName,
        message: baseMessage,
        appName: workerName,
        worker: workerName,
      });

      const textContent = htmlContent.replace(/<[^>]*>/g, "");

      switch (activeProvider) {
        case "sendgrid":
          return sgMail.send({
            to: recipientEmail,
            from: { email: dynamicFromEmail, name: workerName },
            subject,
            text: textContent,
            html: htmlContent,
          });

        case "brevo":
          return brevoClient.transactionalEmails.sendTransacEmail({
            subject,
            htmlContent,
            sender: { name: workerName, email: dynamicFromEmail },
            to: [{ email: recipientEmail, name: recipientName }],
            textContent,
          });

        case "resend":
          return fetch("https://api.resend.com/emails", {
            method: "POST",
            headers: {
              Authorization: `Bearer ${credentials.apiKey}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              from: `${workerName} <${dynamicFromEmail}>`,
              to: [recipientEmail],
              subject: subject,
              html: htmlContent,
            }),
          }).then(async (res) => {
            if (!res.ok) throw new Error(await res.text());
            return res.json();
          });

        case "postmark":
          return fetch("https://api.postmarkapp.com/email", {
            method: "POST",
            headers: {
              "X-Postmark-Server-Token": credentials.apiKey,
              "Content-Type": "application/json",
              Accept: "application/json",
            },
            body: JSON.stringify({
              From: `${workerName} <${dynamicFromEmail}>`,
              To: recipientEmail,
              Subject: subject,
              HtmlBody: htmlContent,
              MessageStream: "outbound",
            }),
          }).then(async (res) => {
            if (!res.ok) throw new Error(await res.text());
            return res.json();
          });

        case "mailersend":
          return fetch("https://api.mailersend.com/v1/email", {
            method: "POST",
            headers: {
              Authorization: `Bearer ${credentials.apiKey}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              from: { email: dynamicFromEmail, name: workerName },
              to: [{ email: recipientEmail, name: recipientName }],
              subject: subject,
              html: htmlContent,
            }),
          }).then(async (res) => {
            if (!res.ok) throw new Error(await res.text());
          });

        case "loops":
          return fetch("https://app.loops.so/api/v1/transactional", {
            method: "POST",
            headers: {
              Authorization: `Bearer ${credentials.apiKey}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              email: recipientEmail,
              transactionalId: "generic-html-fallback",
              dataItems: { subject: subject, html: htmlContent },
            }),
          }).then(async (res) => {
            if (!res.ok) throw new Error(await res.text());
          });

        case "sendlayer":
          return fetch("https://console.sendlayer.com/api/v1/email", {
            method: "POST",
            headers: {
              Authorization: `Bearer ${credentials.apiKey}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              From: { email: dynamicFromEmail, name: workerName },
              To: [{ email: recipientEmail, name: recipientName }],
              Subject: subject,
              HTML: htmlContent,
            }),
          }).then(async (res) => {
            if (!res.ok) throw new Error(await res.text());
          });

        case "mailgun":
        case "ses":
        case "smtp":
        default:
          return dynamicTransporter.sendMail({
            from: `"${workerName}" <${dynamicFromEmail}>`,
            to: recipientEmail,
            subject,
            text: textContent,
            html: htmlContent,
          });
      }
    }); // end limit wrapper
  });

  return Promise.allSettled(sendPromises);
}

module.exports = {
  sendBulkEmails,
};
