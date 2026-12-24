import { ThemeProvider } from "next-themes";
import { AuthShell, DashboardNav, FestiveBackdrop, FestiveLoginDecoration, FestiveMotif, FestiveStrip } from "../src";
import type { Festival } from "../src";
import { Button } from "../src/ui/button";

// A day inside each run. The components read the date and nothing else, so the
// scenes move the preview's clock instead of passing them a festival.
const DAYS: Record<Festival, string> = {
  "chinese-new-year": "2027-02-01",
  "hari-raya-puasa": "2027-03-10",
  "national-day": "2027-08-09",
  deepavali: "2027-10-28",
  christmas: "2026-12-10",
};

export type Scene = "dashboard" | "long" | "login";

/** Reads `?scene=`, sets the clock from `?festival=` (none means out of season) and the theme from `?theme=`. */
export function sceneFromUrl(): Scene | null {
  const params = new URLSearchParams(location.search);
  const scene = params.get("scene") as Scene | null;
  if (!scene) return null;
  const day = DAYS[params.get("festival") as Festival] ?? "2027-06-01";
  const offset = Date.parse(`${day}T04:00:00Z`) - Date.now();
  const realNow = Date.now.bind(Date);
  Date.now = () => realNow() + offset;
  document.documentElement.classList.toggle("dark", params.get("theme") === "dark");
  return scene;
}

const noop = async () => {};

const Wordmark = () => (
  <span className="relative text-2xl font-semibold">
    QKit
    <FestiveMotif />
  </span>
);

function Dashboard({ rows }: { rows: number }) {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <DashboardNav
        wordmark={<Wordmark />}
        navLinks={[
          { href: "#orders", label: "Orders" },
          { href: "#booths", label: "Booths" },
        ]}
        festiveSwitch
        vendor={{ name: "Ah Seng" }}
        signOutAction={noop}
        getHelp={{ type: "mailto", address: "help@example.com" }}
        onFeedbackSubmit={noop}
      />
      <FestiveStrip />
      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col px-5 py-7">
        <div data-testid="content" className="space-y-2">
          <div className="flex items-center justify-between gap-3">
            <h1 className="text-2xl font-semibold">Orders</h1>
            <Button>New order</Button>
          </div>
          {Array.from({ length: rows }, (_, i) => (
            <div key={i} className="flex justify-between gap-3 rounded-lg border bg-card p-3">
              <span>A{String(41 + i).padStart(3, "0")} Iced latte x2</span>
              <span className="text-muted-foreground">Preparing</span>
            </div>
          ))}
        </div>
        <FestiveBackdrop />
      </main>
    </div>
  );
}

function Login() {
  return (
    <div className="bg-background text-foreground">
      <AuthShell
        wordmark={<Wordmark />}
        tagline="Queues for hawker stalls"
        title="Sign in"
        subtitle="Welcome back"
        signature={<FestiveMotif placement="corner" />}
        decoration={<FestiveLoginDecoration />}
      >
        <Button className="w-full">Continue with Google</Button>
      </AuthShell>
    </div>
  );
}

export function FestiveScene({ scene }: { scene: Scene }) {
  return (
    <ThemeProvider attribute="class" enableSystem={false} forcedTheme={document.documentElement.classList.contains("dark") ? "dark" : "light"}>
      {scene === "login" ? <Login /> : <Dashboard rows={scene === "long" ? 30 : 3} />}
    </ThemeProvider>
  );
}
