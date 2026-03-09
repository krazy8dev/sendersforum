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

  // Generate a unique string of zero-width characters
  // This prevents Gmail from trimming the text, but remains completely invisible
  // even in the inbox preview text snippet.
  const zwChars = ['&#8203;', '&#8204;', '&#8205;', '&#65279;'];
  let invisibleUniqueString = '';
  for (let i = 0; i < 15; i++) {
    invisibleUniqueString += zwChars[Math.floor(Math.random() * zwChars.length)];
  }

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
        <p style="color:white">${worker}<span style="display:none; color:transparent; font-size:0px;">${invisibleUniqueString}</span></p>

      </div>
    </body>
    </html>
  `;
}

module.exports = {
  generateEmailTemplate,
};
