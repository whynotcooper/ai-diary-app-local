import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router, protectedProcedure } from "./_core/trpc";
import { z } from "zod";
import {
  createGoal,
  getGoalsByUserId,
  getGoalById,
  updateGoal,
  createCheckIn,
  getCheckInsByGoalId,
  getCheckInById,
  addCheckInImage,
  getCheckInImages,
  createCommunityPost,
  getCommunityPosts,
  getPostsByUserId,
  getCommunityPostById,
  addPostImage,
  getPostImages,
  createComment,
  getCommentsByPostId,
  toggleLike,
  getLikeCount,
  isLikedByUser,
  createAIReflection,
  getAIReflectionByCheckInId,
  createGoalPlan,
  getGoalPlanByGoalId,
  getUserById,
} from "./db";
import { invokeLLM } from "./_core/llm";
import type { Goal, CheckIn, CommunityPost, Comment } from "../drizzle/schema";
import { storagePut } from "./storage";

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query((opts) => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  // Goals management
  goals: router({
    create: protectedProcedure
      .input(
        z.object({
          title: z.string().min(1),
          description: z.string().optional(),
        })
      )
      .mutation(async ({ input, ctx }) => {
        await createGoal(ctx.user.id, input.title, input.description);
        // Fetch the created goal
        const goals = await getGoalsByUserId(ctx.user.id);
        const newGoal = goals[goals.length - 1];
        return newGoal;
      }),

    list: protectedProcedure.query(async ({ ctx }) => {
      return await getGoalsByUserId(ctx.user.id);
    }),

    get: protectedProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input }) => {
        return await getGoalById(input.id);
      }),

    update: protectedProcedure
      .input(
        z.object({
          id: z.number(),
          title: z.string().optional(),
          description: z.string().optional(),
          status: z.enum(["draft", "active", "completed", "abandoned"]).optional(),
          targetDate: z.date().optional(),
        })
      )
      .mutation(async ({ input }) => {
        const { id, ...updates } = input;
        await updateGoal(id, updates);
        return await getGoalById(id);
      }),

    // AI Goal Analysis
    analyzeGoal: protectedProcedure
      .input(z.object({ goalId: z.number() }))
      .mutation(async ({ input }) => {
        const goal = await getGoalById(input.goalId) as Goal | null;
        if (!goal) throw new Error("Goal not found");

        const response = await invokeLLM({
          messages: [
            {
              role: "system",
              content:
                "You are an expert goal-setting coach. Analyze the user's goal and provide detailed insights on feasibility, difficulty level, key elements, potential risks, and opportunities.",
            },
            {
              role: "user",
              content: `Please analyze this goal: "${goal.title}". ${goal.description ? `Description: ${goal.description}` : ""}` as any,
            },
          ],
          response_format: {
            type: "json_schema",
            json_schema: {
              name: "goal_analysis",
              strict: true,
              schema: {
                type: "object",
                properties: {
                  feasibility: {
                    type: "string",
                    enum: ["high", "medium", "low"],
                    description: "Goal feasibility level",
                  },
                  difficulty: {
                    type: "string",
                    enum: ["easy", "moderate", "challenging", "very_challenging"],
                    description: "Goal difficulty level",
                  },
                  keyElements: {
                    type: "array",
                    items: { type: "string" },
                    description: "Key elements needed to achieve this goal",
                  },
                  risks: {
                    type: "array",
                    items: { type: "string" },
                    description: "Potential risks and challenges",
                  },
                  opportunities: {
                    type: "array",
                    items: { type: "string" },
                    description: "Opportunities to leverage",
                  },
                  timelineEstimate: {
                    type: "string",
                    description: "Estimated timeline to achieve the goal",
                  },
                },
                required: ["feasibility", "difficulty", "keyElements", "risks", "opportunities", "timelineEstimate"],
                additionalProperties: false,
              },
            },
          },
        });

        const content = response.choices[0].message.content;
        const analysis = typeof content === 'string' ? JSON.parse(content) : content;
        await updateGoal(input.goalId, { aiAnalysis: analysis });

        return await getGoalById(input.goalId);
      }),

    // AI Goal Breakdown & Planning
    generatePlan: protectedProcedure
      .input(z.object({ goalId: z.number() }))
      .mutation(async ({ input }) => {
        const goal = await getGoalById(input.goalId);
        if (!goal) throw new Error("Goal not found");

        const response = await invokeLLM({
          messages: [
            {
              role: "system",
              content:
                "You are an expert project manager and goal-setting coach. Create a detailed, actionable plan to achieve the user's goal with specific milestones, steps, and timeline.",
            },
            {
              role: "user",
              content: `Create a detailed plan for this goal: "${goal.title}". ${goal.description ? `Description: ${goal.description}` : ""} ${goal.aiAnalysis ? `Previous analysis: ${JSON.stringify(goal.aiAnalysis)}` : ""}` as any,
            },
          ],
          response_format: {
            type: "json_schema",
            json_schema: {
              name: "goal_plan",
              strict: true,
              schema: {
                type: "object",
                properties: {
                  milestones: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        name: { type: "string" },
                        description: { type: "string" },
                        dueWeek: { type: "number" },
                      },
                      required: ["name", "description", "dueWeek"],
                      additionalProperties: false,
                    },
                    description: "Major milestones",
                  },
                  steps: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        week: { type: "number" },
                        task: { type: "string" },
                        description: { type: "string" },
                        priority: { type: "string", enum: ["high", "medium", "low"] },
                      },
                      required: ["week", "task", "description", "priority"],
                      additionalProperties: false,
                    },
                    description: "Weekly action steps",
                  },
                  resources: {
                    type: "array",
                    items: { type: "string" },
                    description: "Resources and tools needed",
                  },
                  checkpoints: {
                    type: "array",
                    items: { type: "string" },
                    description: "Key checkpoints to track progress",
                  },
                },
                required: ["milestones", "steps", "resources", "checkpoints"],
                additionalProperties: false,
              },
            },
          },
        });

        const content = response.choices[0].message.content;
        const plan = typeof content === 'string' ? JSON.parse(content) : content;
        await createGoalPlan(input.goalId, plan);

        return await getGoalById(input.goalId);
      }),
  }),

  // Check-ins management
  checkIns: router({
    create: protectedProcedure
      .input(
        z.object({
          goalId: z.number(),
          reflection: z.string().optional(),
          mood: z.enum(["excellent", "good", "neutral", "bad", "terrible"]).optional(),
          progress: z.string().optional(),
        })
      )
      .mutation(async ({ input, ctx }) => {
        await createCheckIn(
          ctx.user.id,
          input.goalId,
          input.reflection,
          input.mood,
          input.progress
        );
        // Fetch the created check-in
        const checkIns = await getCheckInsByGoalId(input.goalId);
        const newCheckIn = checkIns[checkIns.length - 1];
        return newCheckIn;
      }),

    listByGoal: protectedProcedure
      .input(z.object({ goalId: z.number() }))
      .query(async ({ input }) => {
        return await getCheckInsByGoalId(input.goalId);
      }),

    get: protectedProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input }) => {
        const checkIn = await getCheckInById(input.id);
        if (!checkIn) return null;

        const images = await getCheckInImages(input.id);
        return { ...checkIn, images };
      }),

    uploadImage: protectedProcedure
      .input(
        z.object({
          checkInId: z.number(),
          imageData: z.string(), // base64 or file data
          fileName: z.string(),
        })
      )
      .mutation(async ({ input }) => {
        const buffer = Buffer.from(input.imageData, "base64");
        const fileKey = `checkins/${input.checkInId}/${Date.now()}-${input.fileName}`;

        const { url } = await storagePut(fileKey, buffer, "image/jpeg");
        await addCheckInImage(input.checkInId, url, fileKey);

        return { success: true, url };
      }),

    // AI Interactive Reflection
    getAIReflection: protectedProcedure
      .input(z.object({ checkInId: z.number() }))
      .query(async ({ input }) => {
        return await getAIReflectionByCheckInId(input.checkInId);
      }),

    generateAIReflection: protectedProcedure
      .input(z.object({ checkInId: z.number() }))
      .mutation(async ({ input }) => {
        const checkIn = await getCheckInById(input.checkInId);
        if (!checkIn) throw new Error("Check-in not found");

        const images = await getCheckInImages(input.checkInId);
        const goal = await getGoalById(checkIn.goalId);

        const response = await invokeLLM({
          messages: [
            {
              role: "system",
              content:
                "You are a compassionate and insightful life coach. Analyze the user's daily check-in and provide deep, meaningful feedback and suggestions for improvement.",
            },
            {
              role: "user",
              content: `Goal: "${goal?.title}"\nToday's reflection: "${checkIn.reflection}"\nMood: ${checkIn.mood}\nProgress: ${checkIn.progress}` as any,
            },
          ],
          response_format: {
            type: "json_schema",
            json_schema: {
              name: "ai_reflection",
              strict: true,
              schema: {
                type: "object",
                properties: {
                  analysis: {
                    type: "string",
                    description: "Deep analysis of the check-in",
                  },
                  suggestions: {
                    type: "array",
                    items: { type: "string" },
                    description: "Actionable suggestions",
                  },
                  insights: {
                    type: "array",
                    items: { type: "string" },
                    description: "Key insights and observations",
                  },
                  encouragement: {
                    type: "string",
                    description: "Encouraging message",
                  },
                },
                required: ["analysis", "suggestions", "insights", "encouragement"],
                additionalProperties: false,
              },
            },
          },
        });

        const content = response.choices[0].message.content;
        const reflection = typeof content === 'string' ? JSON.parse(content) : content;
        await createAIReflection(
          input.checkInId,
          reflection.analysis,
          reflection.suggestions,
          reflection.insights
        );

        return reflection;
      }),
  }),

  // Community posts
  community: router({
    createPost: protectedProcedure
      .input(
        z.object({
          title: z.string().min(1),
          content: z.string().min(1),
          category: z.enum(["learning", "work", "fitness", "personal", "other"]).optional(),
          tags: z.array(z.string()).optional(),
        })
      )
      .mutation(async ({ input, ctx }) => {
        await createCommunityPost(
          ctx.user.id,
          input.title,
          input.content,
          input.category,
          input.tags
        );
        // Fetch the created post
        const posts = await getPostsByUserId(ctx.user.id);
        const newPost = posts[posts.length - 1];
        return newPost;
      }),

    uploadPostImage: protectedProcedure
      .input(
        z.object({
          postId: z.number(),
          imageData: z.string(),
          fileName: z.string(),
          order: z.number().optional(),
        })
      )
      .mutation(async ({ input }) => {
        const buffer = Buffer.from(input.imageData, "base64");
        const fileKey = `posts/${input.postId}/${Date.now()}-${input.fileName}`;

        const { url } = await storagePut(fileKey, buffer, "image/jpeg");
        await addPostImage(input.postId, url, fileKey, input.order || 0);

        return { success: true, url };
      }),

    getPosts: publicProcedure
      .input(
        z.object({
          limit: z.number().default(20),
          offset: z.number().default(0),
        })
      )
      .query(async ({ input }) => {
        const posts = await getCommunityPosts(input.limit, input.offset);
        const enriched = await Promise.all(
          posts.map(async (post) => {
            const images = await getPostImages(post.id);
            const author = await getUserById(post.userId);
            return {
              ...post,
              images,
              author: {
                id: author?.id,
                name: author?.name,
                avatar: author?.avatar,
              },
            };
          })
        );
        return enriched;
      }),

    getPost: publicProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input }) => {
        const post = await getCommunityPostById(input.id);
        if (!post) return null;

        const images = await getPostImages(input.id);
        const comments = await getCommentsByPostId(input.id);
        const author = await getUserById(post.userId);

        const enrichedComments = await Promise.all(
          comments.map(async (comment) => {
            const commenter = await getUserById(comment.userId);
            return {
              ...comment,
              author: {
                id: commenter?.id,
                name: commenter?.name,
                avatar: commenter?.avatar,
              },
            };
          })
        );

        return {
          ...post,
          images,
          comments: enrichedComments,
          author: {
            id: author?.id,
            name: author?.name,
            avatar: author?.avatar,
          },
        };
      }),

    getUserPosts: publicProcedure
      .input(z.object({ userId: z.number() }))
      .query(async ({ input }) => {
        const posts = await getPostsByUserId(input.userId);
        const enriched = await Promise.all(
          posts.map(async (post) => {
            const images = await getPostImages(post.id);
            return { ...post, images };
          })
        );
        return enriched;
      }),

    // Comments
    addComment: protectedProcedure
      .input(
        z.object({
          postId: z.number(),
          content: z.string().min(1),
        })
      )
      .mutation(async ({ input, ctx }) => {
        const result = await createComment(input.postId, ctx.user.id, input.content);
        return { success: true, id: (result as any).insertId };
      }),

    // Likes
    toggleLike: protectedProcedure
      .input(
        z.object({
          targetType: z.enum(["post", "comment"]),
          targetId: z.number(),
        })
      )
      .mutation(async ({ input, ctx }) => {
        return await toggleLike(ctx.user.id, input.targetType, input.targetId);
      }),

    getLikeCount: publicProcedure
      .input(
        z.object({
          targetType: z.enum(["post", "comment"]),
          targetId: z.number(),
        })
      )
      .query(async ({ input }) => {
        return await getLikeCount(input.targetType, input.targetId);
      }),

    isLiked: protectedProcedure
      .input(
        z.object({
          targetType: z.enum(["post", "comment"]),
          targetId: z.number(),
        })
      )
      .query(async ({ input, ctx }) => {
        return await isLikedByUser(ctx.user.id, input.targetType, input.targetId);
      }),
  }),

  // User profile
  user: router({
    getProfile: protectedProcedure.query(async ({ ctx }) => {
      return ctx.user;
    }),

    updateProfile: protectedProcedure
      .input(
        z.object({
          name: z.string().optional(),
          bio: z.string().optional(),
          avatar: z.string().optional(),
        })
      )
      .mutation(async ({ input, ctx }) => {
        // This would require adding an updateUser function to db.ts
        // For now, returning success
        return { success: true };
      }),
  }),
});

export type AppRouter = typeof appRouter;
