import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { ArrowLeft, Eye, EyeOff } from "lucide-react";

import { useAuth } from "@/auth";
import { Logo } from "@/components/AppLayout";
import { ErrorAlert } from "@/components/Lists";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ThemeToggle } from "@/theme";

const COPY = {
  login: {
    title: "Welcome back",
    subtitle: "Sign in to manage your shared expenses.",
    submit: "Sign in",
    busy: "Signing in…",
    footer: "New to split-bills?",
    switchLabel: "Create an account",
    switchTo: "/register",
  },
  register: {
    title: "Create your account",
    subtitle: "Pick a username and password to start splitting.",
    submit: "Create account",
    busy: "Creating account…",
    footer: "Already have an account?",
    switchLabel: "Sign in",
    switchTo: "/login",
  },
};

export default function LoginPage({ mode = "login" }) {
  const copy = COPY[mode];
  const isRegister = mode === "register";

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const { user, login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from?.pathname ?? "/dashboard";

  if (user) return <Navigate to={redirectTo} replace />;

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (isRegister && password !== confirm) {
      setError("Passwords don't match.");
      return;
    }

    setSubmitting(true);
    try {
      if (isRegister) await register(username.trim(), password);
      else await login(username.trim(), password);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(
        err.status === 401 ? "Wrong username or password." : err.message,
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="relative flex min-h-svh flex-col items-center justify-center gap-6 bg-muted/40 p-6">
      <ThemeToggle className="absolute top-4 right-4" />
      <Logo />

      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle className="text-2xl">{copy.title}</CardTitle>
          <CardDescription>{copy.subtitle}</CardDescription>
        </CardHeader>

        <CardContent>
          <form id="auth-form" onSubmit={handleSubmit} className="grid gap-4">
            <div className="grid gap-2">
              <Label htmlFor="username">Username</Label>
              <Input
                id="username"
                autoComplete="username"
                placeholder="e.g. john"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                maxLength={32}
                autoFocus
                required
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete={
                    isRegister ? "new-password" : "current-password"
                  }
                  className="pr-10"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  className="absolute top-1/2 right-1 -translate-y-1/2 text-muted-foreground"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? <EyeOff /> : <Eye />}
                </Button>
              </div>
            </div>

            {isRegister && (
              <div className="grid gap-2">
                <Label htmlFor="confirm">Confirm password</Label>
                <Input
                  id="confirm"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  required
                />
              </div>
            )}

            {error && <ErrorAlert error={error} />}

            <Button
              type="submit"
              size="lg"
              className="w-full"
              disabled={submitting}
            >
              {submitting ? copy.busy : copy.submit}
            </Button>
          </form>
        </CardContent>

        <CardFooter className="justify-center text-sm text-muted-foreground">
          {copy.footer}&nbsp;
          <Link
            to={copy.switchTo}
            className="font-semibold text-primary hover:underline"
          >
            {copy.switchLabel}
          </Link>
        </CardFooter>
      </Card>

      <Button
        variant="ghost"
        size="sm"
        className="text-muted-foreground"
        asChild
      >
        <Link to="/">
          <ArrowLeft /> Back home
        </Link>
      </Button>
    </div>
  );
}
