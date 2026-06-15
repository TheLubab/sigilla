import type { Icon as PhosphorIcon } from '@phosphor-icons/react';
import Image from 'next/image';
import logo from '@/assets/images/logo.png';
import { Button } from '@/components/ui/button';
import {
  VaultIcon,
  ShieldIcon,
  CpuIcon,
  ArrowRightIcon,
  ArrowsLeftRightIcon,
  ClockIcon,
  CoinsIcon,
  LockKeyIcon,
  SealCheckIcon,
  CubeIcon,
  StackIcon,
  CodeIcon,
} from '@phosphor-icons/react/dist/ssr';
import { network } from '@/config';

// ─── Navbar ───────────────────────────────────────────────────────────────────

function LandingNav() {
  return (
    <header className="sticky top-0 z-30 w-full border-b border-base-200/70 bg-base-50/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1064px] items-center px-5">
        <div className="flex items-center gap-2.5">
          <Image
            alt="Sigil"
            src={logo}
            placeholder="blur"
            sizes="36px"
            className="size-7 object-contain"
          />
          <span className="text-lg font-bold tracking-tight text-base-900">Sigilla</span>
          <span className="rounded-md bg-base-100 px-1.5 py-0.5 text-xs font-medium text-base-500 capitalize">
            {network}
          </span>
        </div>
      </div>
    </header>
  );
}

// ─── Shared primitives ──────────────────────────────────────────────────────

interface MiniNodeProps {
  icon: PhosphorIcon;
  label: string | React.ReactNode;
  type: string;
  accent: string;
  status?: string;
}

function MiniNode({ icon: Icon, label, type, accent, status = 'deployed' }: MiniNodeProps) {
  return (
    <div className="w-full rounded-2xl border border-base-700 bg-base-950 p-3.5 backdrop-blur-sm">
      <div className="flex items-center gap-2">
        <Icon className="size-4 text-base-500" weight="bold" />
        <span className="font-mono text-xxs uppercase tracking-widest text-base-400">{type}</span>
        <span className="ms-auto inline-flex items-center gap-1 rounded-full bg-primary-600/15 px-2 py-0.5 text-xxs font-medium text-primary-500">
          <span className="size-1.5 rounded-full bg-primary-600" />
          {status}
        </span>
      </div>
      <div className="mt-2.5 text-sm font-semibold text-base-50">{label}</div>
    </div>
  );
}

function FlowWire({ label }: { label?: string }) {
  return (
    <div className="flex items-center gap-2 lg:flex-col lg:gap-1.5 ">
      <div className="h-px w-full bg-linear-to-r min-w-8 from-base-700 to-base-700/50" />
      {label && (
        <span className="font-mono text-[9px] uppercase tracking-[0.2em] text-base-500">
          {label}
        </span>
      )}
    </div>
  );
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <span className="text-sm font-bold tracking-tight text-primary-700 sm:text-base">
      {children}
    </span>
  );
}

// ─── Hero ─────────────────────────────────────────────────────────────────────

