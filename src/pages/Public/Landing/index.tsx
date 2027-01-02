import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  Bell,
  Calendar,
  Check,
  ChevronDown,
  ChevronRight,
  CircleCheck,
  FileText,
  Home,
  Info,
  Layers,
  Menu,
  PlayCircle,
  Settings,
  Shield,
  ShieldCheck,
  Sparkles,
  TriangleAlert,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { useDropdown } from '@/hooks/useDropdown';
import { ROUTES } from '@/constants';

const NAV_LINKS = [
  { label: 'Product', href: '#features', hasMenu: false },
  { label: 'Solutions', href: '#metrics', hasMenu: false },
  { label: 'Pricing', href: '#pricing', hasMenu: false },
  { label: 'Resources', href: ROUTES.STATUS, hasMenu: false, isRoute: true },
];

const STATS = [
  { icon: Layers, value: '10,000+', label: 'APIs Monitored' },
  { icon: Shield, value: '99.99%', label: 'Detection Accuracy' },
  { icon: Zap, value: '< 200 ms', label: 'Alert Latency' },
  { icon: Users, value: '500+', label: 'Engineering Teams' },
];

const FEATURES = [
  {
    icon: Layers,
    title: 'API Discovery',
    description:
      'Automatically find and inventory all your APIs across environments.',
    to: ROUTES.SIGNUP,
  },
  {
    icon: Shield,
    title: 'Threat Detection',
    description: 'Detect attacks, abuse, and anomalies in real time.',
    to: ROUTES.SIGNUP,
  },
  {
    icon: FileText,
    title: 'Compliance Monitoring',
    description:
      'Stay compliant with industry standards (OWASP, ISO, PCI, etc.).',
    to: ROUTES.SIGNUP,
  },
  {
    icon: Sparkles,
    title: 'AI-Powered Insights',
    description:
      'Get instant, actionable analysis and remediation suggestions.',
    to: ROUTES.SIGNUP,
  },
];

