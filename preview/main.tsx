import * as React from "react";
import { createRoot } from "react-dom/client";
import { Toaster } from "sonner";
import {
  AccountMenu,
  AdminActionDialog,
  AdminShell,
  adminTabs,
  AuditLogTable,
  AuthConfirmForm,
  AuthConfirmInvalid,
  AsyncSubmitButton,
  AuthShell,
  DashboardNav,
  TermsAcceptanceCheckbox,
  DataTable,
  DataTablePager,
  ElevatedCard,
  EmptyState,
  Faq,
  FeedbackSheet,
  HelpSheet,
  InfoTooltip,
  LoginForm,
  PageHeader,
  PricingLadder,
  Section,
  SegmentedControl,
  StatTile,
  DataTableSkeleton,
  StatTileSkeleton,
  ListSkeleton,
  Money,
  Timestamp,
  SkeletonReveal,
  Avatar,
} from "../src";
import type { AuditLogEntry, PlanCatalog } from "../src";
import { StatusCard } from "../src/status-card";
import { Input } from "../src/ui/input";
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemTitle } from "../src/ui/item";
import { Label } from "../src/ui/label";
import { Textarea } from "../src/ui/textarea";
import { Button } from "../src/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../src/ui/tabs";
import { Popover, PopoverContent, PopoverTrigger } from "../src/ui/popover";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "../src/ui/dropdown-menu";
import { formatMoney } from "../src/money";
import type { Festival } from "../src/festive-calendar";
import { FestiveMotifArt } from "../src/festive/motif-art";
import { FestivePatternArt } from "../src/festive/pattern-art";
import { FestiveStripArt } from "../src/festive/strip-art";
import { AdminPages } from "./admin-pages";
import "./theme.css";

const LONG_STALL = "Ah Seng Traditional Charcoal Teh Tarik and Kopi Peng Stall (Blk 123 Bedok North Hawker Centre)";
const LONG_PLAN = "All Access Annual Plan for Multi-Outlet Hawker Groups";

const noop = async () => {};

const CATALOG: PlanCatalog = {
  plans: [
    { slug: "free", kind: "free", name: "Free", monthly_cents: 0, annual_cents: 0, kits: [] },
    { slug: "qkit", kind: "kit", name: "qkit", monthly_cents: 1600, annual_cents: 16000, kits: ["qkit"] },
    { slug: "all_access", kind: "bundle", name: LONG_PLAN, monthly_cents: 4900, annual_cents: 49000, kits: ["qkit", "paykit", "printkit"] },
  ],
  event_pass: { price_cents: 1400, days: 3 },
};

const FOUNDERS_CATALOG: PlanCatalog = {
  ...CATALOG,
  plans: CATALOG.plans.map((p) => (p.slug === "qkit" ? { ...p, name: "Pro", monthly_cents: 1990, annual_cents: 19900 } : p)),
  founders: { cap: 20, spots_left: 19, closes_at: "2027-03-01T16:00:00Z", open: true, monthly_cents: 1490, annual_cents: 14900 },
};

const NOW = "2026-11-20T08:30:00+08:00";
const STAMP = "2026-11-20T05:30:00+08:00";
const STAMP_NOW = "2026-11-20T08:30:00+08:00";
const AUDIT: AuditLogEntry[] = [
  { id: "1", actor: "ahseng@example.com", action: "menu.item_updated", target: "Teh Tarik", detail: "Price S$1.80 to S$2.00", createdAt: NOW },
  { id: "2", actor: "mei.ling.tan.with.a.very.long.address@example.com", action: "stall.settings_changed", target: LONG_STALL, detail: null, createdAt: NOW },
  { id: "3", actor: "ahseng@example.com", action: "session.signed_in", target: null, detail: null, createdAt: NOW },
  { id: "4", actor: "staff@example.com", action: "stall.vendor_suspended", target: LONG_STALL, reason: "Repeated chargebacks reported by three customers this week.", outcome: "failed", createdAt: NOW },
  { id: "5", actor: "staff@example.com", action: "stall.vendor_suspended", target: LONG_STALL, reason: "Repeated chargebacks reported by three customers this week.", outcome: "started", createdAt: NOW },
  { id: "6", actor: "staff@example.com", action: "stall.vendor_restored", target: "Teh Tarik", outcome: "completed", reason: "Cleared", createdAt: NOW },
];

