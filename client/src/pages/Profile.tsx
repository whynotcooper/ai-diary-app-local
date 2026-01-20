import { useAuth } from "@/_core/hooks/useAuth";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { trpc } from "@/lib/trpc";
import { User, LogOut, Target, BookOpen, Users } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default function Profile() {
  const { user, isAuthenticated, logout } = useAuth();
  const [, navigate] = useLocation();

  const { data: userGoals = [] } = trpc.goals.list.useQuery(undefined, {
    enabled: isAuthenticated,
  });

  const { data: userPosts = [] } = trpc.community.getUserPosts.useQuery(
    { userId: user?.id! },
    { enabled: !!user?.id && isAuthenticated }
  );

  if (!isAuthenticated) {
    return (
      <main className="container py-20 text-center space-y-6">
        <h1 className="text-3xl font-bold">Sign in to view your profile</h1>
        <Button onClick={() => navigate("/")} className="bg-accent text-accent-foreground hover:opacity-90">
          Go Home
        </Button>
      </main>
    );
  }

  return (
    <main className="container py-12 space-y-8">
      {/* Profile Header */}
      <div className="card-apple space-y-6">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-6">
            <div className="w-24 h-24 rounded-full bg-accent/10 flex items-center justify-center">
              {user?.avatar ? (
              <img
                src={user?.avatar || ""}
                alt={user?.name || "User"}
                className="w-24 h-24 rounded-full object-cover"
              />
              ) : (
                <User size={48} className="text-accent" />
              )}
            </div>
            <div>
              <h1 className="text-3xl font-bold">{user?.name || "User"}</h1>
              <p className="text-muted-foreground">{user?.email}</p>
              <p className="text-sm text-muted-foreground mt-2">
                Member since {new Date(user?.createdAt!).toLocaleDateString()}
              </p>
            </div>
          </div>
          <Button
            onClick={logout}
            variant="outline"
            className="gap-2"
          >
            <LogOut size={18} />
            Logout
          </Button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-4 pt-6 border-t border-border">
          <div className="text-center">
            <p className="text-2xl font-bold text-accent">{userGoals.length}</p>
            <p className="text-sm text-muted-foreground">Goals</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold text-accent">{userPosts.length}</p>
            <p className="text-sm text-muted-foreground">Posts</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold text-accent">0</p>
            <p className="text-sm text-muted-foreground">Followers</p>
          </div>
        </div>
      </div>

      {/* Content Tabs */}
      <Tabs defaultValue="goals" className="space-y-6">
        <TabsList>
          <TabsTrigger value="goals" className="gap-2">
            <Target size={18} />
            My Goals
          </TabsTrigger>
          <TabsTrigger value="posts" className="gap-2">
            <BookOpen size={18} />
            My Posts
          </TabsTrigger>
        </TabsList>

        <TabsContent value="goals" className="space-y-6">
          {userGoals.length === 0 ? (
            <div className="card-apple text-center py-12 space-y-4">
              <Target size={48} className="mx-auto text-muted-foreground" />
              <h3 className="text-xl font-semibold">No goals yet</h3>
              <p className="text-muted-foreground">
                Create your first goal to get started
              </p>
              <Button
                onClick={() => navigate("/goals")}
                className="bg-accent text-accent-foreground hover:opacity-90 mx-auto"
              >
                Create Goal
              </Button>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 gap-6">
              {userGoals.map((goal) => (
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
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="posts" className="space-y-6">
          {userPosts.length === 0 ? (
            <div className="card-apple text-center py-12 space-y-4">
              <BookOpen size={48} className="mx-auto text-muted-foreground" />
              <h3 className="text-xl font-semibold">No posts yet</h3>
              <p className="text-muted-foreground">
                Share your journey with the community
              </p>
              <Button
                onClick={() => navigate("/community")}
                className="bg-accent text-accent-foreground hover:opacity-90 mx-auto"
              >
                Create Post
              </Button>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 gap-6">
              {userPosts.map((post) => (
                <div
                  key={post.id}
                  onClick={() => navigate(`/community/${post.id}`)}
                  className="card-apple cursor-pointer space-y-4 hover:shadow-lg transition-all duration-300 group"
                >
                  <div className="space-y-3">
                    <h3 className="font-semibold text-lg group-hover:text-accent transition-colors line-clamp-2">
                      {post.title}
                    </h3>
                    <p className="text-foreground line-clamp-3">{post.content}</p>
                  </div>

                  {post.images && post.images.length > 0 && (
                    <div className="grid grid-cols-2 gap-2">
                      {post.images.slice(0, 2).map((img, i) => (
                        <img
                          key={i}
                          src={img.imageUrl}
                          alt={`Post image ${i}`}
                          className="w-full h-24 object-cover rounded-lg"
                        />
                      ))}
                    </div>
                  )}

                  <div className="flex items-center gap-4 text-sm text-muted-foreground pt-3 border-t border-border">
                    <span>{post.likeCount || 0} likes</span>
                    <span>{post.commentCount || 0} comments</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </main>
  );
}
