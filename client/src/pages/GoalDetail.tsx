import { useAuth } from "@/_core/hooks/useAuth";
import { useLocation, useRoute } from "wouter";
import { Button } from "@/components/ui/button";
import { trpc } from "@/lib/trpc";
import { ArrowLeft, Plus, Zap, BookOpen } from "lucide-react";
import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default function GoalDetail() {
  const { isAuthenticated } = useAuth();
  const [, navigate] = useLocation();
  const [, params] = useRoute("/goals/:id");
  const goalId = params?.id ? parseInt(params.id) : null;

  const [activeTab, setActiveTab] = useState("overview");

  const { data: goal, isLoading } = trpc.goals.get.useQuery(
    { id: goalId! },
    { enabled: !!goalId && isAuthenticated }
  );

  const { data: checkIns = [] } = trpc.checkIns.listByGoal.useQuery(
    { goalId: goalId! },
    { enabled: !!goalId && isAuthenticated }
  );

  const analyzeGoalMutation = trpc.goals.analyzeGoal.useMutation();
  const generatePlanMutation = trpc.goals.generatePlan.useMutation();

  if (!isAuthenticated) {
    return (
      <main className="container py-20 text-center space-y-6">
        <h1 className="text-3xl font-bold">Sign in to view goal details</h1>
      </main>
    );
  }

  if (isLoading) {
    return (
      <main className="container py-12">
        <div className="space-y-6">
          <div className="h-12 bg-muted rounded-lg skeleton" />
          <div className="h-64 bg-muted rounded-lg skeleton" />
        </div>
      </main>
    );
  }

  if (!goal) {
    return (
      <main className="container py-20 text-center space-y-6">
        <h1 className="text-3xl font-bold">Goal not found</h1>
        <Button onClick={() => navigate("/goals")}>Back to Goals</Button>
      </main>
    );
  }

  return (
    <main className="container py-12 space-y-8">
      {/* Header */}
      <div className="space-y-4">
        <button
          onClick={() => navigate("/goals")}
          className="flex items-center gap-2 text-accent hover:opacity-80 transition-opacity"
        >
          <ArrowLeft size={20} />
          Back to Goals
        </button>
        <div className="space-y-2">
          <h1 className="text-4xl font-bold">{goal.title}</h1>
          {goal.description && (
            <p className="text-lg text-muted-foreground">{goal.description}</p>
          )}
        </div>
      </div>

      {/* Quick Actions */}
      <div className="flex flex-wrap gap-3">
        <Button
          onClick={() => analyzeGoalMutation.mutateAsync({ goalId: goal.id })}
          disabled={analyzeGoalMutation.isPending}
          className="gap-2"
        >
          <Zap size={18} />
          {analyzeGoalMutation.isPending ? "Analyzing..." : "Analyze Goal"}
        </Button>
        <Button
          onClick={() => generatePlanMutation.mutateAsync({ goalId: goal.id })}
          disabled={generatePlanMutation.isPending}
          variant="outline"
          className="gap-2"
        >
          <BookOpen size={18} />
          {generatePlanMutation.isPending ? "Generating..." : "Generate Plan"}
        </Button>
        <Button
          onClick={() => navigate(`/checkin/${goal.id}`)}
          className="bg-accent text-accent-foreground hover:opacity-90 gap-2"
        >
          <Plus size={18} />
          Daily Check-in
        </Button>
      </div>

      {/* Content Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="analysis">AI Analysis</TabsTrigger>
          <TabsTrigger value="plan">Plan</TabsTrigger>
          <TabsTrigger value="checkins">Check-ins ({checkIns.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          <div className="card-apple space-y-4">
            <h3 className="font-semibold text-lg">Goal Status</h3>
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-muted-foreground mb-1">Status</p>
                <p className="font-semibold capitalize">{goal.status}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground mb-1">Target Date</p>
                <p className="font-semibold">
                  {goal.targetDate
                    ? new Date(goal.targetDate).toLocaleDateString()
                    : "Not set"}
                </p>
              </div>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="analysis" className="space-y-6">
          {goal.aiAnalysis ? (
            <div className="card-apple space-y-4">
              <h3 className="font-semibold text-lg">AI Analysis Results</h3>
              <div className="grid md:grid-cols-2 gap-6">
                <div>
                  <p className="text-sm text-muted-foreground mb-2">Feasibility</p>
                  <p className="font-semibold capitalize text-lg">
                    {(goal.aiAnalysis as any).feasibility}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground mb-2">Difficulty</p>
                  <p className="font-semibold capitalize text-lg">
                    {(goal.aiAnalysis as any).difficulty}
                  </p>
                </div>
              </div>
              <div>
                <p className="text-sm text-muted-foreground mb-2">Key Elements</p>
                <ul className="space-y-2">
                  {((goal.aiAnalysis as any).keyElements || []).map((element: string, i: number) => (
                    <li key={i} className="flex items-start gap-3">
                      <span className="text-accent mt-1">•</span>
                      <span>{element}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ) : (
            <div className="card-apple text-center py-12 space-y-4">
              <p className="text-muted-foreground">No analysis yet</p>
              <Button
                onClick={() => analyzeGoalMutation.mutateAsync({ goalId: goal.id })}
                className="bg-accent text-accent-foreground hover:opacity-90"
              >
                Generate Analysis
              </Button>
            </div>
          )}
        </TabsContent>

        <TabsContent value="plan" className="space-y-6">
          {goal.aiPlan ? (
            <div className="card-apple space-y-6">
              <h3 className="font-semibold text-lg">AI-Generated Plan</h3>
              <div>
                <h4 className="font-semibold mb-3">Milestones</h4>
                <div className="space-y-3">
                  {((goal.aiPlan as any).milestones || []).map((milestone: any, i: number) => (
                    <div key={i} className="p-4 bg-muted rounded-lg">
                      <p className="font-medium">{milestone.name}</p>
                      <p className="text-sm text-muted-foreground mt-1">
                        {milestone.description}
                      </p>
                      <p className="text-xs text-muted-foreground mt-2">
                        Week {milestone.dueWeek}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="card-apple text-center py-12 space-y-4">
              <p className="text-muted-foreground">No plan generated yet</p>
              <Button
                onClick={() => generatePlanMutation.mutateAsync({ goalId: goal.id })}
                className="bg-accent text-accent-foreground hover:opacity-90"
              >
                Generate Plan
              </Button>
            </div>
          )}
        </TabsContent>

        <TabsContent value="checkins" className="space-y-6">
          {checkIns.length === 0 ? (
            <div className="card-apple text-center py-12 space-y-4">
              <p className="text-muted-foreground">No check-ins yet</p>
              <Button
                onClick={() => navigate(`/checkin/${goal.id}`)}
                className="bg-accent text-accent-foreground hover:opacity-90"
              >
                Create First Check-in
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              {checkIns.map((checkIn) => (
                <div key={checkIn.id} className="card-apple">
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <p className="font-semibold">{new Date(checkIn.date).toLocaleDateString()}</p>
                      {checkIn.mood && (
                        <p className="text-sm text-muted-foreground capitalize">{checkIn.mood}</p>
                      )}
                    </div>
                  </div>
                  {checkIn.reflection && (
                    <p className="text-foreground line-clamp-3">{checkIn.reflection}</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </main>
  );
}
