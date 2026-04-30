import { useKnowledge } from "@/hooks/use-data";
import { Button } from "@/components/ui/button";
import { Plus, BookOpen, FileText } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { motion } from "framer-motion";

export default function KnowledgeList() {
  const { data: knowledge, isLoading } = useKnowledge();

  if (isLoading) {
    return <div className="p-8 space-y-4">
      <div className="h-10 w-48 bg-muted animate-pulse rounded-md" />
      <div className="h-32 bg-muted animate-pulse rounded-xl" />
    </div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Knowledge Base</h1>
          <p className="text-muted-foreground mt-1">Train your agents with specific facts and documents.</p>
        </div>
        <Button className="gap-2">
          <Plus className="w-4 h-4" />
          Create Collection
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {knowledge?.map((collection, i) => (
          <motion.div
            key={collection.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
          >
            <Card className="hover-elevate transition-all h-full cursor-pointer group">
              <CardContent className="p-6 h-full flex flex-col">
                <div className="flex items-center gap-3 mb-3">
                  <div className="p-2 bg-primary/10 rounded-md text-primary">
                    <BookOpen className="w-5 h-5" />
                  </div>
                  <h3 className="font-semibold text-lg group-hover:text-primary transition-colors">{collection.name}</h3>
                </div>
                <p className="text-sm text-muted-foreground mb-4 flex-1">
                  {collection.description}
                </p>
                <div className="flex items-center text-xs font-medium text-muted-foreground border-t pt-4 mt-auto">
                  <FileText className="w-4 h-4 mr-1.5" />
                  {collection.items.length} items
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
