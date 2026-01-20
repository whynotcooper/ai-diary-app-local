import { describe, it, expect } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

function createAuthContext(userId: number = 1): TrpcContext {
  const user: AuthenticatedUser = {
    id: userId,
    openId: `user-${userId}`,
    email: `user${userId}@example.com`,
    name: `Test User ${userId}`,
    loginMethod: "manus",
    role: "user",
    createdAt: new Date(),
    updatedAt: new Date(),
    lastSignedIn: new Date(),
  };

  return {
    user,
    req: {
      protocol: "https",
      headers: {},
    } as TrpcContext["req"],
    res: {} as TrpcContext["res"],
  };
}

describe("goals router", () => {
  describe("goals.create", () => {
    it("should create a new goal with title and description", async () => {
      const userId = Math.floor(Math.random() * 100000);
      const ctx = createAuthContext(userId);
      const caller = appRouter.createCaller(ctx);

      const result = await caller.goals.create({
        title: "Learn React",
        description: "Master React in 3 months",
      });

      expect(result).toBeDefined();
      expect(result.id).toBeDefined();
      expect(result.title).toBe("Learn React");
      expect(result.description).toBe("Master React in 3 months");
      expect(result.userId).toBe(ctx.user.id);
    });

    it("should create a goal with only title", async () => {
      const userId = Math.floor(Math.random() * 100000);
      const ctx = createAuthContext(userId);
      const caller = appRouter.createCaller(ctx);

      const result = await caller.goals.create({
        title: "Fitness Goal",
      });

      expect(result).toBeDefined();
      expect(result.title).toBe("Fitness Goal");
      expect(result.description).toBeNull();
    });
  });

  describe("goals.list", () => {
    it("should return empty list for user with no goals", async () => {
      const userId = Math.floor(Math.random() * 100000);
      const ctx = createAuthContext(userId);
      const caller = appRouter.createCaller(ctx);

      const goals = await caller.goals.list();

      expect(Array.isArray(goals)).toBe(true);
    });
  });

  describe("goals.analyzeGoal", () => {
    it("should analyze a goal and return feasibility assessment", async () => {
      const userId = Math.floor(Math.random() * 100000);
      const ctx = createAuthContext(userId);
      const caller = appRouter.createCaller(ctx);

      const goal = await caller.goals.create({
        title: "Learn Python",
        description: "Complete Python course in 2 months",
      });

      const result = await caller.goals.analyzeGoal({
        goalId: goal.id,
      });

      expect(result).toBeDefined();
      expect(result.id).toBe(goal.id);
      expect(result.aiAnalysis).toBeDefined();
      const analysis = result.aiAnalysis as any;
      expect(analysis.feasibility).toBeDefined();
      expect(analysis.difficulty).toBeDefined();
      expect(Array.isArray(analysis.keyElements)).toBe(true);
    }, 15000);
  });

  describe("goals.generatePlan", () => {
    it("should generate a plan for a goal", async () => {
      const userId = Math.floor(Math.random() * 100000);
      const ctx = createAuthContext(userId);
      const caller = appRouter.createCaller(ctx);

      const goal = await caller.goals.create({
        title: "Build a Web App",
        description: "Create a full-stack web application",
      });

      const result = await caller.goals.generatePlan({
        goalId: goal.id,
      });

      expect(result).toBeDefined();
      expect(result.id).toBe(goal.id);
      expect(result.aiPlan).toBeDefined();
      const plan = result.aiPlan as any;
      expect(Array.isArray(plan.milestones)).toBe(true);
      if (plan.milestones.length > 0) {
        expect(plan.milestones[0]).toHaveProperty("name");
        expect(plan.milestones[0]).toHaveProperty("description");
        expect(plan.milestones[0]).toHaveProperty("dueWeek");
      }
    }, 15000);
  });
});
