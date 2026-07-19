import { Router } from "express";
import { buildHRContext, chatWithGemini } from "../services/ai.service";

const aiRouter = Router();

// POST /api/ai/chat
aiRouter.post("/chat", async (req, res) => {
  try {
    const { messages } = req.body as {
      messages: Array<{ role: "user" | "assistant"; content: string }>;
    };

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: "messages array is required" });
    }

    // Build live HR context from DB
    const liveContext = await buildHRContext();

    // Call Gemini
    const reply = await chatWithGemini(messages, liveContext);

    return res.json({ reply });
  } catch (err: any) {
    console.error("[AI Chat Error]", err.message);
    return res.status(500).json({ error: err.message || "AI service error" });
  }
});

export default aiRouter;
