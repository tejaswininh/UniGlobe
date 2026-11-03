
import dotenv from "dotenv";
dotenv.config({ path: ".env.local" });

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "POST only" });
  }

  const { to, message } = req.body || {};

  if (!to || !message) {
    return res.status(400).json({
      success: false,
      error: "to and message are required",
    });
  }

  const {
    TWILIO_ACCOUNT_SID,
    TWILIO_AUTH_TOKEN,
    TWILIO_WHATSAPP_FROM,
  } = process.env;

  if (
    !TWILIO_ACCOUNT_SID ||
    !TWILIO_AUTH_TOKEN ||
    !TWILIO_WHATSAPP_FROM
  ) {
    return res.status(500).json({
      success: false,
      error: "Twilio environment variables are missing",
    });
  }

  try {
    console.log("WhatsApp request parameters:", {
      from: TWILIO_WHATSAPP_FROM,
      to,
      hasMessage: Boolean(message),
    });

    const response = await fetch(
      `https://api.twilio.com/2010-04-01/Accounts/${TWILIO_ACCOUNT_SID}/Messages.json`,
      {
        method: "POST",
        headers: {
          Authorization:
            "Basic " +
            Buffer.from(
              `${TWILIO_ACCOUNT_SID}:${TWILIO_AUTH_TOKEN}`
            ).toString("base64"),
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: new URLSearchParams({
          From: TWILIO_WHATSAPP_FROM,
          To: `whatsapp:${to}`,
          Body: message,
        }),
      }
    );

    const result = await response.json();

    if (!response.ok) {
      console.error("Twilio REST API error:", result);

      return res.status(response.status).json({
        success: false,
        error: result.message || "Twilio request failed",
        code: result.code,
      });
    }

    return res.status(200).json({
      success: true,
      sid: result.sid,
    });
  } catch (err) {
    console.error("WhatsApp request failed:", err.message);

    return res.status(500).json({
      success: false,
      error: "Failed to send WhatsApp message",
    });
  }
}