function Hero() {
  return (
    <section>
      <div className="mx-auto mt-10 flex w-full max-w-266 flex-col items-start justify-between gap-5 px-5 md:mt-16 lg:mt-20 lg:flex-row lg:items-end">
        <h1 className="text-balance text-3xl/[1.1] font-semibold tracking-tight text-base-900 sm:text-4xl/[1.1] lg:text-5xl/[1.1]">
          Composable Permissions
          <br className="hidden md:block" /> for Autonomous Agents on SUI.
        </h1>
        <Button
          href="/app/agencies"
          size="md"
          variant="primary"
          className="mb-1 shrink-0"
          icon={<ArrowRightIcon className="size-4" weight="bold" />}
          iconPosition="right"
        >
          Launch app
        </Button>
      </div>

      {/* Showcase card */}
      <div className="mx-auto mt-6 w-full max-w-275 px-5 sm:mt-10">
        <div className="w-full overflow-hidden rounded-3xl border border-base-950 bg-base-950 pl-5 pt-8 md:rounded-4xl md:pl-9 lg:pt-11">
          <p className="max-w-xl text-balance text-xl/6 font-semibold text-base-50 lg:text-2xl/8">
            Give an agent its own wallet, then spell out exactly what it may do. Every rule is
            enforced by a Move policy object on-chain.
          </p>

          {/* Faux canvas */}
          <div className="mt-8 overflow-hidden rounded-tl-2xl border-l-4 border-t-4 border-primary-500 bg-base-800 p-5 lg:p-8">
            <div className="flex flex-col items-stretch gap-4 lg:flex-row lg:items-center lg:gap-1">
              <MiniNode
                icon={VaultIcon}
                type="agency"
                label={
                  <>
                    Treasury <br /> 12,400 SUI
                  </>
                }
                accent="bg-primary-500/20 text-primary-400"
              />
              <FlowWire />
              <MiniNode
                icon={ShieldIcon}
                type="permit"
                label="Max 500 SUI, DeepBook SUI/USDC, expires in 1 month."
                accent="bg-accent-500/20 text-accent-400"
              />
              <FlowWire />
              <MiniNode
                icon={CpuIcon}
                type="agent"
                label={
                  <>
                    Rebalancer Bot:
                    <br />
                    50% 50%
                  </>
                }
                accent="bg-base-50/10 text-base-200"
                status="active"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

// ─── Feature: Agency ─────────────────────────────────────────────────────────

function AgencyFeature() {
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <div className="flex flex-col items-start justify-center">
        <SectionLabel>Agency</SectionLabel>
        <h2 className="mt-3 text-pretty text-2xl/7 font-semibold tracking-tight text-base-900 sm:mt-4 sm:text-3xl/9">
          One vault. Every agent draws from it.
        </h2>
        <p className="mt-2 max-w-96 text-balance text-base/6 font-medium text-base-500 sm:text-lg/7">
          A shared Move object holds your funds. No scattered hot wallets, no loose private keys,
          all agent activity flows from a single, auditable pool you control.
        </p>
      </div>
      <div className="flex aspect-[1.05] select-none items-center justify-center overflow-hidden rounded-3xl bg-primary-500 p-6 sm:aspect-[1.44]">
        <div className="w-full max-w-[min(90%,320px)] rounded-2xl bg-base-50 p-5 shadow-xl outline outline-base-950/5">
          <div className="flex items-center gap-3">
            <VaultIcon className="size-7 text-base-500" weight="bold" />
            <div>
              <div className="text-xs font-medium text-base-500">Agency balance</div>
              <div className="text-xl font-bold tracking-tight text-base-900">12,400.00 SUI</div>
            </div>
          </div>
          <div className="mt-5 space-y-2.5 border-t border-base-200 pt-4">
            {[
              { name: 'rebalancer.bot', amt: '−240 SUI', sub: 'within DCA policy' },
              { name: 'yield.agent', amt: '−1,000 SUI', sub: 'within Earn policy' },
            ].map((r) => (
              <div key={r.name} className="flex items-center gap-3">
                <div className="flex size-7 items-center justify-center rounded-full bg-base-100 text-base-500">
                  <CpuIcon className="size-5" weight="bold" />
                </div>
                <div className="flex-1">
                  <div className="text-sm font-semibold text-base-900">{r.name}</div>
                  <div className="text-xs text-base-500">{r.sub}</div>
                </div>
                <div className="font-mono text-xs font-medium text-base-600">{r.amt}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Feature: Permit + Agent (two-up colored cards) ──────────────────────────

const POLICIES = [
  { icon: CoinsIcon, label: 'Per-tx cap', value: '≤ 500 SUI' },
  { icon: ClockIcon, label: 'Daily budget', value: '2,000 / 24h' },
  { icon: ArrowsLeftRightIcon, label: 'Swap routes', value: 'SUI → USDC' },
  { icon: LockKeyIcon, label: 'Expiry', value: '30 days' },
];

function PermitAndAgent() {
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      {/* Permit — green card */}
      <div className="relative flex flex-col overflow-hidden rounded-3xl bg-primary-500">
        <div className="flex-1 p-6 sm:p-9">
          <div className="inline-flex items-center rounded-lg bg-base-950 px-3 py-1">
            <span className="text-xs font-bold text-base-50 sm:text-sm">Permit</span>
          </div>
          <h2 className="mt-3 text-pretty text-xl/6 font-semibold tracking-tight text-base-950 sm:mt-4 sm:text-2xl/8">
            Policy you compose, not agents you trust.
          </h2>
          <p className="mt-2 text-balance text-base/6 font-medium text-base-950/70 sm:text-lg/7">
            Set spending limits, time windows, swap caps, expiries, in one click with no coding. Mix
            and match per agent.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-2 px-6 pb-6 sm:px-9 sm:pb-9">
          {POLICIES.map((p) => (
            <div
              key={p.label}
              className="flex items-center gap-2.5 rounded-xl bg-base-950 px-3 py-2.5"
            >
              <p.icon className="size-5 shrink-0 text-base-400" />
              <div className="min-w-0">
                <div className="truncate text-[11px] font-medium text-base-400">{p.label}</div>
                <div className="truncate font-mono text-xs font-semibold text-base-50">
                  {p.value}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Agent — black card */}
      <div className="relative flex flex-col overflow-hidden rounded-3xl bg-base-950">
        <div className="p-6 sm:p-9">
          <div className="inline-flex items-center rounded-lg bg-primary-950 px-3 py-1">
            <span className="text-xs font-bold text-primary-500 sm:text-sm">Agent</span>
          </div>
          <h2 className="mt-3 text-pretty text-xl/6 font-semibold tracking-tight text-base-50 sm:mt-4 sm:text-2xl/8">
            SUI smart contracts enforces every call. No extra code.
          </h2>
          <p className="mt-2 text-balance text-base/6 font-medium text-base-400 sm:text-lg/7">
            Hand a PermitCap to your agent&apos;s hot wallet. Out-of-bounds transactions abort
            on-chain, before they ever settle.
          </p>
        </div>
        <div className="mt-auto space-y-1.5 px-6 pb-6 font-mono text-xs sm:px-9 sm:pb-9">
          {[
            { ok: true, msg: 'withdraw 240 SUI', tag: 'ok' },
            { ok: true, msg: 'swap 240 SUI → USDC', tag: 'ok' },
            { ok: false, msg: 'withdraw 9,000 SUI', tag: 'aborted: over cap' },
          ].map((l) => (
            <div
              key={l.msg}
              className="flex items-center gap-2 rounded-lg bg-base-50/[0.04] px-3 py-2"
            >
              <span
                className={`size-1.5 shrink-0 rounded-full ${l.ok ? 'bg-primary-500' : 'bg-danger-500'}`}
              />
              <span className="flex-1 truncate text-base-300">{l.msg}</span>
              <span className={l.ok ? 'text-primary-500' : 'text-danger-400'}>{l.tag}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Feature: Canvas ─────────────────────────────────────────────────────────

function CanvasFeature() {
  return (
    <div className="mt-16 grid gap-5 lg:mt-0 lg:grid-cols-2">
      <div className="flex flex-col items-start justify-center lg:order-2">
        <SectionLabel>Canvas</SectionLabel>
        <h2 className="mt-3 text-pretty text-2xl/7 font-semibold tracking-tight text-base-900 sm:mt-4 sm:text-3xl/9">
          Compose visually. Deploy atomically.
        </h2>
        <p className="mt-2 max-w-96 text-balance text-base/6 font-medium text-base-500 sm:text-lg/7">
          Wire agency, permits and agents together on a canvas. One click builds a single
          programmable transaction, everything goes live, or nothing does.
        </p>
      </div>
      <div className="flex aspect-[1.05] items-center justify-center rounded-3xl bg-base-100 p-6 sm:aspect-[1.44] lg:order-1">
        <div className="w-full max-w-md space-y-3">
          <Image src={'/canvas.png'} alt="sigilla canvas" width={500} height={700} />
        </div>
      </div>
    </div>
  );
}

// ─── Trust strip ─────────────────────────────────────────────────────────────

const STATS = [
  { value: 'On-Chain', label: 'made possible by SUI' },
  { value: '3', label: 'composable capabilities' },
  { value: '0', label: 'trusted middlemen' },
];

function TrustStrip() {
  return (
    <section className="mx-auto mt-24 grid w-full max-w-266 gap-8 px-5 md:mt-32 lg:grid-cols-3 lg:gap-10">
      <div className="lg:py-2.5">
        <h2 className="text-pretty text-2xl/7 font-semibold tracking-tight text-base-900 sm:text-3xl/9">
          Trustless by construction.
        </h2>
        <p className="mt-2 text-balance text-base/6 font-medium text-base-500 sm:text-lg/7">
          No relayer, no custodian of treasury, no off-chain allow-list. The wallet object itself is
          the policy engine. Verified by the Sui validators on every transaction.
        </p>
      </div>
      <div className="col-span-2 grid grid-cols-3 gap-1.5 sm:gap-2.5">
        {STATS.map((s) => (
          <div
            key={s.label}
            className="flex flex-col items-center justify-center rounded-2xl bg-base-100 py-8 text-center sm:py-12 lg:py-0"
          >
            <span className="text-2xl/7 font-bold tracking-tight text-base-900 sm:text-3xl/9 lg:text-4xl">
              {s.value}
            </span>
            <span className="text-base font-semibold text-base-600 sm:text-lg">{s.label}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

// ─── Under the hood ──────────────────────────────────────────────────────────

const STACK = [
  {
    icon: CubeIcon,
    title: 'Move package',
    body: 'Agency, Permit and pluggable adapters. The on-chain source of truth, open and auditable.',
    tag: 'contracts/sigil',
  },
  {
    icon: CodeIcon,
    title: 'TypeScript SDK',
    body: 'Typed PTB builders and event matchers. Pure functions, no I/O, used by the app and your agents.',
    tag: '@sigil/sdk',
  },
  {
    icon: StackIcon,
    title: 'Canvas UI',
    body: 'Next.js orchestration surface. Drag, wire and publish your whole agent fleet in one signature.',
    tag: '@sigil/web',
  },
];

function UnderTheHood() {
  return (
    <section className="mx-auto mt-24 w-full max-w-275 px-5 md:mt-32">
      <div className="w-full rounded-3xl bg-base-950 px-5 py-12 md:rounded-4xl md:px-9 md:py-16">
        <div className="max-w-2xl">
          <h2 className="text-2xl/7 font-semibold tracking-tight text-base-50 sm:text-3xl/9">
            Under the hood (Work in Progress)
          </h2>
          <p className="mt-2 text-balance text-base/6 font-medium text-base-400 sm:text-lg/7">
            Three layers, one mental model. Built on Sui Move for speed, safety and composability.
          </p>
        </div>
        <div className="mt-8 grid gap-2.5 lg:grid-cols-3">
          {STACK.map((c) => (
            <div key={c.title} className="flex flex-col rounded-2xl bg-base-900 p-6">
              <c.icon className="size-7 text-primary-500" />
              <h3 className="mt-6 text-xl/6 font-semibold tracking-tight text-base-50">
                {c.title}
              </h3>
              <p className="mt-2 flex-1 text-balance text-base/6 font-medium text-base-400">
                {c.body}
              </p>
              <span className="mt-4 inline-block rounded-md bg-base-50/5 px-2 py-1 font-mono text-xs text-primary-400">
                {c.tag}
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ─── FAQ (native <details>, no client JS) ────────────────────────────────────

const FAQ = [
  {
    q: 'What is Sigilla Web Platform?',
    a: 'A visual orchestration platform for on-chain AI agents on Sui. You compose agents on a canvas, and the wallet object itself enforces what each one is allowed to do.',
  },
  {
    q: 'How are permissions enforced?',
    a: "Every agent action takes a PermitCap and runs through a Move policy object. The Sui VM checks the rules on-chain, anything outside the mandate aborts before it settles. There's no off-chain trust.",
  },
  {
    q: 'What can an agent actually do?',
    a: 'Whatever its adapters allow: scoped coin withdrawals, Deepbook swaps, and order-book trading today, each with its own caps, time windows and expiry. More adapters are pluggable.',
  },
  {
    q: 'Do I deploy everything separately?',
    a: 'No. The canvas walks your graph and builds a single PTB that creates the agency, permits and adapters atomically.',
  },
  {
    q: 'Is it live?',
    a: `Yes on Testnet, but Sigilla is still under heavy work, expect that some functionality may break.`,
  },
];

function FaqSection() {
  return (
    <section className="mx-auto mt-24 grid w-full max-w-[1064px] gap-10 px-5 pb-24 md:mt-32 md:pb-32 lg:grid-cols-3">
      <div>
        <h2 className="text-balance text-2xl/7 font-semibold tracking-tight text-base-900 sm:text-3xl/9">
          Common questions
        </h2>
        <p className="mt-2 text-balance text-base/6 font-medium text-base-500 sm:text-lg/7">
          Everything you need to know before you launch your first agent.
        </p>
        <Button href="/app/agencies" size="md" variant="outline" className="mt-5">
          Open the canvas
        </Button>
      </div>
      <div className="col-span-1 border-y border-base-200 lg:col-span-2">
        {FAQ.map((item) => (
          <details key={item.q} className="group border-b border-base-200 last:border-b-0">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 text-left">
              <span className="text-lg/6 font-semibold tracking-tight text-base-900 sm:text-xl/7">
                {item.q}
              </span>
              <span className="relative flex size-5 shrink-0 items-center justify-center text-base-400">
                <span className="absolute h-0.5 w-3.5 rounded-full bg-current" />
                <span className="absolute h-3.5 w-0.5 rounded-full bg-current transition-transform duration-200 group-open:rotate-90 group-open:opacity-0" />
              </span>
            </summary>
            <p className="pb-5 pr-10 text-base/6 font-medium text-base-500">{item.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

// ─── Footer ───────────────────────────────────────────────────────────────────

function Footer() {
  return (
    <footer className="bg-base-950 px-6 py-14 sm:py-20">
      <div className="mx-auto flex w-full max-w-266 flex-col items-center justify-between gap-8 sm:flex-row sm:gap-0">
        <div className="order-2 flex items-center gap-2 text-sm text-base-400 sm:order-0">
          <SealCheckIcon className="size-7 text-primary-500" weight="fill" />
          Enforced in Move, not in middleware.
        </div>
        <div className="order-1 flex items-center gap-2.5 sm:order-none">
          <Image
            alt="Sigil"
            src={logo}
            placeholder="blur"
            sizes="36px"
            className="size-7 object-contain"
          />
          <span className="text-lg font-bold tracking-tight text-base-50">Sigilla</span>
        </div>
        <div className="order-3 flex items-center gap-5 text-sm font-semibold text-base-400 sm:order-0">
          <span>Built on Sui</span>
          <span className="capitalize">{network}</span>
        </div>
      </div>
    </footer>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col bg-base-50">
      <LandingNav />
      <main className="flex flex-1 flex-col">
        <Hero />
        <section className="mx-auto mt-24 w-full max-w-266 space-y-5 px-5 md:mt-32 lg:space-y-24">
          <AgencyFeature />
          <PermitAndAgent />
          <CanvasFeature />
        </section>
        <TrustStrip />
        <UnderTheHood />
        <FaqSection />
      </main>
      <Footer />
    </div>
  );
}