interface Row {
  id: string;
  stall: string;
  orders: number;
  email: string;
  cents: number;
}
const ROWS: Row[] = [
  { id: "a", stall: "Ah Seng Teh Tarik", orders: 128, email: "ahseng@example.com", cents: 12850 },
  { id: "b", stall: LONG_STALL, orders: 87, email: "mei.ling.tan.with.a.very.long.address.that.keeps.going@example-vendor-domain.com", cents: 4 },
];

const wait = () => new Promise<void>((resolve) => setTimeout(resolve, 300));

const ADMIN_ROWS = ROWS.map((row) => ({ ...row, plan: "All Access", joined: "7 Nov 2026" }));

function AdminActions() {
  const [log, setLog] = React.useState<string[]>([]);
  const run = (name: string) => async ({ reason }: { reason?: string }) => {
    await wait();
    setLog((now) => [...now, reason ? `${name}: ${reason}` : name]);
    return { success: true as const };
  };
  return (
    <Group name="AdminActionDialog">
      <div className="flex flex-wrap items-start gap-3">
        <AdminActionDialog
          capability={{ label: "Resend invite", risk: "low" }}
          onAction={run("Invite resent")}
          undo={{ message: "Invite resent", onUndo: () => setLog((now) => [...now, "Undone"]) }}
        />
        <AdminActionDialog capability={{ label: "Pause booth", risk: "medium" }} onAction={run("Booth paused")} />
        <AdminActionDialog capability={{ label: "Suspend vendor", risk: "high" }} onAction={run("Vendor suspended")} />
        <AdminActionDialog
          capability={{ label: "Delete vendor", risk: "severe" }}
          confirmPhrase="Ah Seng"
          consequence="All orders and menu items for this vendor."
          onAction={run("Vendor deleted")}
        />
        <AdminActionDialog
          capability={{ label: "Reset device", risk: "low" }}
          onAction={async () => {
            await wait();
            return { success: false, error: "The device is offline. Try again when it reconnects." };
          }}
        />
      </div>
      <ul className="text-sm wrap-anywhere text-muted-foreground" data-testid="admin-log">
        {log.map((line, i) => (
          <li key={i}>{line}</li>
        ))}
      </ul>
    </Group>
  );
}

function AdminBlocks() {
  return (
    <>
      <Group name="AdminShell">
        <AdminShell
          className="min-h-0"
          wordmark={<span className="font-semibold">stockkit</span>}
          tabs={adminTabs({ sections: [{ id: "programs", label: "Programs", href: "/admin/programs" }] })}
          pathname="/admin/vendors"
          hubHref="#hub"
          actions={<Button variant="outline">Alerts</Button>}
          account={<Button variant="ghost" size="icon" aria-label="Staff account">CL</Button>}
        />
      </Group>
      <AdminActions />
      <AdminPages />
      <Group name="DataTable with a pinned first column">
        <DataTable
          rows={ADMIN_ROWS}
          getRowKey={(r) => r.id}
          caption="Vendors"
          stickyFirstColumn
          columns={[
            { header: "Stall", cell: (r) => r.stall },
            { header: "Email", cell: (r) => r.email, className: "whitespace-nowrap" },
            { header: "Plan", cell: (r) => r.plan, className: "whitespace-nowrap" },
            { header: "Joined", cell: (r) => r.joined, className: "whitespace-nowrap" },
            { header: "Orders", cell: (r) => r.orders, align: "end" },
            { header: "Amount", cell: (r) => formatMoney(r.cents), align: "end" },
          ]}
        />
      </Group>
    </>
  );
}

function Group({ name, children }: { name: string; children: React.ReactNode }) {
  return (
    <section data-group={name} className="space-y-4 border-t border-border pt-6">
      <h2 className="text-lg font-semibold">{name}</h2>
      {children}
    </section>
  );
}

function Sheets() {
  const [feedback, setFeedback] = React.useState(false);
  const [plain, setPlain] = React.useState(false);
  const [help, setHelp] = React.useState(false);
  return (
    <Group name="FeedbackSheet and HelpSheet">
      <div className="flex flex-wrap gap-3">
        <Button onClick={() => setFeedback(true)}>Open feedback with NPS</Button>
        <Button variant="outline" onClick={() => setPlain(true)}>Open feedback</Button>
        <Button variant="outline" onClick={() => setHelp(true)}>Open help</Button>
      </div>
      <FeedbackSheet open={feedback} onOpenChange={setFeedback} onSubmit={noop} showNps source="preview" />
      <FeedbackSheet open={plain} onOpenChange={setPlain} onSubmit={noop} source="preview" />
      <HelpSheet open={help} onOpenChange={setHelp} mode="form" onSubmit={noop} categories={[{ value: "billing", label: "Billing" }, { value: "other", label: "Something else" }]} />
    </Group>
  );
}

