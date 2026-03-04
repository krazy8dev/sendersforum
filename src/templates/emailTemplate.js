/**
 * Generates an HTML email template for a specific user
 * @param {Object} data - Template data
 * @param {string} data.name - The recipient's name
 * @param {string} data.message - The custom message for the user
 * @param {string} data.worker - The worker's name to display in the email body
 * @returns {string} - The generated HTML string
 */
function generateEmailTemplate({ name, message, worker }) {
  // Convert basic line breaks to paragraphs/br tags to preserve formatting
  const formattedMessage = message
    .replace(/\n\n/g, "</p><p>")
    .replace(/\n/g, "<br>");

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <style>
        body {
          font-family: Arial, sans-serif;
          color: #000000;
          font-size: 14px;
          line-height: 1.5;
          margin: 0;
          padding: 0;
        }
        .content {
          padding: 5px;
        }
        .footer {
          margin-top: 30px;
          font-size: 12px;
          color: #666666;
        }
      </style>
    </head>
    <body>
      <div class="content">
        <p>Hi ${name},</p>
        
        <p>${formattedMessage}</p>

        <p>${worker}</p>
      </div>
    </body>
    </html>
  `;
}

module.exports = {
  generateEmailTemplate,
};
