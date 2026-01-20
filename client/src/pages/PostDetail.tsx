import { useAuth } from "@/_core/hooks/useAuth";
import { useLocation, useRoute } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { trpc } from "@/lib/trpc";
import { ArrowLeft, Heart, MessageCircle, Send } from "lucide-react";
import { useState } from "react";

export default function PostDetail() {
  const { isAuthenticated } = useAuth();
  const [, navigate] = useLocation();
  const [, params] = useRoute("/community/:id");
  const postId = params?.id ? parseInt(params.id) : null;

  const [commentText, setCommentText] = useState("");
  const [liked, setLiked] = useState(false);

  const { data: post, isLoading } = trpc.community.getPost.useQuery(
    { id: postId! },
    { enabled: !!postId }
  );

  const { data: isLiked = false } = trpc.community.isLiked.useQuery(
    { targetType: "post", targetId: postId! },
    { enabled: !!postId && isAuthenticated }
  );

  const toggleLikeMutation = trpc.community.toggleLike.useMutation({
    onSuccess: (result) => {
      setLiked(result.liked);
    },
  });

  const addCommentMutation = trpc.community.addComment.useMutation({
    onSuccess: () => {
      setCommentText("");
      trpc.useUtils().community.getPost.invalidate({ id: postId! });
    },
  });

  const handleToggleLike = () => {
    if (!isAuthenticated) {
      alert("Please sign in to like posts");
      return;
    }
    toggleLikeMutation.mutate({
      targetType: "post",
      targetId: postId!,
    });
  };

  const handleAddComment = async () => {
    if (!commentText.trim()) return;
    if (!isAuthenticated) {
      alert("Please sign in to comment");
      return;
    }

    await addCommentMutation.mutateAsync({
      postId: postId!,
      content: commentText,
    });
  };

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

  if (!post) {
    return (
      <main className="container py-20 text-center space-y-6">
        <h1 className="text-3xl font-bold">Post not found</h1>
        <Button onClick={() => navigate("/community")}>Back to Community</Button>
      </main>
    );
  }

  return (
    <main className="container py-12 space-y-8 max-w-2xl">
      {/* Header */}
      <button
        onClick={() => navigate("/community")}
        className="flex items-center gap-2 text-accent hover:opacity-80 transition-opacity"
      >
        <ArrowLeft size={20} />
        Back to Community
      </button>

      {/* Post Content */}
      <div className="card-apple space-y-6">
        {/* Author Info */}
        <div className="flex items-center gap-4">
          {post.author?.avatar && (
            <img
              src={post.author.avatar || ""}
              alt={post.author?.name || "User"}
              className="w-12 h-12 rounded-full object-cover"
            />
          )}
          <div className="flex-1">
            <p className="font-semibold">{post.author?.name || "Anonymous"}</p>
            <p className="text-sm text-muted-foreground">
              {new Date(post.createdAt).toLocaleDateString()}
            </p>
          </div>
          <span className="px-3 py-1 rounded-full text-sm font-medium bg-accent/10 text-accent capitalize">
            {post.category}
          </span>
        </div>

        {/* Title and Content */}
        <div className="space-y-4">
          <h1 className="text-3xl font-bold">{post.title}</h1>
          <p className="text-lg text-foreground leading-relaxed">{post.content}</p>
        </div>

        {/* Images */}
        {(post.images as any[]) && (post.images as any[]).length > 0 && (
          <div className="grid gap-4">
            {(post.images as any[]).map((img, i) => (
              <img
                key={i}
                src={img.imageUrl}
                alt={`Post image ${i}`}
                className="w-full rounded-lg max-h-96 object-cover"
              />
            ))}
          </div>
        )}

        {/* Tags */}
        {(post.tags as any[]) && (post.tags as any[]).length > 0 && (
          <div className="flex flex-wrap gap-2">
            {(post.tags as any[]).map((tag: any, i: number) => (
              <span key={i} className="px-3 py-1 rounded-full text-sm bg-muted text-muted-foreground">
                #{tag}
              </span>
            ))}
          </div>
        )}

        {/* Engagement Stats */}
          <div className="flex items-center gap-6 pt-4 border-t border-border">
            <button
              onClick={handleToggleLike}
              className={`flex items-center gap-2 transition-colors ${
                isLiked ? "text-accent" : "text-muted-foreground hover:text-accent"
              }`}
            >
              <Heart size={20} fill={isLiked ? "currentColor" : "none"} />
              <span>{(post as any).likeCount || 0}</span>
            </button>
            <div className="flex items-center gap-2 text-muted-foreground">
              <MessageCircle size={20} />
              <span>{(post.comments as any[])?.length || 0}</span>
            </div>
          </div>
      </div>

      {/* Comments Section */}
      <div className="space-y-6">
        <h2 className="text-2xl font-bold">Comments ({post.comments?.length || 0})</h2>

        {/* Add Comment */}
        {isAuthenticated && (
          <div className="card-apple space-y-3">
            <div className="flex gap-3">
            <Input
              placeholder="Share your thoughts..."
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              className="w-full px-4 py-3 rounded-lg bg-input border border-border text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-accent transition-colors duration-200"
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  handleAddComment();
                }
              }}
            />
              <Button
                onClick={handleAddComment}
                disabled={!commentText.trim() || addCommentMutation.isPending}
                size="sm"
                className="bg-accent text-accent-foreground hover:opacity-90"
              >
                <Send size={18} />
              </Button>
            </div>
          </div>
        )}

        {/* Comments List */}
        {(post.comments as any[]) && (post.comments as any[]).length > 0 ? (
          <div className="space-y-4">
            {(post.comments as any[]).map((comment) => (
              <div key={comment.id} className="card-apple space-y-3">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="font-semibold">{comment.author?.name || "Anonymous"}</p>
                    <p className="text-xs text-muted-foreground">
                      {new Date(comment.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>
                <p className="text-foreground">{comment.content}</p>
                <div className="flex items-center gap-2 text-sm text-muted-foreground pt-2">
                  <button className="flex items-center gap-1 hover:text-accent transition-colors">
                    <Heart size={16} />
                    <span>{(comment as any).likeCount || 0}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="card-apple text-center py-8">
            <p className="text-muted-foreground">No comments yet. Be the first to comment!</p>
          </div>
        )}
      </div>
    </main>
  );
}