function SegmentedGroup() {
  const [track, setTrack] = React.useState<string | null>("day");
  const [pill, setPill] = React.useState<string | null>("all");
  const opts = [
    { value: "day", label: "Today" },
    { value: "week", label: "This week" },
    { value: "month", label: "This month" },
  ];
  return (
    <Group name="SegmentedControl">
      <SegmentedControl ariaLabel="Range (track)" options={opts} value={track} onChange={setTrack} />
      <SegmentedControl
        ariaLabel="Filter (pill)"
        variant="pill"
        options={[{ value: "all", label: "All stalls" }, { value: "open", label: "Open now" }, { value: "long", label: LONG_STALL }]}
        value={pill}
        onChange={setPill}
      />
    </Group>
  );
}

function ControlsGroup() {
  const [accepted, setAccepted] = React.useState(false);
  return (
    <Group name="Touch and focus controls">
      <DashboardNav
        wordmark={<span className="text-xl font-semibold">qkit</span>}
        navLinks={[{ href: "#orders", label: "Orders" }, { href: "#stats", label: "Stats" }]}
        vendor={{ name: LONG_STALL }}
        signOutAction={noop}
        getHelp={{ type: "mailto", address: "help@example.com" }}
        onFeedbackSubmit={noop}
      />
      <TermsAcceptanceCheckbox checked={accepted} onCheckedChange={setAccepted} />
      <form onSubmit={(event) => event.preventDefault()}>
        <AsyncSubmitButton pending={false}>Save changes</AsyncSubmitButton>
      </form>
    </Group>
  );
}

function MotionGroup() {
  const [n, setN] = React.useState(128);
  return (
    <>
      <Tabs defaultValue="a">
        <TabsList>
          <TabsTrigger value="a">Orders</TabsTrigger>
          <TabsTrigger value="b">Menu</TabsTrigger>
          <TabsTrigger value="c">Reports</TabsTrigger>
        </TabsList>
        <TabsContent value="a">Orders panel</TabsContent>
        <TabsContent value="b">Menu panel</TabsContent>
        <TabsContent value="c">Reports panel</TabsContent>
      </Tabs>
      <div className="flex flex-wrap items-center gap-3">
        <StatTile card animateValue label="Revenue" value={`S$${n.toLocaleString("en-US")}.50`} />
        <Button onClick={() => setN((v) => (v === 128 ? 98765 : 128))}>Toggle value</Button>
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="outline">Popover</Button>
          </PopoverTrigger>
          <PopoverContent>Grows from the trigger</PopoverContent>
        </Popover>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline">Menu</Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuItem>One</DropdownMenuItem>
            <DropdownMenuItem>Two</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </>
  );
}

function Pager() {
  const [page, setPage] = React.useState(1);
  return <DataTablePager page={page} pageCount={5} onPageChange={setPage} />;
}

const FESTIVALS: Record<Festival, string> = {
  "chinese-new-year": "Chinese New Year",
  "hari-raya-puasa": "Hari Raya Puasa",
  "national-day": "National Day",
  deepavali: "Deepavali",
  christmas: "Christmas",
};

