import { Router, type IRouter } from "express";
import { db, conversations, messages } from "@workspace/db";
import { eq } from "drizzle-orm";
import {
  CreateVoiceAgentConversationParams,
  CreateVoiceAgentConversationBody,
  SendVoiceAgentVoiceMessageParams,
  SendVoiceAgentVoiceMessageBody,
} from "@workspace/api-zod";
import { openai, ensureCompatibleFormat } from "@workspace/integrations-openai-ai-server/audio";

const router: IRouter = Router();

const VALID_VOICES = ["alloy", "echo", "fable", "onyx", "nova", "shimmer"] as const;
type Voice = (typeof VALID_VOICES)[number];

function resolveVoice(v?: string): Voice {
  if (v && VALID_VOICES.includes(v as Voice)) return v as Voice;
  return "alloy";
}

router.post("/voice-agents/:agentId/conversations", async (req, res) => {
  const params = CreateVoiceAgentConversationParams.safeParse(req.params);
  const body = CreateVoiceAgentConversationBody.safeParse(req.body);
  if (!params.success || !body.success) {
    res.status(400).json({ error: "Invalid request" });
    return;
  }

  const [conversation] = await db
    .insert(conversations)
    .values({ title: body.data.title })
    .returning();

  res.status(201).json({
    id: conversation.id,
    title: conversation.title,
    createdAt: conversation.createdAt,
  });
});

router.post("/voice-agents/:agentId/conversations/:id/voice-messages", async (req, res) => {
  const params = SendVoiceAgentVoiceMessageParams.safeParse(req.params);
  const body = SendVoiceAgentVoiceMessageBody.safeParse(req.body);

  if (!params.success || !body.success) {
    res.status(400).json({ error: "Invalid request" });
    return;
  }

  const { id } = params.data;
  const { audio, systemPrompt, agentName, voiceId } = body.data;

  const conversationRows = await db
    .select()
    .from(conversations)
    .where(eq(conversations.id, id))
    .limit(1);

  if (conversationRows.length === 0) {
    res.status(404).json({ error: "Conversation not found" });
    return;
  }

  const priorMessages = await db
    .select()
    .from(messages)
    .where(eq(messages.conversationId, id));

  const audioBuffer = Buffer.from(audio, "base64");
  const { buffer: wavBuffer, format } = await ensureCompatibleFormat(audioBuffer);
  const audioBase64 = wavBuffer.toString("base64");

  const voice = resolveVoice(voiceId);

  const systemContent = [
    systemPrompt,
    agentName ? `Your name is ${agentName}.` : "",
    "Keep responses concise and natural for a phone call. Do not use markdown formatting.",
  ]
    .filter(Boolean)
    .join(" ");

  const chatMessages: Parameters<typeof openai.chat.completions.create>[0]["messages"] = [
    { role: "system", content: systemContent },
    ...priorMessages.map((m) => ({
      role: m.role as "user" | "assistant",
      content: m.content,
    })),
    {
      role: "user",
      content: [
        {
          type: "input_audio" as const,
          input_audio: { data: audioBase64, format },
        },
      ],
    },
  ];

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");

  let userTranscript = "";
  let assistantTranscript = "";

  try {
    const stream = await openai.chat.completions.create({
      model: "gpt-audio",
      modalities: ["text", "audio"],
      audio: { voice, format: "pcm16" },
      messages: chatMessages,
      stream: true,
    });

    for await (const chunk of stream) {
      const delta = (chunk.choices?.[0]?.delta) as Record<string, unknown> | undefined;
      if (!delta) continue;

      const audioDelta = delta.audio as Record<string, string> | undefined;
      if (!audioDelta) continue;

      if (audioDelta.transcript) {
        assistantTranscript += audioDelta.transcript;
        res.write(`data: ${JSON.stringify({ type: "transcript", data: audioDelta.transcript })}\n\n`);
      }
      if (audioDelta.data) {
        res.write(`data: ${JSON.stringify({ type: "audio", data: audioDelta.data })}\n\n`);
      }
    }

    await db.insert(messages).values([
      { conversationId: id, role: "user", content: userTranscript || "[voice message]" },
      { conversationId: id, role: "assistant", content: assistantTranscript },
    ]);

    res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
    res.end();
  } catch (err) {
    req.log.error({ err }, "Voice agent stream error");
    if (!res.headersSent) {
      res.status(500).json({ error: "Voice processing failed" });
    } else {
      res.write(`data: ${JSON.stringify({ type: "error", error: "Voice processing failed" })}\n\n`);
      res.end();
    }
  }
});

export default router;
