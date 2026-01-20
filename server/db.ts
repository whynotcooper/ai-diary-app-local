import { eq, and, desc, like, inArray } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import {
  InsertUser,
  users,
  goals,
  checkIns,
  checkInImages,
  communityPosts,
  postImages,
  comments,
  likes,
  aiReflections,
  goalPlans,
} from "../drizzle/schema";
import { ENV } from "./_core/env";

let _db: ReturnType<typeof drizzle> | null = null;

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod", "avatar", "bio"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = "admin";
      updateSet.role = "admin";
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db
    .select()
    .from(users)
    .where(eq(users.openId, openId))
    .limit(1);

  return result.length > 0 ? result[0] : undefined;
}

export async function getUserById(id: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select().from(users).where(eq(users.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

// Goals queries
export async function createGoal(userId: number, title: string, description?: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(goals).values({
    userId,
    title,
    description,
  });

  return result;
}

export async function getGoalsByUserId(userId: number) {
  const db = await getDb();
  if (!db) return [];

  return await db
    .select()
    .from(goals)
    .where(eq(goals.userId, userId))
    .orderBy(desc(goals.createdAt));
}

export async function getGoalById(id: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select().from(goals).where(eq(goals.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function updateGoal(
  id: number,
  updates: {
    title?: string;
    description?: string;
    status?: "draft" | "active" | "completed" | "abandoned";
    aiAnalysis?: any;
    aiPlan?: any;
    targetDate?: Date;
  }
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.update(goals).set(updates).where(eq(goals.id, id));
}

// Check-ins queries
export async function createCheckIn(
  userId: number,
  goalId: number,
  reflection?: string,
  mood?: string,
  progress?: string
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.insert(checkIns).values({
    userId,
    goalId,
    date: new Date(),
    reflection,
    mood: mood as any,
    progress,
  });
}

export async function getCheckInsByGoalId(goalId: number) {
  const db = await getDb();
  if (!db) return [];

  return await db
    .select()
    .from(checkIns)
    .where(eq(checkIns.goalId, goalId))
    .orderBy(desc(checkIns.date));
}

export async function getCheckInById(id: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select().from(checkIns).where(eq(checkIns.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function addCheckInImage(checkInId: number, imageUrl: string, fileKey: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.insert(checkInImages).values({
    checkInId,
    imageUrl,
    fileKey,
  });
}

export async function getCheckInImages(checkInId: number) {
  const db = await getDb();
  if (!db) return [];

  return await db
    .select()
    .from(checkInImages)
    .where(eq(checkInImages.checkInId, checkInId))
    .orderBy(checkInImages.id);
}

// Community Posts queries
export async function createCommunityPost(
  userId: number,
  title: string,
  content: string,
  category?: string,
  tags?: string[]
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.insert(communityPosts).values({
    userId,
    title,
    content,
    category: (category as any) || "other",
    tags: tags || [],
  });
}

export async function getCommunityPosts(limit = 20, offset = 0) {
  const db = await getDb();
  if (!db) return [];

  return await db
    .select()
    .from(communityPosts)
    .orderBy(desc(communityPosts.createdAt))
    .limit(limit)
    .offset(offset);
}

export async function getPostsByUserId(userId: number) {
  const db = await getDb();
  if (!db) return [];

  return await db
    .select()
    .from(communityPosts)
    .where(eq(communityPosts.userId, userId))
    .orderBy(desc(communityPosts.createdAt));
}

export async function getCommunityPostById(id: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db
    .select()
    .from(communityPosts)
    .where(eq(communityPosts.id, id))
    .limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function addPostImage(postId: number, imageUrl: string, fileKey: string, order = 0) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.insert(postImages).values({
    postId,
    imageUrl,
    fileKey,
    order,
  });
}

export async function getPostImages(postId: number) {
  const db = await getDb();
  if (!db) return [];

  return await db
    .select()
    .from(postImages)
    .where(eq(postImages.postId, postId))
    .orderBy(postImages.order);
}

// Comments queries
export async function createComment(postId: number, userId: number, content: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.insert(comments).values({
    postId,
    userId,
    content,
  });
}

export async function getCommentsByPostId(postId: number) {
  const db = await getDb();
  if (!db) return [];

  return await db
    .select()
    .from(comments)
    .where(eq(comments.postId, postId))
    .orderBy(desc(comments.createdAt));
}

// Likes queries
export async function toggleLike(userId: number, targetType: "post" | "comment", targetId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const existing = await db
    .select()
    .from(likes)
    .where(
      and(
        eq(likes.userId, userId),
        eq(likes.targetType, targetType),
        eq(likes.targetId, targetId)
      )
    )
    .limit(1);

  if (existing.length > 0) {
    // Unlike
    await db
      .delete(likes)
      .where(
        and(
          eq(likes.userId, userId),
          eq(likes.targetType, targetType),
          eq(likes.targetId, targetId)
        )
      );
    return { liked: false };
  } else {
    // Like
    await db.insert(likes).values({
      userId,
      targetType,
      targetId,
    });
    return { liked: true };
  }
}

export async function getLikeCount(targetType: "post" | "comment", targetId: number) {
  const db = await getDb();
  if (!db) return 0;

  const result = await db
    .select()
    .from(likes)
    .where(and(eq(likes.targetType, targetType), eq(likes.targetId, targetId)));

  return result.length;
}

export async function isLikedByUser(userId: number, targetType: "post" | "comment", targetId: number) {
  const db = await getDb();
  if (!db) return false;

  const result = await db
    .select()
    .from(likes)
    .where(
      and(
        eq(likes.userId, userId),
        eq(likes.targetType, targetType),
        eq(likes.targetId, targetId)
      )
    )
    .limit(1);

  return result.length > 0;
}

// AI Reflections queries
export async function createAIReflection(
  checkInId: number,
  analysis: string,
  suggestions?: any,
  insights?: any
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.insert(aiReflections).values({
    checkInId,
    analysis,
    suggestions,
    insights,
  });
}

export async function getAIReflectionByCheckInId(checkInId: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db
    .select()
    .from(aiReflections)
    .where(eq(aiReflections.checkInId, checkInId))
    .limit(1);

  return result.length > 0 ? result[0] : undefined;
}

// Goal Plans queries
export async function createGoalPlan(goalId: number, content: any) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.insert(goalPlans).values({
    goalId,
    content,
  });
}

export async function getGoalPlanByGoalId(goalId: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db
    .select()
    .from(goalPlans)
    .where(eq(goalPlans.goalId, goalId))
    .limit(1);

  return result.length > 0 ? result[0] : undefined;
}
