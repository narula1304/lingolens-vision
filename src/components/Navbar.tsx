import { Link, useLocation } from "react-router-dom";
import { cn } from "@/lib/utils";

const Navbar = () => {
  const location = useLocation();

  const navItems = [
    { name: "Home", path: "/" },
    { name: "Detection", path: "/text-to-image" },
    { name: "Text to Sign", path: "/text-to-sign" },
    { name: "Sign to Speech", path: "/sign-to-speech" },
  ];

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-surface/80 backdrop-blur-md border-b border-border">
      <div className="container mx-auto px-4 py-3">
        <div className="flex items-center justify-between">
          {/* Brand Title */}
          <Link
            to="/"
            className="text-2xl font-bold bg-gradient-hero bg-clip-text text-transparent hover:scale-105 transition-transform duration-300"
          >
            LingoLens
          </Link>

          {/* Navigation Links */}
          <div className="flex items-center space-x-1">
            {navItems.map((item) => {
              const isActive = location.pathname === item.path;
              const isDisabled = location.pathname === item.path;

              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={cn(
                    "relative px-4 py-2 rounded-lg font-medium transition-all duration-300",
                    isActive
                      ? "bg-primary text-primary-foreground shadow-glow cursor-default"
                      : "text-foreground hover:text-primary hover:bg-muted hover:scale-105"
                  )}
                  onClick={isDisabled ? (e) => e.preventDefault() : undefined}
                >
                  {item.name}
                  {isActive && (
                    <div className="absolute inset-0 bg-gradient-primary rounded-lg opacity-10" />
                  )}
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;