// The narrow strip follows its box so a 360px phone shows it unclipped.
function PhoneStrip({ festival }: { festival: Festival }) {
  const box = React.useRef<HTMLDivElement>(null);
  const [width, setWidth] = React.useState(360);
  React.useLayoutEffect(() => {
    const node = box.current!;
    const observer = new ResizeObserver(() => setWidth(node.clientWidth));
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  return (
    <div ref={box} className="max-w-[360px]">
      <FestiveStripArt festival={festival} width={width} scale={0.82} />
    </div>
  );
}

function FestiveGallery({ theme }: { theme: "light" | "dark" }) {
  return (
    <div className={`${theme === "dark" ? "dark " : ""}space-y-8 bg-background p-3 text-foreground`}>
      {(Object.keys(FESTIVALS) as Festival[]).map((festival) => (
        <div key={festival} className="space-y-3">
          <h3 className="flex items-center gap-2 font-medium">
            {FESTIVALS[festival]} ({theme})
            <FestiveMotifArt festival={festival} />
            <FestiveMotifArt festival={festival} className="size-12" />
          </h3>
          <PhoneStrip festival={festival} />
          <div className="overflow-x-auto">
            <FestiveStripArt festival={festival} width={1200} />
          </div>
          <div className="h-64 border border-border">
            <FestivePatternArt festival={festival} id={`festive-${theme}-${festival}`} />
          </div>
        </div>
      ))}
    </div>
  );
}

function Preview() {
  return (
    <div className="mx-auto max-w-5xl space-y-10 p-4 sm:p-8" id="preview-root">
      <h1 className="text-2xl font-semibold">@merqo/ui render check</h1>

      <Group name="ElevatedCard">
        <ElevatedCard className="p-6">Today's orders are on track.</ElevatedCard>
        <ElevatedCard className="p-6">{LONG_STALL}</ElevatedCard>
      </Group>

      <Group name="Section">
        <Section icon={<span aria-hidden>*</span>} eyebrow="Stall" title="Opening hours" description="Shown to customers on your queue page." tooltip="Customers see these hours.">
          <p className="text-sm">Mon to Sat, 7am to 2pm.</p>
        </Section>
        <Section icon={<span aria-hidden>*</span>} title={LONG_STALL} description={LONG_STALL} surface="elevated">
          <p className="text-sm">{LONG_STALL}</p>
        </Section>
      </Group>

      <Group name="EmptyState">
        <EmptyState title="No orders yet" description="Orders appear here as soon as a customer joins the queue." actions={<Button>Share queue link</Button>} />
        <EmptyState size="compact" title="Nothing here" />
        <EmptyState
          title="No orders yet"
          description="Orders appear here as soon as a customer joins the queue."
          media={<div className="size-full bg-muted" />}
        />
        <EmptyState
          title="No menu items yet"
          description="Add your first dish and it shows up like this."
          preview={
            <ItemGroup>
              <Item variant="outline" size="sm">
                <ItemContent>
                  <ItemTitle>Kopi peng</ItemTitle>
                  <ItemDescription>S$1.60</ItemDescription>
                </ItemContent>
                <ItemActions>Edit</ItemActions>
              </Item>
            </ItemGroup>
          }
          actions={<Button>Add a dish</Button>}
        />
        <EmptyState title={LONG_STALL} description={LONG_STALL} actions={<Button>Create a stall</Button>} />
      </Group>

      <Group name="Motion">
        <MotionGroup />
      </Group>

      <Group name="StatTile">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <StatTile card label="Orders today" value="128" delta={12} caption="vs yesterday" />
          <StatTile card label="Revenue" value="S$1,284.50" delta={-8} primary />
          <StatTile card label={LONG_STALL} value="S$12,345,678,901,234.90" caption={LONG_STALL} delta={null} />
        </div>
      </Group>

      <Group name="Skeletons">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <StatTileSkeleton />
          <StatTileSkeleton />
        </div>
        <DataTableSkeleton />
        <ListSkeleton media actions />
        <div data-testid="delayed-skeleton">
          <ListSkeleton delayMs={400} label="Delayed" />
        </div>
        <RevealDemo />
        <Avatar name="Slow Photo" avatarUrl="https://httpbin.org/delay/8/image/png" />
      </Group>

      <Group name="StatusCard">
        <div className="[&_main]:min-h-0">
          <StatusCard eyebrow="Error" code="404" title="We could not find that page" description="The link may be old or mistyped." />
          <StatusCard title={LONG_STALL} description={LONG_STALL} />
        </div>
      </Group>

      <Group name="Signature slot">
        <div className="[&_main]:min-h-0">
          <StatusCard
            signature={<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="12" r="10" /></svg>}
            title={LONG_STALL}
            description="The mark sits in the top-end corner."
          />
          <AuthShell
            signature={<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="12" r="10" /></svg>}
            title={LONG_STALL}
          >
            <p className="text-sm text-muted-foreground">Body</p>
          </AuthShell>
        </div>
      </Group>

      <Group name="PageHeader">
        <PageHeader eyebrow="Stalls" title="Menu" description="Edit what customers can order." actions={<Button>Add item</Button>} />
        <PageHeader eyebrow={LONG_STALL} title={LONG_STALL} description={LONG_STALL} back={{ href: "#", label: "Back to stalls" }} actions={<Button>Add item</Button>} />
      </Group>

      <Group name="AuthShell with LoginForm">
        <div className="[&_main]:min-h-0">
          <AuthShell wordmark={<span className="text-xl font-semibold">qkit</span>} tagline="Queues for hawker stalls" title="Sign in" subtitle="Welcome back">
            <LoginForm onPasswordSignIn={noop} onPasswordSignUp={noop} onGoogleSignIn={noop} showGoogle forgotPasswordHref="#" onForgotPassword={noop} />
          </AuthShell>
        </div>
      </Group>

      <Group name="AuthConfirmForm and AuthConfirmInvalid">
        <div className="[&_main]:min-h-0">
          <AuthShell title="Confirm your email">
            <AuthConfirmForm tokenHash="preview" type="signup" action="#" />
          </AuthShell>
          <AuthShell title="This link has expired">
            <AuthConfirmInvalid loginHref="#" />
          </AuthShell>
        </div>
      </Group>

      <Group name="PricingLadder">
        <PricingLadder catalog={FOUNDERS_CATALOG} highlight="all_access" showBillingToggle headline showComparison showFaq showEventPass renderAction={() => <Button className="w-full">Choose plan</Button>} />
      </Group>

      <Group name="Faq">
        <Faq
          eyebrow="Questions"
          title="Frequently asked"
          items={[
            { question: "Can I change plans later?", answer: "Yes, at any time from your account page." },
            { question: LONG_PLAN + "? What happens to my menu and my queue history if I downgrade?", answer: LONG_STALL },
          ]}
        />
      </Group>

      <AdminBlocks />

      <Group name="AuditLogTable">
        <AuditLogTable entries={AUDIT} />
        <AuditLogTable entries={[]} />
      </Group>

      <SegmentedGroup />

      <Group name="DataTable and DataTablePager">
        <DataTable
          rows={ROWS}
          getRowKey={(r) => r.id}
          columns={[
            { header: "Stall", cell: (r) => r.stall },
            { header: "Email", cell: (r) => r.email },
            { header: "Orders", cell: (r) => r.orders, align: "end" },
            { header: "Amount", cell: (r) => formatMoney(r.cents), align: "end" },
          ]}
        />
        <Pager />
      </Group>

      <Group name="Money and Timestamp">
        <DataTable
          rows={ROWS}
          getRowKey={(r) => r.id}
          columns={[
            { header: "Stall", cell: (r) => r.stall },
            { header: "Total", cell: (r) => <Money cents={r.cents} />, align: "end" },
            { header: "Updated", cell: () => <Timestamp value={STAMP} now={STAMP_NOW} />, align: "end" },
          ]}
        />
        <p className="flex flex-wrap gap-x-4 gap-y-2 text-sm">
          <Timestamp value={STAMP} now={STAMP_NOW} />
          <Timestamp value={STAMP} variant="date" />
          <Timestamp value={STAMP} variant="datetime" />
        </p>
      </Group>

      <Group name="FormField">
        <div className="max-w-md space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="pv-name">Stall name</Label>
            <Input id="pv-name" defaultValue={LONG_STALL} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="pv-note">Note to customers</Label>
            <Textarea id="pv-note" placeholder="Anything customers should know" />
            <Textarea aria-label="Counted note" showCount maxLength={280} placeholder="Counted note" />
          </div>
        </div>
      </Group>

      <Group name="InfoTooltip">
        <p className="flex items-center gap-1.5 text-sm">
          API rate limit
          <InfoTooltip content="Requests over this limit are queued, not rejected." ariaLabel="More about the API rate limit" trigger="tap" />
        </p>
      </Group>

      <Group name="AccountMenu">
        <div className="flex">
          <AccountMenu
            vendor={{ name: LONG_STALL, tier: "pro", subtitle: "ahseng@example.com" }}
            signOutAction={noop}
            getHelp={{ type: "mailto", address: "help@example.com" }}
            onFeedbackSubmit={noop}
            showPlanItem
            kitLocalSettingsHref="#"
          />
        </div>
      </Group>

      <ControlsGroup />

      <Group name="Festive artwork">
        <FestiveGallery theme="light" />
        <FestiveGallery theme="dark" />
      </Group>

      <Sheets />
      <Toaster />
    </div>
  );
}

function RevealDemo() {
  const [loading, setLoading] = React.useState(true);
  return (
    <div data-testid="reveal-demo">
      <Button type="button" onClick={() => setLoading((v) => !v)}>
        Toggle loading
      </Button>
      <SkeletonReveal loading={loading} skeleton={<ListSkeleton />}>
        <p data-testid="reveal-content">Loaded content</p>
      </SkeletonReveal>
    </div>
  );
}

createRoot(document.getElementById("root")!).render(<Preview />);
