import "dotenv/config";
import express from "express";
import cors from "cors";
import { startASGInstance, wakeUpASG } from "./asg.js";
import { sendWhatsApp } from "./whatsapp.js";
import { isASGOnline } from "./checker.js";

const app = express();
const PORT = process.env.PORT || 3000;

app.use(
  cors({
    origin: [
      "http://localhost:5173",
      "https://take-your-interview-front-end.vercel.app",
    ],
    credentials: true,
  }),
);
app.use(express.json());

let lastNotified = null;
const NOTIFY_COOLDOWN = 5 * 60 * 1000; // 5 minutes

// ── Health check — Render needs this ─────────────────────
app.get("/health", (req, res) => {
  res.json({
    status: "online",
    service: "wake-up-server",
    timestamp: new Date().toISOString(),
  });
});

// ── Main wake-up endpoint ─────────────────────────────────
// Called by frontend when EC2 is unreachable
app.post("/wake", async (req, res) => {
  const visitorIp =
    req.headers["x-forwarded-for"]?.split(",")[0] ||
    req.socket.remoteAddress ||
    "Unknown";

  const path = req.body.path || "/";
  const timestamp = new Date().toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    dateStyle: "medium",
    timeStyle: "short",
  });

  try {
    // Start ASG instance
    console.log("Starting ASG Instance....");
    const asgResult = await wakeUpASG();
    console.log("Result: ", asgResult);

    // Send WhatsApp notification
    // But only if cooldown has passed — avoid spam
    const now = Date.now();
    const shouldNotify = !lastNotified || now - lastNotified > NOTIFY_COOLDOWN;

    if (shouldNotify) {
      lastNotified = now;
      // Fire and forget — don't block response
      sendWhatsApp({
        visitorIp,
        path,
        asgStatus: asgResult.instances > 0 ? "running" : "not running",
        timestamp,
      }).catch((err) => {
        console.error("WhatsApp notification failed:", err.message);
      });
    }

    res.json({
      success: true,
      asg: asgResult,
      message: "Server is waking up. Ready in ~60 seconds.",
      retryAfter: 60,
    });
  } catch (error) {
    console.error("Wake-up error:", error.message);
    res.status(500).json({
      success: false,
      message: "Failed to start server",
      error: error.message,
    });
  }
});

// ── Poll endpoint ─────────────────────────────────────────
// Frontend polls this every 10 seconds
// to know when EC2 is back online
app.get("/check", async (req, res) => {
  const online = await isASGOnline();

  res.json({
    online,
    url: online ? process.env.INTERVIEW_AWS_URL : null,
    message: online ? "Server is online" : "Server is still warming up",
  });
});

app.listen(PORT, () => {
  console.log(`Wake-up server running on port ${PORT}`);
});
