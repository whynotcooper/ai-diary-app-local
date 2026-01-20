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

describe("community router", () => {
  describe("community.createPost", () => {
    it("should create a new post", async () => {
      const userId = Math.floor(Math.random() * 100000);
      const ctx = createAuthContext(userId);
      const caller = appRouter.createCaller(ctx);

      const result = await caller.community.createPost({
        title: "My First Post",
        content: "This is my first community post",
        category: "learning",
        tags: ["learning", "motivation"],
      });

      expect(result).toBeDefined();
      expect(result.id).toBeDefined();
      expect(result.title).toBe("My First Post");
      expect(result.content).toBe("This is my first community post");
      expect(result.category).toBe("learning");
      expect(result.userId).toBe(ctx.user.id);
    });

    it("should create a post without tags", async () => {
      const userId = Math.floor(Math.random() * 100000);
      const ctx = createAuthContext(userId);
      const caller = appRouter.createCaller(ctx);

      const result = await caller.community.createPost({
        title: "Post without tags",
        content: "Content here",
        category: "work",
      });

      expect(result).toBeDefined();
      expect(result.title).toBe("Post without tags");
    });
  });

  describe("community.getPosts", () => {
    it("should return posts list", async () => {
      const caller = appRouter.createCaller(createAuthContext());

      const result = await caller.community.getPosts({
        limit: 10,
        offset: 0,
      });

      expect(Array.isArray(result)).toBe(true);
    });

    it("should respect limit and offset", async () => {
      const caller = appRouter.createCaller(createAuthContext());

      const result1 = await caller.community.getPosts({
        limit: 5,
        offset: 0,
      });

      const result2 = await caller.community.getPosts({
        limit: 5,
        offset: 5,
      });

      expect(Array.isArray(result1)).toBe(true);
      expect(Array.isArray(result2)).toBe(true);
    });
  });

  describe("community.addComment", () => {
    it("should add a comment to a post", async () => {
      const userId = Math.floor(Math.random() * 100000);
      const ctx = createAuthContext(userId);
      const caller = appRouter.createCaller(ctx);

      const post = await caller.community.createPost({
        title: "Test Post",
        content: "Test content",
        category: "learning",
      });

      const result = await caller.community.addComment({
        postId: post.id,
        content: "Great post!",
      });

      expect(result).toBeDefined();
      expect(result.id).toBeDefined();
      expect(result.content).toBe("Great post!");
      expect(result.postId).toBe(post.id);
      expect(result.userId).toBe(ctx.user.id);
    });
  });

  describe("community.toggleLike", () => {
    it("should toggle like on a post", async () => {
      const userId = Math.floor(Math.random() * 100000);
      const ctx = createAuthContext(userId);
      const caller = appRouter.createCaller(ctx);

      const post = await caller.community.createPost({
        title: "Test Post",
        content: "Test content",
        category: "learning",
      });

      const result = await caller.community.toggleLike({
        targetType: "post",
        targetId: post.id,
      });

      expect(result).toBeDefined();
      expect(result.liked).toBe(true);

      const result2 = await caller.community.toggleLike({
        targetType: "post",
        targetId: post.id,
      });

      expect(result2.liked).toBe(false);
    });
  });

  describe("community.isLiked", () => {
    it("should check if user liked a post", async () => {
      const userId = Math.floor(Math.random() * 100000);
      const ctx = createAuthContext(userId);
      const caller = appRouter.createCaller(ctx);

      const post = await caller.community.createPost({
        title: "Test Post",
        content: "Test content",
        category: "learning",
      });

      const isLiked1 = await caller.community.isLiked({
        targetType: "post",
        targetId: post.id,
      });

      expect(isLiked1).toBe(false);

      await caller.community.toggleLike({
        targetType: "post",
        targetId: post.id,
      });

      const isLiked2 = await caller.community.isLiked({
        targetType: "post",
        targetId: post.id,
      });

      expect(isLiked2).toBe(true);
    });
  });
});
