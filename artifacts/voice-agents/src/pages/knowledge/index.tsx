import { useState, useRef } from "react";
import {
  useKnowledgeCollections,
  useCreateKnowledgeCollection,
  useDeleteKnowledgeCollection,
  useUploadDocument,
  useDeleteDocument,
  type KnowledgeCollectionApi,
} from "@/hooks/use-data";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import {
  Plus, BookOpen, FileText, Trash2, Upload, ChevronDown, ChevronRight, Loader2,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

export default function KnowledgePage() {
  const { data: collections = [], isLoading } = useKnowledgeCollections();
  const createCollection = useCreateKnowledgeCollection();
  const deleteCollection = useDeleteKnowledgeCollection();
  const uploadDocument = useUploadDocument();
  const deleteDocument = useDeleteDocument();

  const [newCollDialog, setNewCollDialog] = useState(false);
  const [newCollName, setNewCollName] = useState("");
  const [newCollDesc, setNewCollDesc] = useState("");

  const [uploadDialog, setUploadDialog] = useState<KnowledgeCollectionApi | null>(null);
  const [docTitle, setDocTitle] = useState("");
  const [docContent, setDocContent] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ type: "collection"; id: number } | { type: "document"; id: number } | null>(null);

  const handleCreateCollection = () => {
    if (!newCollName.trim()) return;
    createCollection.mutate(
      { name: newCollName.trim(), description: newCollDesc.trim() },
      {
        onSuccess: () => {
          setNewCollDialog(false);
          setNewCollName("");
          setNewCollDesc("");
        },
      }
    );
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setDocTitle(file.name.replace(/\.[^.]+$/, ""));
    const text = await file.text();
    setDocContent(text);
    e.target.value = "";
  };

  const handleUpload = () => {
    if (!uploadDialog || !docTitle.trim() || !docContent.trim()) return;
    uploadDocument.mutate(
      { collectionId: uploadDialog.id, title: docTitle.trim(), content: docContent.trim() },
      {
        onSuccess: () => {
          setUploadDialog(null);
          setDocTitle("");
          setDocContent("");
        },
      }
    );
  };

  const confirmDelete = () => {
    if (!deleteTarget) return;
    if (deleteTarget.type === "collection") {
      deleteCollection.mutate(deleteTarget.id, { onSuccess: () => setDeleteTarget(null) });
    } else {
      deleteDocument.mutate(deleteTarget.id, { onSuccess: () => setDeleteTarget(null) });
    }
  };

  if (isLoading) {
    return (
      <div className="p-8 space-y-4">
        <div className="h-10 w-48 bg-muted animate-pulse rounded-md" />
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((i) => <div key={i} className="h-40 bg-muted animate-pulse rounded-xl" />)}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Knowledge Base</h1>
          <p className="text-muted-foreground mt-1">
            Upload documents and assign them to agents for accurate, grounded answers.
          </p>
        </div>
        <Button className="gap-2" onClick={() => setNewCollDialog(true)}>
          <Plus className="w-4 h-4" />
          New Collection
        </Button>
      </div>

      {collections.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 gap-4 text-center">
          <div className="p-4 bg-primary/10 rounded-full">
            <BookOpen className="w-10 h-10 text-primary" />
          </div>
          <h3 className="text-lg font-semibold">No collections yet</h3>
          <p className="text-sm text-muted-foreground max-w-xs">
            Create a collection, upload documents, then assign it to an agent to enable RAG-powered answers.
          </p>
          <Button onClick={() => setNewCollDialog(true)} className="gap-2">
            <Plus className="w-4 h-4" /> Create your first collection
          </Button>
        </div>
      ) : (
        <div className="space-y-4">
          {collections.map((collection, i) => (
            <motion.div
              key={collection.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.04 }}
            >
              <Card className="border-border/60 shadow-sm">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <button
                      className="flex items-center gap-3 text-left flex-1 min-w-0"
                      onClick={() => setExpandedId(expandedId === collection.id ? null : collection.id)}
                    >
                      <div className="p-2 bg-primary/10 rounded-md text-primary shrink-0">
                        <BookOpen className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <CardTitle className="text-base truncate">{collection.name}</CardTitle>
                        {collection.description && (
                          <CardDescription className="text-xs truncate mt-0.5">
                            {collection.description}
                          </CardDescription>
                        )}
                      </div>
                      <Badge variant="secondary" className="shrink-0 ml-2">
                        {collection.documentCount} doc{collection.documentCount !== 1 ? "s" : ""}
                      </Badge>
                      {expandedId === collection.id
                        ? <ChevronDown className="w-4 h-4 text-muted-foreground ml-1 shrink-0" />
                        : <ChevronRight className="w-4 h-4 text-muted-foreground ml-1 shrink-0" />}
                    </button>

                    <div className="flex gap-1 ml-2 shrink-0">
                      <Button
                        size="sm"
                        variant="outline"
                        className="gap-1.5 text-xs"
                        onClick={() => { setUploadDialog(collection); setDocTitle(""); setDocContent(""); }}
                      >
                        <Upload className="w-3 h-3" /> Add Document
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-8 w-8 text-destructive hover:text-destructive"
                        onClick={() => setDeleteTarget({ type: "collection", id: collection.id })}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>

                <AnimatePresence>
                  {expandedId === collection.id && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.2 }}
                      className="overflow-hidden"
                    >
                      <CardContent className="pt-0 border-t">
                        {collection.documents.length === 0 ? (
                          <p className="text-sm text-muted-foreground py-4 text-center">
                            No documents yet. Click "Add Document" to upload one.
                          </p>
                        ) : (
                          <ScrollArea className="max-h-64 mt-3">
                            <div className="space-y-2 pr-2">
                              {collection.documents.map((doc) => (
                                <div
                                  key={doc.id}
                                  className="flex items-center justify-between p-3 rounded-lg bg-muted/30 border border-border/50"
                                >
                                  <div className="flex items-center gap-2 min-w-0">
                                    <FileText className="w-4 h-4 text-muted-foreground shrink-0" />
                                    <span className="text-sm font-medium truncate">{doc.title}</span>
                                  </div>
                                  <div className="flex items-center gap-2 shrink-0">
                                    <span className="text-xs text-muted-foreground">
                                      {new Date(doc.createdAt).toLocaleDateString()}
                                    </span>
                                    <Button
                                      size="icon"
                                      variant="ghost"
                                      className="h-7 w-7 text-destructive hover:text-destructive"
                                      onClick={() => setDeleteTarget({ type: "document", id: doc.id })}
                                    >
                                      <Trash2 className="w-3 h-3" />
                                    </Button>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </ScrollArea>
                        )}
                      </CardContent>
                    </motion.div>
                  )}
                </AnimatePresence>
              </Card>
            </motion.div>
          ))}
        </div>
      )}

      {/* New Collection Dialog */}
      <Dialog open={newCollDialog} onOpenChange={setNewCollDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>New Collection</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label>Name</Label>
              <Input
                placeholder="e.g. Product Catalogue"
                value={newCollName}
                onChange={(e) => setNewCollName(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleCreateCollection()}
              />
            </div>
            <div className="space-y-2">
              <Label>Description <span className="text-muted-foreground">(optional)</span></Label>
              <Input
                placeholder="What this collection contains…"
                value={newCollDesc}
                onChange={(e) => setNewCollDesc(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setNewCollDialog(false)}>Cancel</Button>
            <Button
              onClick={handleCreateCollection}
              disabled={!newCollName.trim() || createCollection.isPending}
            >
              {createCollection.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Create
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Upload Document Dialog */}
      <Dialog open={!!uploadDialog} onOpenChange={(o) => !o && setUploadDialog(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Add Document to "{uploadDialog?.name}"</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label>Title</Label>
              <Input
                placeholder="e.g. Pricing Guide 2024"
                value={docTitle}
                onChange={(e) => setDocTitle(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label>Content</Label>
                <div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".txt,.md,.csv"
                    className="hidden"
                    onChange={handleFileChange}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="gap-1.5 text-xs"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <Upload className="w-3 h-3" /> Upload .txt file
                  </Button>
                </div>
              </div>
              <Textarea
                placeholder="Paste document content here, or upload a .txt / .md file above…"
                className="h-48 font-mono text-xs leading-relaxed resize-none"
                value={docContent}
                onChange={(e) => setDocContent(e.target.value)}
              />
              <p className="text-xs text-muted-foreground">
                Content is automatically chunked and embedded for semantic search.
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setUploadDialog(null)}>Cancel</Button>
            <Button
              onClick={handleUpload}
              disabled={!docTitle.trim() || !docContent.trim() || uploadDocument.isPending}
            >
              {uploadDocument.isPending ? (
                <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Indexing…</>
              ) : (
                <><Upload className="w-4 h-4 mr-2" /> Upload & Index</>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              {deleteTarget?.type === "collection"
                ? "This will permanently delete the collection and all its documents and embeddings."
                : "This will permanently delete the document and its embeddings."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete} className="bg-destructive hover:bg-destructive/90">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
