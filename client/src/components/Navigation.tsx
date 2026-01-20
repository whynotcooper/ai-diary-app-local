import { useAuth } from "@/_core/hooks/useAuth";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Home, Target, Users, User, LogOut } from "lucide-react";
import { getLoginUrl } from "@/const";

export default function Navigation() {
  const { user, logout, isAuthenticated } = useAuth();
  const [location, navigate] = useLocation();

  const navItems = [
    { href: "/", label: "Home", icon: Home },
    { href: "/goals", label: "Goals", icon: Target },
    { href: "/community", label: "Community", icon: Users },
  ];

  const isActive = (href: string) => location === href;

  return (
    <nav className="sticky top-0 z-50 bg-card border-b border-border">
      <div className="container flex items-center justify-between h-16">
        {/* Logo */}
        <div
          className="text-xl font-bold text-accent cursor-pointer"
          onClick={() => navigate("/")}
        >
          AI Diary
        </div>

        {/* Desktop Navigation */}
        <div className="hidden md:flex items-center gap-8">
          {navItems.map(({ href, label, icon: Icon }) => (
            <button
              key={href}
              onClick={() => navigate(href)}
              className={`flex items-center gap-2 px-3 py-2 rounded-lg transition-colors ${
                isActive(href)
                  ? "text-accent bg-accent/10"
                  : "text-foreground hover:bg-muted"
              }`}
            >
              <Icon size={20} />
              <span>{label}</span>
            </button>
          ))}
        </div>

        {/* User Section */}
        <div className="flex items-center gap-4">
          {isAuthenticated ? (
            <>
              <button
                onClick={() => navigate("/profile")}
                className="flex items-center gap-2 px-3 py-2 rounded-lg text-foreground hover:bg-muted transition-colors"
              >
                <User size={20} />
                <span className="hidden sm:inline">{user?.name || "Profile"}</span>
              </button>
              <Button
                variant="ghost"
                size="sm"
                onClick={logout}
                className="flex items-center gap-2"
              >
                <LogOut size={18} />
                <span className="hidden sm:inline">Logout</span>
              </Button>
            </>
          ) : (
            <Button
              onClick={() => (window.location.href = getLoginUrl())}
              className="bg-accent text-accent-foreground hover:opacity-90"
            >
              Login
            </Button>
          )}
        </div>
      </div>

      {/* Mobile Navigation */}
      <div className="md:hidden border-t border-border px-4 py-3 flex gap-2 overflow-x-auto">
        {navItems.map(({ href, label, icon: Icon }) => (
          <button
            key={href}
            onClick={() => navigate(href)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg whitespace-nowrap transition-colors ${
              isActive(href)
                ? "text-accent bg-accent/10"
                : "text-foreground hover:bg-muted"
            }`}
          >
            <Icon size={18} />
            <span className="text-sm">{label}</span>
          </button>
        ))}
      </div>
    </nav>
  );
}