export default function Landing() {
  const {
    open: mobileOpen,
    setOpen: setMobileOpen,
    ref,
    triggerRef,
  } = useDropdown();

  return (
    <div
      className="min-h-screen overflow-x-clip font-sans text-[#11152c] antialiased"
      style={{
        colorScheme: 'light',
        fontFamily:
          '"Inter Variable", "Inter", system-ui, -apple-system, sans-serif',
        background:
          'radial-gradient(55% 60% at 12% 10%, #ffffff 0%, #f5f6ff 48%, #edeefe 100%)',
      }}
    >
      {/* Ambient soft purple glows matching reference */}
      <div
        className="pointer-events-none fixed inset-0 overflow-hidden"
        aria-hidden="true"
      >
        <div className="absolute -bottom-24 -left-24 h-[34rem] w-[34rem] rounded-full bg-[#dfd3ff]/55 blur-3xl" />
        <div className="absolute -right-28 top-6 h-[34rem] w-[34rem] rounded-full bg-[#e6dcff]/60 blur-3xl" />
        <div className="absolute bottom-6 right-1/3 h-64 w-64 rounded-full bg-[#d8ccff]/45 blur-3xl" />
      </div>

      {/* Navbar */}
      <header className="relative z-20 mx-auto flex h-[84px] max-w-[1360px] items-center justify-between px-6 sm:px-10 lg:px-14">
        <Link
          to={ROUTES.LANDING}
          className="flex items-center gap-3 no-underline hover:no-underline"
        >
          <img
            src="/sentinel.svg"
            alt=""
            width={42}
            height={42}
            className="shrink-0 rounded-[12px] shadow-[0_8px_20px_rgba(84,36,234,0.28)]"
          />
          <span className="flex flex-col leading-[1.15]">
            <span className="text-[20px] font-bold tracking-[-0.025em] text-[#11152c]">
              API Sentinel
            </span>
            <span className="text-[11.5px] font-medium text-[#505575]">
              API Security &amp; Monitoring
            </span>
          </span>
        </Link>

        {/* Center nav */}
        <nav
          aria-label="Landing navigation"
          className="hidden items-center gap-9 md:flex"
        >
          {NAV_LINKS.map((item) =>
            item.isRoute ? (
              <Link
                key={item.label}
                to={item.href}
                className="inline-flex items-center gap-1.5 text-[15px] font-medium text-[#1c2038] no-underline transition-colors hover:text-[#7545ef] hover:no-underline"
              >
                {item.label}
                {item.hasMenu && (
                  <ChevronDown className="h-3.5 w-3.5 text-[#505575]" />
                )}
              </Link>
            ) : (
              <a
                key={item.label}
                href={item.href}
                className="inline-flex items-center gap-1.5 text-[15px] font-medium text-[#1c2038] no-underline transition-colors hover:text-[#7545ef] hover:no-underline"
              >
                {item.label}
                {item.hasMenu && (
                  <ChevronDown className="h-3.5 w-3.5 text-[#505575]" />
                )}
              </a>
            )
          )}
        </nav>

        {/* Right actions */}
        <div className="hidden items-center gap-3 md:flex">
          <Link
            to={ROUTES.LOGIN}
            className="inline-flex h-[44px] items-center justify-center rounded-xl border border-[#d9ddf0] bg-[#f8f8fc] px-6 text-[14.5px] font-semibold text-[#11152c] no-underline shadow-[0_2px_6px_rgba(17,21,44,0.04)] transition hover:border-[#7545ef]/40 hover:text-[#7545ef] hover:no-underline"
          >
            Log in
          </Link>
          <Link
            to={ROUTES.SIGNUP}
            className="inline-flex h-[44px] items-center justify-center gap-2 rounded-xl bg-[linear-gradient(135deg,#8b5cf6_0%,#7545ef_48%,#5424ea_100%)] px-6 text-[14.5px] font-semibold text-white no-underline shadow-[0_10px_24px_rgba(117,69,239,0.34)] transition hover:brightness-105 hover:no-underline"
          >
            Get Started
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {/* Mobile menu button */}
        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#d8dcf0] bg-white text-[#11152c] md:hidden"
          ref={triggerRef}
          aria-label="Toggle menu"
          aria-expanded={mobileOpen}
        >
          {mobileOpen ? (
            <X className="h-5 w-5" />
          ) : (
            <Menu className="h-5 w-5" />
          )}
        </button>
      </header>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div
          ref={ref}
          className="relative z-20 mx-6 mb-4 rounded-2xl border border-[#dce0f2] bg-[#f8f8fc] p-4 shadow-lg md:hidden"
        >
          <div className="flex flex-col gap-3">
            {NAV_LINKS.map((item) =>
              item.isRoute ? (
                <Link
                  key={item.label}
                  to={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="text-[15px] font-medium text-[#11152c] no-underline"
                >
                  {item.label}
                </Link>
              ) : (
                <a
                  key={item.label}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="text-[15px] font-medium text-[#11152c] no-underline"
                >
                  {item.label}
                </a>
              )
            )}
            <div className="mt-2 flex gap-2 border-t border-[#e0e3f4] pt-3">
              <Link
                to={ROUTES.LOGIN}
                className="flex-1 rounded-xl border border-[#d8dcf0] bg-white py-2.5 text-center text-[14px] font-semibold text-[#11152c] no-underline"
              >
                Log in
              </Link>
              <Link
                to={ROUTES.SIGNUP}
                className="flex-1 rounded-xl bg-[linear-gradient(135deg,#8b5cf6_0%,#5424ea_100%)] py-2.5 text-center text-[14px] font-semibold text-white no-underline"
              >
                Get Started
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="relative z-10 mx-auto max-w-[1360px] px-6 pb-16 pt-8 sm:px-10 lg:px-14 lg:pb-20 lg:pt-12">
        <section className="grid grid-cols-1 items-center gap-12 lg:grid-cols-[minmax(0,0.86fr)_minmax(0,1.14fr)] lg:gap-12">
          {/* Left Hero Copy */}
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-[#dfd8fb] bg-[#ebe6ff] px-4 py-1.5 text-[13.5px] font-semibold text-[#3f3780]">
              <ShieldCheck className="h-4 w-4 text-[#7545ef]" />
              <span>API Security Platform</span>
            </div>

            <h1 className="mt-6 text-[40px] font-extrabold leading-[1.09] tracking-[-0.035em] text-[#11152c] sm:text-[48px] xl:text-[54px]">
              Discover, Monitor, and
              <br className="hidden sm:inline" />{' '}
              <span className="text-[#7545ef]">Protect</span> Your APIs
            </h1>

            <p className="mt-5 max-w-[490px] text-[16px] leading-[1.6] text-[#505575] sm:text-[18px]">
              Gain complete visibility into your APIs, detect threats in real
              time, ensure compliance, and keep your services reliable with an
              AI-powered monitoring platform.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                to={ROUTES.SIGNUP}
                className="inline-flex h-[54px] items-center justify-center gap-2.5 rounded-2xl bg-[linear-gradient(135deg,#8b5cf6_0%,#7545ef_48%,#5424ea_100%)] px-8 text-[15.5px] font-semibold text-white no-underline shadow-[0_12px_28px_rgba(117,69,239,0.34)] transition hover:-translate-y-0.5 hover:brightness-105 hover:no-underline"
              >
                Get Started
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to={ROUTES.STATUS}
                className="inline-flex h-[54px] items-center justify-center gap-2.5 rounded-2xl border border-[#dce0f2] bg-white px-7 text-[15.5px] font-semibold text-[#11152c] no-underline shadow-[0_4px_14px_rgba(17,21,44,0.06)] transition hover:border-[#7545ef]/40 hover:text-[#7545ef] hover:no-underline"
              >
                <PlayCircle className="h-5 w-5 text-[#7545ef]" />
                View Demo
              </Link>
            </div>

            <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-2.5 text-[13.5px] font-medium text-[#505575]">
              {[
                'No credit card required',
                'Quick setup (2 min)',
                'Start for free',
              ].map((item) => (
                <span key={item} className="inline-flex items-center gap-1.5">
                  <Check className="h-4 w-4 text-[#7545ef]" strokeWidth={2.5} />
                  {item}
                </span>
              ))}
            </div>
          </div>

          {/* Right Dashboard Preview Mockup */}
          <div className="relative" aria-label="API Sentinel dashboard preview">
            {/* Soft decorative purple circle behind bottom-left corner */}
            <div
              aria-hidden="true"
              className="absolute -bottom-10 -left-12 h-48 w-48 rounded-full bg-[#cbbdff]/60"
            />

            <div className="relative overflow-hidden rounded-[22px] border border-white bg-[#f8f8fc] shadow-[0_30px_76px_-18px_rgba(64,45,140,0.24)]">
              {/* Top Brand Bar */}
              <div className="flex items-center gap-2.5 border-b border-[#eceff9] bg-white px-4 py-3">
                <img
                  src="/sentinel.svg"
                  alt=""
                  width={26}
                  height={26}
                  className="rounded-[8px]"
                />
                <span className="text-[13.5px] font-bold tracking-[-0.015em] text-[#11152c]">
                  API Sentinel
                </span>
              </div>

              <div className="flex">
                {/* Mini Left Sidebar */}
                <div className="hidden w-[54px] shrink-0 flex-col items-center gap-3.5 border-r border-[#eceff9] bg-white py-4 sm:flex">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#ede9fe] text-[#7545ef]">
                    <Home className="h-[17px] w-[17px]" />
                  </span>
                  <Layers className="h-[17px] w-[17px] text-[#666c8e]" />
                  <Shield className="h-[17px] w-[17px] text-[#666c8e]" />
                  <Activity className="h-[17px] w-[17px] text-[#666c8e]" />
                  <Bell className="h-[17px] w-[17px] text-[#666c8e]" />
                  <Settings className="h-[17px] w-[17px] text-[#666c8e]" />
                </div>

                {/* Dashboard Inner Area */}
                <div className="min-w-0 flex-1 bg-[#f8f8fc] p-4 sm:p-5">
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-[18px] font-bold leading-tight tracking-tight text-[#11152c]">
                        Dashboard
                      </div>
                      <div className="mt-0.5 text-[11px] text-[#505575]">
                        Real-time health, security, and performance of your APIs
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#e0e3f4] bg-white px-2.5 py-1.5 text-[11px] font-medium text-[#505575] shadow-[0_1px_2px_rgba(17,21,44,0.03)]">
                        <Calendar className="h-3.5 w-3.5 text-[#505575]" />
                        Last 24 Hours
                        <ChevronDown className="h-3 w-3 opacity-70" />
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[linear-gradient(135deg,#8b5cf6,#5424ea)] text-[10.5px] font-bold text-white shadow-sm">
                          AG
                        </span>
                        <ChevronDown className="h-3 w-3 text-[#505575]" />
                      </span>
                    </div>
                  </div>

                  {/* 4 KPI Cards */}
                  <div className="grid grid-cols-2 gap-2.5 xl:grid-cols-4">
                    <div className="rounded-xl border border-[#eaedf7] bg-white p-3 shadow-[0_2px_8px_rgba(17,21,44,0.03)]">
                      <div className="flex items-center gap-2">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#e6f9ed] text-[#16a34a]">
                          <Activity className="h-4 w-4" />
                        </span>
                        <div className="min-w-0">
                          <div className="text-[10px] font-medium text-[#505575]">
                            Total APIs
                          </div>
                          <div className="text-[17px] font-bold leading-tight text-[#11152c]">
                            24
                          </div>
                        </div>
                      </div>
                      <div className="mt-1.5 text-[10px] font-semibold text-[#16a34a]">
                        ↑ +4 this week
                      </div>
                    </div>

                    <div className="rounded-xl border border-[#eaedf7] bg-white p-3 shadow-[0_2px_8px_rgba(17,21,44,0.03)]">
                      <div className="flex items-center gap-2">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#e6f9ed] text-[#16a34a]">
                          <CircleCheck className="h-4 w-4" />
                        </span>
                        <div className="min-w-0">
                          <div className="text-[10px] font-medium text-[#505575]">
                            Healthy
                          </div>
                          <div className="text-[17px] font-bold leading-tight text-[#11152c]">
                            21
                          </div>
                        </div>
                      </div>
                      <div className="mt-1.5 text-[10px] font-semibold text-[#16a34a]">
                        99.2% uptime
                      </div>
                    </div>

                    <div className="rounded-xl border border-[#eaedf7] bg-white p-3 shadow-[0_2px_8px_rgba(17,21,44,0.03)]">
                      <div className="flex items-center gap-2">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#fee8e8] text-[#ef4444]">
                          <TriangleAlert className="h-4 w-4" />
                        </span>
                        <div className="min-w-0">
                          <div className="text-[10px] font-medium text-[#505575]">
                            Threats
                          </div>
                          <div className="text-[17px] font-bold leading-tight text-[#11152c]">
                            3
                          </div>
                        </div>
                      </div>
                      <div className="mt-1.5 text-[10px] font-semibold text-[#ef4444]">
                        ↓ -40%
                      </div>
                    </div>

                    <div className="rounded-xl border border-[#eaedf7] bg-white p-3 shadow-[0_2px_8px_rgba(17,21,44,0.03)]">
                      <div className="flex items-center gap-2">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#efeaff] text-[#7545ef]">
                          <Zap className="h-4 w-4" />
                        </span>
                        <div className="min-w-0">
                          <div className="text-[10px] font-medium text-[#505575]">
                            Avg. Response
                          </div>
                          <div className="text-[17px] font-bold leading-tight text-[#11152c]">
                            245 ms
                          </div>
                        </div>
                      </div>
                      <div className="mt-1.5 text-[10px] font-semibold text-[#16a34a]">
                        ↓ -18%
                      </div>
                    </div>
                  </div>

                  {/* Lower row: Chart + Status/Threats */}
                  <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
                    {/* API Traffic Chart */}
                    <div className="relative rounded-xl border border-[#eaedf7] bg-white p-3.5 shadow-[0_2px_8px_rgba(17,21,44,0.02)]">
                      <div className="flex items-center gap-1.5 text-[12px] font-bold text-[#11152c]">
                        API Traffic
                        <Info className="h-3 w-3 text-[#94a3b8]" />
                      </div>

                      {/* Tooltip */}
                      <div className="pointer-events-none absolute right-8 top-9 rounded-lg border border-[#e6e9f5] bg-white px-2.5 py-1.5 shadow-[0_8px_20px_rgba(17,21,44,0.09)]">
                        <div className="text-[11px] font-bold text-[#11152c]">
                          32,418 req
                        </div>
                        <div className="text-[9px] text-[#505575]">6:00 PM</div>
                      </div>

                      <div className="mt-5 flex gap-2">
                        <div className="flex flex-col justify-between pb-4 text-[9px] text-[#666c8e]">
                          <span>40K</span>
                          <span>30K</span>
                          <span>20K</span>
                          <span>10K</span>
                          <span>0</span>
                        </div>
                        <div className="min-w-0 flex-1">
                          <svg
                            viewBox="0 0 280 130"
                            className="h-[136px] w-full overflow-visible"
                            role="img"
                            aria-label="API traffic trend chart"
                          >
                            <defs>
                              <linearGradient
                                id="trafficFillRef"
                                x1="0"
                                y1="0"
                                x2="0"
                                y2="1"
                              >
                                <stop
                                  offset="0%"
                                  stopColor="#7545EF"
                                  stopOpacity="0.3"
                                />
                                <stop
                                  offset="100%"
                                  stopColor="#7545EF"
                                  stopOpacity="0.03"
                                />
                              </linearGradient>
                            </defs>
                            {[10, 40, 70, 100, 125].map((y) => (
                              <line
                                key={y}
                                x1="0"
                                y1={y}
                                x2="280"
                                y2={y}
                                stroke="#eef0fa"
                                strokeWidth="1"
                              />
                            ))}
                            <path
                              d="M0 78 C25 75, 42 54, 68 58 C95 62, 118 46, 145 50 C172 54, 195 36, 212 37 C235 38, 255 24, 280 30 L280 125 L0 125 Z"
                              fill="url(#trafficFillRef)"
                            />
                            <path
                              d="M0 78 C25 75, 42 54, 68 58 C95 62, 118 46, 145 50 C172 54, 195 36, 212 37 C235 38, 255 24, 280 30"
                              fill="none"
                              stroke="#7545EF"
                              strokeWidth="2.5"
                              strokeLinecap="round"
                            />
                            <circle
                              cx="212"
                              cy="37"
                              r="5"
                              fill="#7545EF"
                              stroke="#ffffff"
                              strokeWidth="2.2"
                            />
                          </svg>
                          <div className="mt-1 flex justify-between text-[8px] text-[#666c8e]">
                            <span>12 AM</span>
                            <span>3 AM</span>
                            <span>6 AM</span>
                            <span>9 AM</span>
                            <span>12 PM</span>
                            <span>3 PM</span>
                            <span>6 PM</span>
                            <span>9 PM</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Right Column: API Status + Recent Threats */}
                    <div className="flex flex-col gap-3">
                      <div className="rounded-xl border border-[#eaedf7] bg-white p-3.5 shadow-[0_2px_8px_rgba(17,21,44,0.02)]">
                        <div className="mb-2.5 text-[12px] font-bold text-[#11152c]">
                          API Status
                        </div>
                        <div className="flex items-center gap-3.5">
                          <div className="relative h-[68px] w-[68px] shrink-0">
                            <svg
                              viewBox="0 0 64 64"
                              className="h-full w-full -rotate-90"
                            >
                              <circle
                                cx="32"
                                cy="32"
                                r="24"
                                fill="none"
                                stroke="#EEF0FA"
                                strokeWidth="8.5"
                              />
                              <circle
                                cx="32"
                                cy="32"
                                r="24"
                                fill="none"
                                stroke="#7545EF"
                                strokeWidth="8.5"
                                strokeDasharray="106 151"
                                strokeLinecap="round"
                              />
                              <circle
                                cx="32"
                                cy="32"
                                r="24"
                                fill="none"
                                stroke="#22C55E"
                                strokeWidth="8.5"
                                strokeDasharray="24 151"
                                strokeDashoffset="-108"
                              />
                              <circle
                                cx="32"
                                cy="32"
                                r="24"
                                fill="none"
                                stroke="#F87171"
                                strokeWidth="8.5"
                                strokeDasharray="16 151"
                                strokeDashoffset="-134"
                              />
                            </svg>
                            <div className="absolute inset-0 flex flex-col items-center justify-center leading-none">
                              <span className="text-[13px] font-bold text-[#11152c]">
                                24
                              </span>
                              <span className="text-[8.5px] text-[#505575]">
                                APIs
                              </span>
                            </div>
                          </div>
                          <div className="flex-1 space-y-1.5 text-[10.5px]">
                            <div className="flex items-center justify-between">
                              <span className="inline-flex items-center gap-1.5 text-[#505575]">
                                <span className="h-1.5 w-1.5 rounded-full bg-[#16a34a]" />
                                Healthy
                              </span>
                              <strong className="text-[#11152c]">21</strong>
                            </div>
                            <div className="flex items-center justify-between">
                              <span className="inline-flex items-center gap-1.5 text-[#505575]">
                                <span className="h-1.5 w-1.5 rounded-full bg-[#ef4444]" />
                                Issues
                              </span>
                              <strong className="text-[#11152c]">3</strong>
                            </div>
                            <div className="flex items-center justify-between">
                              <span className="inline-flex items-center gap-1.5 text-[#505575]">
                                <span className="h-1.5 w-1.5 rounded-full bg-[#cbd0e4]" />
                                Paused
                              </span>
                              <strong className="text-[#11152c]">0</strong>
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="rounded-xl border border-[#eaedf7] bg-white p-3.5 shadow-[0_2px_8px_rgba(17,21,44,0.02)]">
                        <div className="mb-2 flex items-center justify-between">
                          <span className="text-[12px] font-bold text-[#11152c]">
                            Recent Threats
                          </span>
                          <Link
                            to={ROUTES.LOGIN}
                            className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-[#7545ef] no-underline hover:no-underline"
                          >
                            View All
                            <ArrowRight className="h-2.5 w-2.5" />
                          </Link>
                        </div>
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between rounded-lg border border-[#f2f4fb] bg-[#f8f8fc] px-2.5 py-2">
                            <div className="flex min-w-0 items-center gap-2">
                              <TriangleAlert className="h-3.5 w-3.5 shrink-0 text-[#ef4444]" />
                              <div className="min-w-0">
                                <div className="truncate text-[10.5px] font-semibold text-[#11152c]">
                                  Suspicious traffic spike
                                </div>
                                <div className="text-[9px] text-[#666c8e]">
                                  2 min ago
                                </div>
                              </div>
                            </div>
                            <span className="shrink-0 rounded-full bg-[#fee2e2] px-2 py-0.5 text-[9px] font-semibold text-[#dc2626]">
                              High
                            </span>
                          </div>
                          <div className="flex items-center justify-between rounded-lg border border-[#f2f4fb] bg-[#f8f8fc] px-2.5 py-2">
                            <div className="flex min-w-0 items-center gap-2">
                              <TriangleAlert className="h-3.5 w-3.5 shrink-0 text-[#f59e0b]" />
                              <div className="min-w-0">
                                <div className="truncate text-[10.5px] font-semibold text-[#11152c]">
                                  Invalid token attempts
                                </div>
                                <div className="text-[9px] text-[#666c8e]">
                                  8 min ago
                                </div>
                              </div>
                            </div>
                            <span className="shrink-0 rounded-full bg-[#fef3c7] px-2 py-0.5 text-[9px] font-semibold text-[#b45309]">
                              Medium
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Stats Strip */}
        <section
          id="metrics"
          className="mt-16 grid grid-cols-2 gap-6 py-4 md:grid-cols-4 md:gap-0 md:divide-x md:divide-[#d7dcef]"
        >
          {STATS.map(({ icon: Icon, value, label }) => (
            <div
              key={label}
              className="flex items-center justify-center gap-3.5 px-4"
            >
              <Icon
                className="h-8 w-8 shrink-0 text-[#7545ef]"
                strokeWidth={1.7}
              />
              <div>
                <div className="text-[22px] font-extrabold leading-tight tracking-[-0.02em] text-[#11152c] sm:text-[26px]">
                  {value}
                </div>
                <div className="text-[13px] font-medium text-[#505575]">
                  {label}
                </div>
              </div>
            </div>
          ))}
        </section>

        {/* Feature Cards Grid */}
        <section
          id="features"
          className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4"
        >
          {FEATURES.map(({ icon: Icon, title, description, to }) => (
            <Link
              key={title}
              to={to}
              className="group relative flex flex-col rounded-[20px] border border-white bg-[#f8f8fc]/95 p-6 no-underline shadow-[0_10px_30px_-14px_rgba(84,36,234,0.14)] transition duration-200 hover:-translate-y-1 hover:border-[#d3c8fa] hover:no-underline hover:shadow-[0_20px_40px_-14px_rgba(84,36,234,0.22)]"
            >
              <div className="flex items-center justify-between">
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#ece7ff] text-[#7545ef]">
                  <Icon className="h-5 w-5" strokeWidth={1.9} />
                </span>
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#ece7ff] text-[#7545ef] transition group-hover:bg-[#7545ef] group-hover:text-white">
                  <ChevronRight className="h-4 w-4" />
                </span>
              </div>
              <h2 className="mt-5 text-[18px] font-bold tracking-[-0.02em] text-[#11152c]">
                {title}
              </h2>
              <p className="mt-2 text-[14px] leading-[1.55] text-[#505575]">
                {description}
              </p>
            </Link>
          ))}
        </section>
      </main>
    </div>
  );
}
