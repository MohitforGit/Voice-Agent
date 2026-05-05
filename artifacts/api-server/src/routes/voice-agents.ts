import { Router, type IRouter } from "express";
import { db, conversations, messages } from "@workspace/db";
import { eq } from "drizzle-orm";
import {
  CreateVoiceAgentConversationParams,
  CreateVoiceAgentConversationBody,
  SendVoiceAgentVoiceMessageParams,
} from "@workspace/api-zod";
import { z } from "zod";
import { openai, ensureCompatibleFormat, speechToText } from "@workspace/integrations-openai-ai-server/audio";
import { retrieveRelevantChunks } from "./knowledge";

const router: IRouter = Router();

const VALID_VOICES = ["alloy", "echo", "fable", "onyx", "nova", "shimmer"] as const;
type Voice = (typeof VALID_VOICES)[number];

const LANGUAGE_INSTRUCTIONS: Record<string, string> = {
  Hindi: "Always respond in Hindi (हिंदी). Use natural, conversational Hindi.",
  Telugu: "Always respond in Telugu (తెలుగు). Use natural, conversational Telugu.",
  Marathi: "Always respond in Marathi (मराठी). Use natural, conversational Marathi.",
  Spanish: "Always respond in Spanish. Use natural, conversational Spanish.",
  French: "Always respond in French. Use natural, conversational French.",
  German: "Always respond in German. Use natural, conversational German.",
};

function resolveVoice(v?: string): Voice {
  if (v && VALID_VOICES.includes(v as Voice)) return v as Voice;
  return "alloy";
}

const VoiceMessageBody = z.object({
  audio: z.string(),
  systemPrompt: z.string(),
  agentName: z.string().optional(),
  greeting: z.string().optional(),
  voiceId: z.string().optional(),
  language: z.string().optional(),
  knowledgeCollectionIds: z.array(z.number()).optional(),
});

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
  const body = VoiceMessageBody.safeParse(req.body);

  if (!params.success || !body.success) {
    res.status(400).json({ error: "Invalid request" });
    return;
  }

  const { id } = params.data;
  const { audio, systemPrompt, agentName, voiceId, language, knowledgeCollectionIds } = body.data;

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

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");

  let userTranscript = "";
  let assistantTranscript = "";

  try {
    // Step 1: Transcribe user audio to enable RAG retrieval
    let contextSection = "";
    if (knowledgeCollectionIds && knowledgeCollectionIds.length > 0) {
      userTranscript = await speechToText(wavBuffer, format === "mp3" ? "mp3" : "wav");
      if (userTranscript) {
        res.write(`data: ${JSON.stringify({ type: "user_transcript", data: userTranscript })}\n\n`);
        const chunks = await retrieveRelevantChunks(userTranscript, knowledgeCollectionIds);
        if (chunks.length > 0) {
          contextSection = `\n\nRelevant knowledge:\n${chunks.map((c, i) => `[${i + 1}] ${c}`).join("\n\n")}`;
        }
      }
    }

    // Step 2: Build enriched system prompt
    const languageInstruction = language && LANGUAGE_INSTRUCTIONS[language]
      ? `\n${LANGUAGE_INSTRUCTIONS[language]}`
      : "";

    const systemContent = [
      systemPrompt,
      agentName ? `Your name is ${agentName}.` : "",
      "Keep responses concise and natural for a phone call. Do not use markdown formatting.",
      languageInstruction,
      contextSection,
    ]
      .filter(Boolean)
      .join(" ");

    const audioBase64 = wavBuffer.toString("base64");
    const voice = resolveVoice(voiceId);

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

    // Step 3: Stream audio response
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
