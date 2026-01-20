import { useAuth } from "@/_core/hooks/useAuth";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { trpc } from "@/lib/trpc";
import { Plus, Heart, MessageCircle, Share2 } from "lucide-react";
import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export default function Community() {
  const { isAuthenticated, user } = useAuth();
  const [, navigate] = useLocation();
  const [showDialog, setShowDialog] = useState(false);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [category, setCategory] = useState<"learning" | "work" | "fitness" | "personal" | "other">("learning");
  const [tags, setTags] = useState("");

  const { data: posts = [], isLoading } = trpc.community.getPosts.useQuery({
    limit: 20,
    offset: 0,
  });

  const createPostMutation = trpc.community.createPost.useMutation({
    onSuccess: () => {
      setTitle("");
      setContent("");
      setCategory("learning");
      setTags("");
      setShowDialog(false);
      trpc.useUtils().community.getPosts.invalidate();
    },
  });

  const handleCreatePost = async () => {
    if (!title.trim() || !content.trim()) {
      alert("Please fill in title and content");
      return;
    }

    await createPostMutation.mutateAsync({
      title,
      content,
      category,
      tags: tags.split(",").map((t) => t.trim()).filter(Boolean),
    });
  };

  return (
    <main className="container py-12 space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-bold">Community</h1>
          <p className="text-muted-foreground mt-2">
            Share your journey and inspire others
          </p>
        </div>
        {isAuthenticated && (
          <Button
            onClick={() => setShowDialog(true)}
            className="bg-accent text-accent-foreground hover:opacity-90 gap-2"
          >
            <Plus size={20} />
            Share Story
          </Button>
        )}
      </div>

      {/* Posts Grid */}
      {isLoading ? (
        <div className="grid md:grid-cols-2 gap-6">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="card-apple h-64 skeleton" />
          ))}
        </div>
      ) : posts.length === 0 ? (
        <div className="card-apple text-center py-16 space-y-4">
          <p className="text-lg text-muted-foreground">No posts yet</p>
          {isAuthenticated && (
            <Button
              onClick={() => setShowDialog(true)}
              className="bg-accent text-accent-foreground hover:opacity-90 mx-auto"
            >
              Be the first to share
            </Button>
          )}
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-6">
          {posts.map((post) => (
            <div
              key={post.id}
              onClick={() => navigate(`/community/${post.id}`)}
              className="card-apple cursor-pointer space-y-4 hover:shadow-lg transition-all duration-300 group"
            >
              {/* Author Info */}
              <div className="flex items-center gap-3">
              {post.author?.avatar && (
                <img
                  src={post.author.avatar || ""}
                  alt={post.author?.name || "User"}
                  className="w-10 h-10 rounded-full object-cover"
                />
              )}
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-sm">{post.author?.name || "Anonymous"}</p>
                  <p className="text-xs text-muted-foreground">
                    {new Date(post.createdAt).toLocaleDateString()}
                  </p>
                </div>
                <span className="px-2 py-1 rounded-full text-xs font-medium bg-accent/10 text-accent capitalize">
                  {post.category}
                </span>
              </div>

              {/* Content */}
              <div className="space-y-3">
                <h3 className="font-semibold text-lg group-hover:text-accent transition-colors line-clamp-2">
                  {post.title}
                </h3>
                <p className="text-foreground line-clamp-3">{post.content}</p>
              </div>

              {/* Images */}
              {post.images && post.images.length > 0 && (
                <div className="grid grid-cols-2 gap-2">
                  {(post.images as any[])?.slice(0, 2).map((img: any, i: number) => (
                    <img
                      key={i}
                      src={img.imageUrl}
                      alt={`Post image ${i}`}
                      className="w-full h-32 object-cover rounded-lg"
                    />
                  ))}
                  {(post.images as any[])?.length > 2 && (
                    <div className="w-full h-32 bg-muted rounded-lg flex items-center justify-center">
                      <span className="text-muted-foreground">
                        +{(post.images as any[])?.length - 2} more
                      </span>
                    </div>
                  )}
                </div>
              )}

              {/* Tags */}
              {(post.tags as any[]) && (post.tags as any[]).length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {(post.tags as any[])?.slice(0, 3).map((tag: any, i: number) => (
                    <span key={i} className="px-2 py-1 rounded-full text-xs bg-muted text-muted-foreground">
                      #{tag}
                    </span>
                  ))}
                </div>
              )}

              {/* Engagement */}
              <div className="flex items-center gap-4 text-sm text-muted-foreground pt-3 border-t border-border">
                <button className="flex items-center gap-1 hover:text-accent transition-colors">
                  <Heart size={16} />
                  <span>{post.likeCount || 0}</span>
                </button>
                <button className="flex items-center gap-1 hover:text-accent transition-colors">
                  <MessageCircle size={16} />
                  <span>{post.commentCount || 0}</span>
                </button>
                <button className="flex items-center gap-1 hover:text-accent transition-colors ml-auto">
                  <Share2 size={16} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create Post Dialog */}
      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Share Your Story</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-2">Title</label>
            <Input
              placeholder="What's your story about?"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-4 py-3 rounded-lg bg-input border border-border text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-accent transition-colors duration-200"
            />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Category</label>
              <Select value={category} onValueChange={(value) => setCategory(value as any)}>
                <SelectTrigger className="input-apple">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="learning">Learning</SelectItem>
                  <SelectItem value="work">Work</SelectItem>
                  <SelectItem value="fitness">Fitness</SelectItem>
                  <SelectItem value="personal">Personal</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Content</label>
            <Textarea
              placeholder="Share your thoughts, experiences, and insights..."
              value={content}
              onChange={(e) => setContent(e.target.value)}
              className="w-full px-4 py-3 rounded-lg bg-input border border-border text-foreground placeholder-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-accent transition-colors duration-200"
              rows={6}
            />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Tags (comma-separated)</label>
              <Input
                placeholder="e.g., productivity, learning, motivation"
                value={tags}
                onChange={(e) => setTags(e.target.value)}
                className="w-full px-4 py-3 rounded-lg bg-input border border-border text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-accent transition-colors duration-200"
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
                onClick={handleCreatePost}
                disabled={!title.trim() || !content.trim() || createPostMutation.isPending}
                className="bg-accent text-accent-foreground hover:opacity-90"
              >
                {createPostMutation.isPending ? "Publishing..." : "Publish"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </main>
  );
}
