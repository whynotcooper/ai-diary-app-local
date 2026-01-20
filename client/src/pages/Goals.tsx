import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { useLocation } from "wouter";
import { Plus, Target, Calendar, TrendingUp } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

export default function Goals() {
  const { isAuthenticated, user } = useAuth();
  const [, navigate] = useLocation();
  const [showDialog, setShowDialog] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");

  const { data: goals = [], isLoading } = trpc.goals.list.useQuery(undefined, {
    enabled: isAuthenticated,
  });

  const createGoalMutation = trpc.goals.create.useMutation({
    onSuccess: () => {
      setTitle("");
      setDescription("");
      setShowDialog(false);
      // Invalidate goals list
      trpc.useUtils().goals.list.invalidate();
    },
  });

  const handleCreateGoal = async () => {
    if (!title.trim()) return;
    await createGoalMutation.mutateAsync({
      title,
      description: description || undefined,
    });
  };

  if (!isAuthenticated) {
    return (
      <main className="container py-20 text-center space-y-6">
        <h1 className="text-3xl font-bold">Sign in to view your goals</h1>
        <p className="text-muted-foreground">
          Create and track your goals with AI-powered analysis and planning.
        </p>
      </main>
    );
  }

  return (
    <main className="container py-12 space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-bold">My Goals</h1>
          <p className="text-muted-foreground mt-2">
            Track your progress and achieve your dreams
          </p>
        </div>
        <Button
          onClick={() => setShowDialog(true)}
          className="bg-accent text-accent-foreground hover:opacity-90 gap-2"
        >
          <Plus size={20} />
          New Goal
        </Button>
      </div>

      {/* Goals Grid */}
      {isLoading ? (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="card-apple h-48 skeleton" />
          ))}
        </div>
      ) : goals.length === 0 ? (
        <div className="card-apple text-center py-16 space-y-4">
          <Target size={48} className="mx-auto text-muted-foreground" />
          <h3 className="text-xl font-semibold">No goals yet</h3>
          <p className="text-muted-foreground">
            Create your first goal to get started with AI-powered analysis
          </p>
          <Button
            onClick={() => setShowDialog(true)}
            className="bg-accent text-accent-foreground hover:opacity-90 mx-auto"
          >
            Create Goal
          </Button>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {goals.map((goal) => (
            <div
              key={goal.id}
              onClick={() => navigate(`/goals/${goal.id}`)}
              className="card-apple cursor-pointer space-y-4 hover:shadow-lg transition-all duration-300 group"
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <h3 className="font-semibold text-lg group-hover:text-accent transition-colors">
                    {goal.title}
                  </h3>
                  {goal.description && (
                    <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
                      {goal.description}
                    </p>
                  )}
                </div>
                <span
                  className={`px-3 py-1 rounded-full text-xs font-medium ${
                    goal.status === "active"
                      ? "bg-accent/10 text-accent"
                      : "bg-muted text-muted-foreground"
                  }`}
                >
                  {goal.status}
                </span>
              </div>

              <div className="flex items-center gap-4 text-sm text-muted-foreground">
                <div className="flex items-center gap-1">
                  <Calendar size={16} />
                  <span>
                    {goal.targetDate
                      ? new Date(goal.targetDate).toLocaleDateString()
                      : "No date"}
                  </span>
                </div>
                {(goal.aiAnalysis as any) && (
                  <div className="flex items-center gap-1">
                    <TrendingUp size={16} />
                    <span>Analyzed</span>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create Goal Dialog */}
      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create New Goal</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-2">Goal Title</label>
            <Input
              placeholder="e.g., Learn React in 3 months"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-4 py-3 rounded-lg bg-input border border-border text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-accent transition-colors duration-200"
            />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Description (optional)</label>
            <Textarea
              placeholder="Describe your goal in detail..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-4 py-3 rounded-lg bg-input border border-border text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-accent transition-colors duration-200"
              rows={4}
            />
            </div>
            <div className="flex gap-3 justify-end pt-4">
              <Button
                variant="outline"
                onClick={() => setShowDialog(false)}
              >
                Cancel
              </Button>
              <Button
                onClick={handleCreateGoal}
                disabled={!title.trim() || createGoalMutation.isPending}
                className="bg-accent text-accent-foreground hover:opacity-90"
              >
                {createGoalMutation.isPending ? "Creating..." : "Create Goal"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </main>
  );
}
