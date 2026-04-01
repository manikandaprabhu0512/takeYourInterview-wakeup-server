import twilio from "twilio";

const client = twilio(
  process.env.TWILIO_ACCOUNT_SID,
  process.env.TWILIO_AUTH_TOKEN,
);

export async function sendWhatsApp({ visitorIp, path, asgStatus, timestamp }) {
  console.log("Sending whatsapp message...");

  const message = `
🚨 *takeYourInterview.ai — Server Request*

Someone just visited your app!

📍 *Page visited:* ${path}
🌐 *Visitor IP:* ${visitorIp}
⏰ *Time:* ${timestamp}
⚡ *AGS Status:* ${asgStatus}

Your ASG instance is starting up.
It'll be ready in ~2-5 minutes.
  `.trim();

  console.log("From: ", process.env.TWILIO_WHATSAPP_FROM);
  console.log("To: ", process.env.TWILIO_WHATSAPP_TO);

  await client.messages.create({
    from: process.env.TWILIO_WHATSAPP_FROM,
    to: process.env.TWILIO_WHATSAPP_TO,
    body: message,
  });
}
