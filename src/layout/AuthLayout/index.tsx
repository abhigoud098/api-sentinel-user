import { Navigate, Outlet, Link, useLocation } from 'react-router-dom';
import {
  Activity,
  Bell,
  CircleCheck,
  LayoutDashboard,
  Settings,
  Shield,
  ShieldCheck,
  Sparkles,
  TriangleAlert,
  Zap,
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { ROUTES } from '@/constants';

function RegisterLeftIllustration() {
  return (
    <section className="flex flex-col justify-between bg-[linear-gradient(160deg,#f8f7ff_0%,#f1effe_60%,#ece8ff_100%)] p-8 sm:p-10 lg:p-11">
      <div>
        <Link
          to={ROUTES.LANDING}
          className="inline-flex items-center gap-3 no-underline hover:no-underline"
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
              API Monitoring Platform
            </span>
          </span>
        </Link>

        <h1 className="mt-10 text-[30px] font-extrabold leading-[1.14] tracking-[-0.03em] text-[#11152c] sm:text-[34px]">
          Secure, Monitor, and
          <br />
          Keep Your APIs Reliable
        </h1>

        <p className="mt-4 max-w-[390px] text-[15px] leading-[1.6] text-[#505575]">
          Real-time monitoring, instant alerts, and AI-powered insights to keep
          your APIs secure, healthy, and always online.
        </p>
      </div>

      {/* Exact tilted skeleton dashboard card matching reference */}
      <div className="relative mt-6 flex flex-1 items-end px-1 pb-2" aria-hidden="true">
        <div className="absolute -bottom-2 -left-4 h-40 w-40 rounded-full bg-[#d3c8ff]/50 blur-xl" />
        <div className="absolute right-0 top-4 h-32 w-32 rounded-full bg-[#cbbdff]/55 blur-xl" />

        <div className="relative mx-auto flex min-h-[290px] w-full max-w-[420px] rotate-[1.8deg] flex-col justify-between rounded-[22px] border border-white/95 bg-[#f7f7fd] p-4 shadow-[0_28px_56px_-16px_rgba(84,36,234,0.22)]">
          {/* Floating Purple Shield Badge on top-right */}
          <div className="absolute -right-5 -top-7 z-20 flex h-16 w-16 rotate-[3deg] items-center justify-center rounded-2xl bg-[linear-gradient(135deg,#9d73ff_0%,#6b38f5_55%,#5424ea_100%)] text-white shadow-[0_14px_28px_rgba(84,36,234,0.38)] ring-4 ring-white/80">
            <ShieldCheck className="h-8 w-8" strokeWidth={2} />
          </div>

          <div className="flex flex-1 gap-3.5">
            {/* Mini vertical icon rail */}
            <div className="flex w-10 shrink-0 flex-col items-center gap-5 rounded-xl bg-white/80 py-4 shadow-[inset_0_0_0_1px_rgba(224,227,244,0.7)]">
              <img
                src="/sentinel.svg"
                alt=""
                width={24}
                height={24}
                className="rounded-[7px]"
              />
              <span className="h-3.5 w-3.5 rounded-[4px] bg-[#cfd4ea]" />
              <span className="h-3.5 w-3.5 rounded-[4px] bg-[#cfd4ea]" />
              <span className="h-3.5 w-3.5 rounded-[4px] bg-[#cfd4ea]" />
            </div>

            {/* Inner skeleton dashboard grid */}
            <div className="flex min-w-0 flex-1 flex-col justify-between gap-3.5">
              {/* Top 3 mini cards */}
              <div className="grid grid-cols-3 gap-2.5">
                <div className="rounded-xl border border-[#eceff9] bg-white px-2.5 py-3 shadow-[0_2px_6px_rgba(17,21,44,0.03)]">
                  <div className="flex items-center gap-2">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#dcfce7] text-[#16a34a]">
                      <CircleCheck className="h-3.5 w-3.5" />
                    </span>
                    <div className="space-y-1.5">
                      <span className="block h-1.5 w-9 rounded-full bg-[#bfc5de]" />
                      <span className="block h-1.5 w-6 rounded-full bg-[#e2e5f3]" />
                    </div>
                  </div>
                </div>

                <div className="rounded-xl border border-[#eceff9] bg-white px-2.5 py-3 shadow-[0_2px_6px_rgba(17,21,44,0.03)]">
                  <div className="flex items-center gap-2">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#fee2e2] text-[#ef4444]">
                      <TriangleAlert className="h-3.5 w-3.5" />
                    </span>
                    <div className="space-y-1.5">
                      <span className="block h-1.5 w-8 rounded-full bg-[#bfc5de]" />
                      <span className="block h-1.5 w-5 rounded-full bg-[#e2e5f3]" />
                    </div>
                  </div>
                </div>

                <div className="rounded-xl border border-[#eceff9] bg-white px-2.5 py-3 shadow-[0_2px_6px_rgba(17,21,44,0.03)]">
                  <div className="flex items-center gap-2">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#ede9fe] text-[#7545ef]">
                      <Zap className="h-3.5 w-3.5" />
                    </span>
                    <div className="space-y-1.5">
                      <span className="block h-1.5 w-7 rounded-full bg-[#bfc5de]" />
                      <span className="block h-1.5 w-4 rounded-full bg-[#e2e5f3]" />
                    </div>
                  </div>
                </div>
              </div>

              {/* Middle row: line chart + donut ring */}
              <div className="grid flex-1 grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)] gap-2.5">
                <div className="flex items-center rounded-xl border border-[#eceff9] bg-white p-3.5 shadow-[0_2px_6px_rgba(17,21,44,0.03)]">
                  <svg viewBox="0 0 160 80" className="h-[104px] w-full">
                    <defs>
                      <linearGradient id="regMiniWave" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#7545EF" stopOpacity="0.32" />
                        <stop offset="100%" stopColor="#7545EF" stopOpacity="0.03" />
                      </linearGradient>
                    </defs>
                    <path
                      d="M0 54 C20 50, 34 34, 56 38 C78 42, 94 26, 114 30 C132 34, 144 12, 160 16 L160 76 L0 76 Z"
                      fill="url(#regMiniWave)"
                    />
                    <path
                      d="M0 54 C20 50, 34 34, 56 38 C78 42, 94 26, 114 30 C132 34, 144 12, 160 16"
                      fill="none"
                      stroke="#7545EF"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                    />
                    <circle cx="114" cy="30" r="3" fill="#7545EF" />
                  </svg>
                </div>

                <div className="flex items-center justify-center gap-2.5 rounded-xl border border-[#eceff9] bg-white p-3.5 shadow-[0_2px_6px_rgba(17,21,44,0.03)]">
                  <svg viewBox="0 0 56 56" className="h-14 w-14 shrink-0 -rotate-90">
                    <circle
                      cx="28"
                      cy="28"
                      r="20"
                      fill="none"
                      stroke="#EDE9FE"
                      strokeWidth="7"
                    />
                    <circle
                      cx="28"
                      cy="28"
                      r="20"
                      fill="none"
                      stroke="#7545EF"
                      strokeWidth="7"
                      strokeDasharray="88 126"
                      strokeLinecap="round"
                    />
                  </svg>
                  <div className="space-y-2.5">
                    <span className="block h-1.5 w-8 rounded-full bg-[#c6cce2]" />
                    <span className="block h-1.5 w-5 rounded-full bg-[#e2e5f3]" />
                  </div>
                </div>
              </div>

              {/* Bottom 2 rows with green & red status pills */}
              <div className="space-y-2.5 rounded-xl border border-[#eceff9] bg-white p-3.5 shadow-[0_2px_6px_rgba(17,21,44,0.03)]">
                <div className="flex items-center justify-between gap-2">
                  <span className="h-2 w-20 rounded-full bg-[#d0d5ea]" />
                  <span className="inline-flex h-4 w-9 items-center justify-center rounded-full bg-[#bbf7d0]">
                    <span className="h-1 w-4 rounded-full bg-[#16a34a]" />
                  </span>
                  <span className="h-2 w-12 rounded-full bg-[#e6e9f5]" />
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="h-2 w-24 rounded-full bg-[#d0d5ea]" />
                  <span className="inline-flex h-4 w-9 items-center justify-center rounded-full bg-[#fecaca]">
                    <span className="h-1 w-4 rounded-full bg-[#ef4444]" />
                  </span>
                  <span className="h-2 w-10 rounded-full bg-[#e6e9f5]" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function DefaultLeftIllustration() {
  return (
    <section className="flex flex-col justify-between bg-[linear-gradient(160deg,#f8f7ff_0%,#f1effe_60%,#ece8ff_100%)] p-8 sm:p-10 lg:p-11">
      <div>
        <Link
          to={ROUTES.LANDING}
          className="inline-flex items-center gap-3 no-underline hover:no-underline"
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
              API Monitoring Platform
            </span>
          </span>
        </Link>

        <h1 className="mt-10 text-[30px] font-extrabold leading-[1.14] tracking-[-0.03em] text-[#11152c] sm:text-[34px]">
          Secure, Monitor and
          <br />
          Keep Your <span className="text-[#7545ef]">APIs Reliable</span>
        </h1>

        <p className="mt-3.5 max-w-[390px] text-[14.5px] leading-[1.58] text-[#505575]">
          Real-time monitoring, smart alerts and AI-powered incident insights
          for your APIs.
        </p>
      </div>

      {/* Tilted Floating Dashboard Illustration */}
      <div className="relative my-9 px-2" aria-hidden="true">
        <div className="absolute -left-3 bottom-2 h-24 w-36 rounded-full bg-[#cbbdff]/50 blur-lg" />
        <div className="absolute -right-2 top-0 h-28 w-28 rounded-full bg-[#c9b8ff]/50 blur-lg" />

        <div className="relative mx-auto max-w-[390px] -rotate-[2.5deg] rounded-[20px] border border-white bg-[#fbfbfe] shadow-[0_24px_50px_-16px_rgba(84,36,234,0.22)]">
          <div className="flex items-center justify-between border-b border-[#eceff9] px-3.5 py-2.5">
            <div className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#c7cbe0]" />
              <span className="h-2 w-2 rounded-full bg-[#c7cbe0]" />
              <span className="h-2 w-2 rounded-full bg-[#c7cbe0]" />
            </div>
            <div className="h-2 w-20 rounded-full bg-[#e3e6f6]" />
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#e6f9ed] px-2.5 py-0.5 text-[10px] font-semibold text-[#16a34a]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#16a34a]" />
              Healthy
            </span>
          </div>

          <div className="flex">
            <div className="flex w-11 shrink-0 flex-col items-center gap-3 border-r border-[#eceff9] bg-white/70 py-3.5">
              <LayoutDashboard className="h-3.5 w-3.5 text-[#787ea0]" />
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#ede9fe] text-[#7545ef]">
                <Activity className="h-3.5 w-3.5" />
              </span>
              <Bell className="h-3.5 w-3.5 text-[#787ea0]" />
              <Settings className="h-3.5 w-3.5 text-[#787ea0]" />
            </div>

            <div className="min-w-0 flex-1 p-3.5">
              <div className="rounded-xl bg-[#f4f3ff] p-2">
                <svg
                  viewBox="0 0 240 62"
                  className="h-[58px] w-full overflow-visible"
                >
                  <defs>
                    <linearGradient
                      id="authWaveFill"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop offset="0%" stopColor="#7545EF" stopOpacity="0.32" />
                      <stop
                        offset="100%"
                        stopColor="#7545EF"
                        stopOpacity="0.02"
                      />
                    </linearGradient>
                  </defs>
                  <path
                    d="M0 44 C26 42, 42 30, 68 33 C92 36, 114 20, 144 22 C170 24, 192 12, 240 16 L240 60 L0 60 Z"
                    fill="url(#authWaveFill)"
                  />
                  <path
                    d="M0 44 C26 42, 42 30, 68 33 C92 36, 114 20, 144 22 C170 24, 192 12, 240 16"
                    fill="none"
                    stroke="#7545EF"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                  />
                </svg>
              </div>

              <div className="mt-2.5 grid grid-cols-3 gap-2">
                <div className="rounded-xl border border-[#eaedf7] bg-white p-2 shadow-[0_2px_6px_rgba(17,21,44,0.03)]">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#e6f9ed] text-[#16a34a]">
                    <CircleCheck className="h-3 w-3" />
                  </span>
                  <div className="mt-1.5 text-[11px] font-bold text-[#11152c]">
                    99.96%
                  </div>
                  <div className="text-[8.5px] text-[#505575]">Uptime</div>
                </div>

                <div className="rounded-xl border border-[#eaedf7] bg-white p-2 shadow-[0_2px_6px_rgba(17,21,44,0.03)]">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#ede9fe] text-[#7545ef]">
                    <Zap className="h-3 w-3" />
                  </span>
                  <div className="mt-1.5 text-[11px] font-bold text-[#11152c]">
                    245 ms
                  </div>
                  <div className="text-[8.5px] text-[#505575]">
                    Avg. Response
                  </div>
                </div>

                <div className="rounded-xl border border-[#eaedf7] bg-white p-2 shadow-[0_2px_6px_rgba(17,21,44,0.03)]">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#fee2e2] text-[#ef4444]">
                    <TriangleAlert className="h-3 w-3" />
                  </span>
                  <div className="mt-1.5 text-[11px] font-bold text-[#11152c]">
                    0
                  </div>
                  <div className="text-[8.5px] text-[#505575]">Incidents</div>
                </div>
              </div>
            </div>
          </div>

          <div className="absolute -right-5 top-[42%] flex h-14 w-14 -translate-y-1/2 rotate-[4deg] items-center justify-center rounded-2xl bg-[linear-gradient(135deg,#9865ff_0%,#5424ea_100%)] text-white shadow-[0_14px_28px_rgba(84,36,234,0.4)] ring-4 ring-[#efeaff]">
            <Shield className="h-7 w-7" strokeWidth={2} />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-3 divide-x divide-[#dcdaf5] pt-2 text-center">
        <div className="flex flex-col items-center gap-1.5 px-2">
          <Activity className="h-5 w-5 text-[#7545ef]" strokeWidth={2} />
          <span className="text-[11.5px] font-semibold leading-tight text-[#1c2038]">
            Real-time
            <br />
            Monitoring
          </span>
        </div>
        <div className="flex flex-col items-center gap-1.5 px-2">
          <Sparkles className="h-5 w-5 text-[#7545ef]" strokeWidth={2} />
          <span className="text-[11.5px] font-semibold leading-tight text-[#1c2038]">
            AI-powered
            <br />
            Diagnostics
          </span>
        </div>
        <div className="flex flex-col items-center gap-1.5 px-2">
          <ShieldCheck className="h-5 w-5 text-[#7545ef]" strokeWidth={2} />
          <span className="text-[11.5px] font-semibold leading-tight text-[#1c2038]">
            Proactive
            <br />
            API Security
          </span>
        </div>
      </div>
    </section>
  );
}

export default function AuthLayout() {
  const { pathname } = useLocation();
  const { isAuthenticated, isLoading, userType } = useAuth();
  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#eef0fa] text-sm font-medium text-[#505575]">
        Checking session...
      </div>
    );
  }
  if (isAuthenticated) {
    return (
      <Navigate
        to={userType === 'admin' ? ROUTES.USERS : ROUTES.DASHBOARD}
        replace
      />
    );
  }

  const isSignup = pathname === ROUTES.SIGNUP;

  return (
    <div
      className="relative flex min-h-screen items-center justify-center overflow-x-clip px-4 py-8 sm:px-6 lg:px-10"
      style={{
        colorScheme: 'light',
        fontFamily:
          '"Inter Variable", "Inter", system-ui, -apple-system, sans-serif',
        background:
          'linear-gradient(135deg, #f3f3fe 0%, #eaecfa 50%, #e6e3fc 100%)',
      }}
    >
      <div
        className="pointer-events-none fixed inset-0 overflow-hidden"
        aria-hidden="true"
      >
        <div className="absolute -left-24 top-0 h-[28rem] w-[28rem] rounded-full bg-[#ded5ff]/45 blur-3xl" />
        <div className="absolute -bottom-24 right-0 h-[30rem] w-[30rem] rounded-full bg-[#d4c8ff]/50 blur-3xl" />
      </div>

      <div className="relative z-10 grid w-full max-w-[1060px] grid-cols-1 overflow-hidden rounded-[28px] border border-white/90 bg-[#f6f6fe]/90 shadow-[0_30px_80px_-20px_rgba(64,45,140,0.2)] backdrop-blur-sm lg:grid-cols-[minmax(0,1.02fr)_minmax(0,0.98fr)]">
        {isSignup ? <RegisterLeftIllustration /> : <DefaultLeftIllustration />}

        <section className="flex items-center justify-center rounded-[24px] bg-white p-7 sm:p-10 lg:m-2 lg:p-12 lg:shadow-[0_12px_36px_-18px_rgba(17,21,44,0.12)]">
          <div className="w-full max-w-[390px]">
            <Outlet />
          </div>
        </section>
      </div>
    </div>
  );
}
