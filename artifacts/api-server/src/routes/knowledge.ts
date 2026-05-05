import { Router, type IRouter, type Request, type Response } from "express";
import { db, knowledgeCollections, knowledgeDocuments, knowledgeChunks } from "@workspace/db";
import { eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { openai } from "@workspace/integrations-openai-ai-server/audio";

const router: IRouter = Router();

const CHUNK_SIZE = 800;
const CHUNK_OVERLAP = 100;

function chunkText(text: string): string[] {
  const chunks: string[] = [];
  let start = 0;
  while (start < text.length) {
    const end = Math.min(start + CHUNK_SIZE, text.length);
    chunks.push(text.slice(start, end).trim());
    if (end === text.length) break;
    start = end - CHUNK_OVERLAP;
  }
  return chunks.filter((c) => c.length > 20);
}

async function embedTexts(texts: string[]): Promise<number[][]> {
  const res = await openai.embeddings.create({
    model: "text-embedding-3-small",
    input: texts,
  });
  return res.data.map((d) => d.embedding);
}

export async function retrieveRelevantChunks(
  query: string,
  collectionIds: number[],
  topK = 5
): Promise<string[]> {
  if (collectionIds.length === 0) return [];

  const [queryEmbedding] = await embedTexts([query]);

  const chunks = await db
    .select()
    .from(knowledgeChunks)
    .where(inArray(knowledgeChunks.collectionId, collectionIds));

  if (chunks.length === 0) return [];

  const cosineSimilarity = (a: number[], b: number[]): number => {
    let dot = 0;
    let normA = 0;
    let normB = 0;
    for (let i = 0; i < a.length; i++) {
      dot += a[i] * b[i];
      normA += a[i] * a[i];
      normB += b[i] * b[i];
    }
    const denom = Math.sqrt(normA) * Math.sqrt(normB);
    return denom === 0 ? 0 : dot / denom;
  };

  const scored = chunks.map((chunk) => ({
    text: chunk.chunkText,
    score: cosineSimilarity(queryEmbedding, chunk.embedding),
  }));

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, topK).map((s) => s.text);
}

router.get("/knowledge/collections", async (_req: Request, res: Response) => {
  const collections = await db
    .select()
    .from(knowledgeCollections)
    .orderBy(knowledgeCollections.createdAt);

  const withCounts = await Promise.all(
    collections.map(async (c) => {
      const docs = await db
        .select({ id: knowledgeDocuments.id, title: knowledgeDocuments.title, createdAt: knowledgeDocuments.createdAt })
        .from(knowledgeDocuments)
        .where(eq(knowledgeDocuments.collectionId, c.id));
      return { ...c, documentCount: docs.length, documents: docs };
    })
  );

  res.json(withCounts);
});

const CreateCollectionBody = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
});

router.post("/knowledge/collections", async (req: Request, res: Response) => {
  const body = CreateCollectionBody.safeParse(req.body);
  if (!body.success) { res.status(400).json({ error: "Invalid request" }); return; }

  const [collection] = await db
    .insert(knowledgeCollections)
    .values({ name: body.data.name, description: body.data.description ?? "" })
    .returning();

  res.status(201).json({ ...collection, documentCount: 0, documents: [] });
});

router.delete("/knowledge/collections/:id", async (req: Request, res: Response) => {
  const id = parseInt(String(req.params.id), 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  await db.delete(knowledgeCollections).where(eq(knowledgeCollections.id, id));
  res.json({ ok: true });
});

const UploadDocumentBody = z.object({
  title: z.string().min(1),
  content: z.string().min(1),
});

router.post("/knowledge/collections/:id/documents", async (req: Request, res: Response) => {
  const collectionId = parseInt(String(req.params.id), 10);
  if (isNaN(collectionId)) { res.status(400).json({ error: "Invalid collection id" }); return; }

  const body = UploadDocumentBody.safeParse(req.body);
  if (!body.success) { res.status(400).json({ error: "Invalid request" }); return; }

  const existing = await db
    .select({ id: knowledgeCollections.id })
    .from(knowledgeCollections)
    .where(eq(knowledgeCollections.id, collectionId))
    .limit(1);
  if (existing.length === 0) { res.status(404).json({ error: "Collection not found" }); return; }

  const [doc] = await db
    .insert(knowledgeDocuments)
    .values({ collectionId, title: body.data.title })
    .returning();

  const chunks = chunkText(body.data.content);
  if (chunks.length > 0) {
    const embeddings = await embedTexts(chunks);
    const rows = chunks.map((text, i) => ({
      documentId: doc.id,
      collectionId,
      chunkText: text,
      chunkIndex: i,
      embedding: embeddings[i],
    }));
    await db.insert(knowledgeChunks).values(rows);
  }

  res.status(201).json({ ...doc, chunkCount: chunks.length });
});

router.delete("/knowledge/documents/:id", async (req: Request, res: Response) => {
  const id = parseInt(String(req.params.id), 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  await db.delete(knowledgeDocuments).where(eq(knowledgeDocuments.id, id));
  res.json({ ok: true });
});

export default router;
