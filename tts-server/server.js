import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import WebSocket, { WebSocketServer } from "ws";

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const HTTP_PORT = process.env.PORT || 3001;
const WS_PORT = process.env.WS_PORT || 3001;

/* =========================
   🧠 WEBSOCKET SERVER
========================= */

const wss = new WebSocketServer({ port: WS_PORT });

console.log(`✅ WebSocket running on ws://localhost:${WS_PORT}`);

wss.on("connection", (client) => {
  console.log("🟢 Client connected");

  let geminiSocket;

  // 🔗 Connect to Gemini Live API
  function connectGemini() {
    geminiSocket = new WebSocket(
      `wss://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-exp:streamGenerateContent?key=${process.env.GEMINI_API_KEY}`
    );

    geminiSocket.on("open", () => {
      console.log("🤖 Connected to Gemini Live API");
    });

    geminiSocket.on("message", (data) => {
      // Send response back to frontend
      if (client.readyState === WebSocket.OPEN) {
        client.send(data.toString());
      }
    });

    geminiSocket.on("close", () => {
      console.log("🔴 Gemini disconnected, retrying...");
      setTimeout(connectGemini, 1000);
    });

    geminiSocket.on("error", (err) => {
      console.error("❌ Gemini error:", err.message);
    });
  }

  connectGemini();

  // 📩 Receive from frontend → send to Gemini
  client.on("message", (message) => {
    if (geminiSocket?.readyState === WebSocket.OPEN) {
      geminiSocket.send(message);
    }
  });

  client.on("close", () => {
    console.log("🔴 Client disconnected");
    geminiSocket?.close();
  });

  client.on("error", (err) => {
    console.error("Client error:", err.message);
  });
});

/* =========================
   🔊 HUGGING FACE TTS API
========================= */

app.post("/api/tts", async (req, res) => {
  try {
    const { text } = req.body;

    if (!text) {
      return res.status(400).json({ error: "Text is required" });
    }

    const response = await fetch(
      "https://api-inference.huggingface.co/models/facebook/mms-tts-eng",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.HF_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ inputs: text }),
      }
    );

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(errText);
    }

    const buffer = await response.arrayBuffer();

    res.setHeader("Content-Type", "audio/wav");
    res.send(Buffer.from(buffer));
  } catch (error) {
    console.error("TTS Error:", error.message);
    res.status(500).json({ error: "TTS failed" });
  }
});

/* =========================
   ❤️ HEALTH CHECK
========================= */

app.get("/", (req, res) => {
  res.send("🚀 Jarvis Backend Running");
});

app.listen(HTTP_PORT, () => {
  console.log(`🌐 HTTP server running on http://localhost:${HTTP_PORT}`);
});