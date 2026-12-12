import { Link } from "react-router-dom";
import { ArrowRight, Check, Receipt, Users, Wallet } from "lucide-react";

import { Logo } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { ThemeToggle } from "@/theme";

const FEATURES = [
  {
    icon: Users,
    title: "Create groups",
    description:
      "Organize expenses with friends, roommates or travel companions.",
  },
  {
    icon: Receipt,
    title: "Track expenses",
    description: "Keep every shared purchase in one simple overview.",
  },
  {
    icon: Wallet,
    title: "See who paid",
    description: "Charts show at a glance how much each person has put in.",
  },
];

export default function LandingPage() {
  return (
    <div className="mx-auto max-w-6xl px-6">
      <nav className="flex items-center justify-between py-6">
        <Logo />
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Button variant="ghost" className="hidden sm:inline-flex" asChild>
            <a href="#features">Features</a>
          </Button>
          <Button variant="ghost" asChild>
            <Link to="/login">Sign in</Link>
          </Button>
          <Button asChild>
            <Link to="/register">Get started</Link>
          </Button>
        </div>
      </nav>

      <section className="grid items-center gap-12 py-16 md:grid-cols-2 md:py-24">
        <div>
          <p className="text-xs font-semibold tracking-widest text-primary uppercase">
            Split smarter. Live better.
          </p>
          <h1 className="mt-4 text-5xl font-extrabold tracking-tight md:text-6xl">
            Money between friends. <span className="text-primary">Sorted.</span>
          </h1>
          <p className="mt-6 max-w-md text-lg text-muted-foreground">
            Track shared expenses, split bills fairly and always know who paid
            what. Less awkward conversations, more memorable moments.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Button size="lg" asChild>
              <Link to="/register">
                Start splitting <ArrowRight />
              </Link>
            </Button>
            <Button size="lg" variant="link" asChild>
              <a href="#features">Discover how it works</a>
            </Button>
          </div>
        </div>

        {/* illustrative preview, not real data */}
        <Card className="mx-auto w-full max-w-sm shadow-xl" aria-hidden="true">
          <CardHeader>
            <CardDescription className="text-xs tracking-widest uppercase">
              Your group spending
            </CardDescription>
            <CardTitle className="text-4xl font-bold">€240.00</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3 text-sm">
            <Separator />
            <div className="flex justify-between">
              <span className="text-muted-foreground">Weekend in Kraków</span>
              <span className="font-semibold">€180.00</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Apartment expenses</span>
              <span className="font-semibold">€60.00</span>
            </div>
            <div className="mt-2 flex items-center justify-between rounded-lg bg-accent px-3 py-2 font-medium text-accent-foreground">
              Everything tracked <Check className="size-4" />
            </div>
          </CardContent>
        </Card>
      </section>

      <section id="features" className="scroll-mt-8 pb-24">
        <div className="mb-10 text-center">
          <p className="text-xs font-semibold tracking-widest text-primary uppercase">
            Made for shared moments
          </p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight">
            Splitting shouldn't be complicated.
          </h2>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, description }) => (
            <Card key={title}>
              <CardHeader>
                <span className="mb-2 grid size-10 place-items-center rounded-lg bg-accent text-primary">
                  <Icon className="size-5" />
                </span>
                <CardTitle>{title}</CardTitle>
                <CardDescription>{description}</CardDescription>
              </CardHeader>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}
