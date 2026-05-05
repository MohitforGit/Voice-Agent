import { Router, type IRouter, type Request, type Response } from "express";
import { db, knowledgeCollections, knowledgeDocuments, knowledgeChunks } from "@workspace/db";
import { eq, inArray } from "drizzle-orm";
import { z } from "zod";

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

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^\w\s]/g, " ")
    .split(/\s+/)
    .filter((t) => t.length > 1);
}

function bm25Score(
  queryTokens: string[],
  docTokens: string[],
  docFreqs: Map<string, number>,
  numDocs: number,
  avgDocLen: number,
  k1 = 1.5,
  b = 0.75
): number {
  const docLen = docTokens.length;
  const tf = new Map<string, number>();
  for (const t of docTokens) tf.set(t, (tf.get(t) ?? 0) + 1);

  let score = 0;
  for (const term of new Set(queryTokens)) {
    const df = docFreqs.get(term) ?? 0;
    if (df === 0) continue;
    const idf = Math.log((numDocs - df + 0.5) / (df + 0.5) + 1);
    const termFreq = tf.get(term) ?? 0;
    const numerator = termFreq * (k1 + 1);
    const denominator = termFreq + k1 * (1 - b + b * (docLen / avgDocLen));
    score += idf * (numerator / denominator);
  }
  return score;
}

export async function retrieveRelevantChunks(
  query: string,
  collectionIds: number[],
  topK = 5
): Promise<string[]> {
  if (collectionIds.length === 0) return [];

  const chunks = await db
    .select()
    .from(knowledgeChunks)
    .where(inArray(knowledgeChunks.collectionId, collectionIds));

  if (chunks.length === 0) return [];

  const queryTokens = tokenize(query);
  if (queryTokens.length === 0) return chunks.slice(0, topK).map((c) => c.chunkText);

  const tokenizedDocs = chunks.map((c) => tokenize(c.chunkText));
  const numDocs = chunks.length;
  const avgDocLen = tokenizedDocs.reduce((sum, d) => sum + d.length, 0) / numDocs;

  const docFreqs = new Map<string, number>();
  for (const tokens of tokenizedDocs) {
    for (const term of new Set(tokens)) {
      docFreqs.set(term, (docFreqs.get(term) ?? 0) + 1);
    }
  }

  const scored = chunks.map((chunk, i) => ({
    text: chunk.chunkText,
    score: bm25Score(queryTokens, tokenizedDocs[i], docFreqs, numDocs, avgDocLen),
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
    const rows = chunks.map((text, i) => ({
      documentId: doc.id,
      collectionId,
      chunkText: text,
      chunkIndex: i,
      embedding: [] as number[],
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
