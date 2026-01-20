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

describe("checkIns router", () => {
  describe("checkIns.create", () => {
    it("should create a new check-in", async () => {
      const userId = Math.floor(Math.random() * 100000);
      const ctx = createAuthContext(userId);
      const caller = appRouter.createCaller(ctx);

      const goal = await caller.goals.create({
        title: "Test Goal",
        description: "For testing check-ins",
      });

      const result = await caller.checkIns.create({
        goalId: goal.id,
        reflection: "Had a great day working on this goal",
        mood: "good",
        progress: "Completed 2 tasks",
      });

      expect(result).toBeDefined();
      expect(result.id).toBeDefined();
      expect(result.goalId).toBe(goal.id);
      expect(result.reflection).toBe("Had a great day working on this goal");
      expect(result.mood).toBe("good");
      expect(result.progress).toBe("Completed 2 tasks");
      expect(result.userId).toBe(ctx.user.id);
    });

    it("should create a check-in with only reflection", async () => {
      const userId = Math.floor(Math.random() * 100000);
      const ctx = createAuthContext(userId);
      const caller = appRouter.createCaller(ctx);

      const goal = await caller.goals.create({
        title: "Test Goal",
      });

      const result = await caller.checkIns.create({
        goalId: goal.id,
        reflection: "Just my thoughts",
      });

      expect(result).toBeDefined();
      expect(result.reflection).toBe("Just my thoughts");
      expect(result.mood).toBeNull();
      expect(result.progress).toBeNull();
    });
  });

  describe("checkIns.listByGoal", () => {
    it("should return check-ins for a goal", async () => {
      const userId = Math.floor(Math.random() * 100000);
      const ctx = createAuthContext(userId);
      const caller = appRouter.createCaller(ctx);

      const goal = await caller.goals.create({
        title: "Test Goal",
      });

      await caller.checkIns.create({
        goalId: goal.id,
        reflection: "First check-in",
      });

      await caller.checkIns.create({
        goalId: goal.id,
        reflection: "Second check-in",
      });

      const result = await caller.checkIns.listByGoal({
        goalId: goal.id,
      });

      expect(Array.isArray(result)).toBe(true);
      expect(result.length).toBeGreaterThanOrEqual(2);
      expect(result[0].goalId).toBe(goal.id);
    });

    it("should return empty array for goal with no check-ins", async () => {
      const userId = Math.floor(Math.random() * 100000);
      const ctx = createAuthContext(userId);
      const caller = appRouter.createCaller(ctx);

      const goal = await caller.goals.create({
        title: "Empty Goal",
      });

      const result = await caller.checkIns.listByGoal({
        goalId: goal.id,
      });

      expect(Array.isArray(result)).toBe(true);
      expect(result.length).toBe(0);
    });
  });

  describe("checkIns.generateAIReflection", () => {
    it("should generate AI reflection for a check-in", async () => {
      const userId = Math.floor(Math.random() * 100000);
      const ctx = createAuthContext(userId);
      const caller = appRouter.createCaller(ctx);

      const goal = await caller.goals.create({
        title: "Learning Goal",
        description: "Learn new skills",
      });

      const checkIn = await caller.checkIns.create({
        goalId: goal.id,
        reflection: "Spent 2 hours learning React today. Found hooks confusing at first but it clicked after practice.",
      });

      const result = await caller.checkIns.generateAIReflection({
        checkInId: checkIn.id,
      });

      expect(result).toBeDefined();
      expect(result.id).toBe(checkIn.id);
      expect(result.aiReflection).toBeDefined();
      expect(typeof result.aiReflection).toBe("string");
      expect(result.aiReflection.length).toBeGreaterThan(0);
    }, 15000);
  });
});
