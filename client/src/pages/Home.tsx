import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { useLocation } from "wouter";
import { Target, BookOpen, Users, Sparkles } from "lucide-react";
import { getLoginUrl } from "@/const";

export default function Home() {
  const { isAuthenticated } = useAuth();
  const [, navigate] = useLocation();

  const features = [
    {
      icon: Target,
      title: "AI Goal Analysis",
      description: "Get AI-powered insights on your goals' feasibility and difficulty",
    },
    {
      icon: BookOpen,
      title: "Daily Check-ins",
      description: "Track your progress with reflections, images, and mood tracking",
    },
    {
      icon: Sparkles,
      title: "AI Reflection",
      description: "Receive personalized feedback and suggestions from AI coach",
    },
    {
      icon: Users,
      title: "Community",
      description: "Share your journey and inspire others in the community",
    },
  ];

  return (
    <main className="min-h-screen bg-gradient-to-b from-background to-muted/20">
      {/* Hero Section */}
      <section className="container py-20 md:py-32 space-y-8">
        <div className="space-y-6 text-center">
          <h1 className="text-5xl md:text-6xl font-bold tracking-tight">
            Your AI-Powered
            <br />
            <span className="text-accent">Goal Companion</span>
          </h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            Transform your goals into reality with AI-powered analysis, personalized planning,
            and daily progress tracking. Connect with a supportive community on your journey.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center pt-4">
            {isAuthenticated ? (
              <>
                <Button
                  onClick={() => navigate("/goals")}
                  className="bg-accent text-accent-foreground hover:opacity-90 px-8 py-6 text-lg"
                >
                  View My Goals
                </Button>
                <Button
                  onClick={() => navigate("/community")}
                  variant="outline"
                  className="px-8 py-6 text-lg"
                >
                  Explore Community
                </Button>
              </>
            ) : (
              <>
                <Button
                  onClick={() => (window.location.href = getLoginUrl())}
                  className="bg-accent text-accent-foreground hover:opacity-90 px-8 py-6 text-lg"
                >
                  Get Started
                </Button>
                <Button
                  onClick={() => navigate("/community")}
                  variant="outline"
                  className="px-8 py-6 text-lg"
                >
                  Explore Community
                </Button>
              </>
            )}
          </div>
        </div>

        {/* Feature Preview */}
        <div className="mt-20 grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
          {features.map(({ icon: Icon, title, description }) => (
            <div
              key={title}
              className="card-apple space-y-4 hover:shadow-lg transition-all duration-300"
            >
              <div className="w-12 h-12 rounded-xl bg-accent/10 flex items-center justify-center">
                <Icon className="w-6 h-6 text-accent" />
              </div>
              <div>
                <h3 className="font-semibold text-lg">{title}</h3>
                <p className="text-muted-foreground">{description}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* CTA Section */}
      {!isAuthenticated && (
        <section className="container py-20 text-center space-y-6">
          <h2 className="text-3xl md:text-4xl font-bold">Ready to achieve your goals?</h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Join thousands of users who are transforming their lives with AI-powered goal tracking.
          </p>
          <Button
            onClick={() => (window.location.href = getLoginUrl())}
            className="bg-accent text-accent-foreground hover:opacity-90 px-8 py-6 text-lg"
          >
            Start Your Journey
          </Button>
        </section>
      )}
    </main>
  );
}
