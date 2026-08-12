import { useState, useEffect } from "react";
import { Head, Link, useForm } from "@inertiajs/react";
import {
  Wrench,
  Mail,
  Lock,
  Eye,
  EyeOff,
  Loader2,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  Boxes,
  ScanBarcode,
  Gauge,
  ArrowRight,
  Radio,
} from "lucide-react";

const CAPABILITIES = [
  { icon: ShieldCheck, label: "Role-based access control" },
  { icon: Boxes, label: "Live inventory across every rack" },
  { icon: ScanBarcode, label: "Point-of-sale, built for the counter" },
  { icon: Gauge, label: "Real-time sales & stock analytics" },
];

// Fixed-width sequence so the barcode renders identically every time,
// rather than a randomly generated placeholder pattern.
const BARCODE_WIDTHS = [3, 1, 2, 1, 4, 2, 1, 1, 2, 3, 1, 2, 2, 1, 4, 1, 1, 2, 3, 2, 1, 3, 1, 2, 2, 4, 1, 1, 2, 1, 3, 2];

function Barcode() {
  return (
    <div className="relative w-full h-10 overflow-hidden rounded-md bg-[#101214] border border-[#2f3436]">
      <div className="absolute inset-0 flex items-center gap-[2px] px-3">
        {BARCODE_WIDTHS.map((w, i) => (
          <span
            key={i}
            className={i % 5 === 0 ? "bg-[#e2a336]" : "bg-[#eae7e0]/60"}
            style={{ width: `${w * 2}px`, height: w > 2 ? "100%" : "65%" }}
          />
        ))}
      </div>
      <div className="absolute inset-x-0 top-0 h-[2px] bg-[#e2a336] shadow-[0_0_8px_1px_rgba(226,163,54,0.8)] animate-scan motion-reduce:hidden" />
    </div>
  );
}

export default function Login({ status, canResetPassword }) {
  const { data, setData, post, processing, errors, reset } = useForm({
    email: "",
    password: "",
    remember: false,
  });
  const [showPassword, setShowPassword] = useState(false);
  const [clock, setClock] = useState(() => new Date());

  useEffect(() => {
    const t = setInterval(() => setClock(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  const submit = (e) => {
    e.preventDefault();
    post(route("login"), {
      onFinish: () => reset("password"),
    });
  };

  const timeStr = clock.toLocaleTimeString("en-US", { hour12: false });

  return (
    <div className="min-h-screen w-full bg-[#121416] text-[#eae7e0] font-['Inter'] flex items-center justify-center p-4 sm:p-6">
      <Head title="Log in" />

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Oswald:wght@500;600;700&family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@500;700&display=swap');

        @keyframes scan-sweep {
          0%   { transform: translateY(-100%); opacity: 0; }
          8%   { opacity: 1; }
          50%  { transform: translateY(1900%); opacity: 1; }
          58%  { opacity: 0; }
          100% { transform: translateY(1900%); opacity: 0; }
        }
        .animate-scan { animation: scan-sweep 3.2s ease-in-out infinite; }
      `}</style>

      {/* Ambient shelf-grid texture behind the container */}
      <div
        className="fixed inset-0 pointer-events-none opacity-[0.3]"
        style={{
          backgroundImage:
            "repeating-linear-gradient(0deg, rgba(226,163,54,0.035) 0px, rgba(226,163,54,0.035) 1px, transparent 1px, transparent 64px), repeating-linear-gradient(90deg, rgba(226,163,54,0.035) 0px, rgba(226,163,54,0.035) 1px, transparent 1px, transparent 64px)",
        }}
        aria-hidden="true"
      />

      {/* Centered, contained split panel */}
      <div className="relative z-10 w-full max-w-[900px] rounded-2xl border border-[#2f3436] bg-[#1c1f21] shadow-[0_25px_70px_-25px_rgba(0,0,0,0.65)] overflow-hidden flex flex-col lg:flex-row">
        {/* Left: context panel */}
        <div className="lg:w-[42%] bg-[#161819] p-8 lg:p-9 border-b lg:border-b-0 lg:border-r border-[#2a2e30] flex flex-col justify-between gap-8 lg:min-h-[600px]">
          <div>
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-[#262b2e] border border-[#6b552a] flex items-center justify-center flex-shrink-0">
                  <Wrench size={15} color="#e2a336" />
                </div>
                <div className="font-['Oswald'] font-semibold text-[14px] tracking-[0.03em] uppercase leading-[1.1] truncate">
                  SIX GEAR MOTO
                </div>
              </div>
              <span className="hidden sm:flex items-center gap-1.5 font-['JetBrains_Mono'] text-[10px] text-[#6a9a5b] flex-shrink-0">
                <Radio size={10} className="animate-pulse motion-reduce:animate-none" />
                LIVE
              </span>
            </div>

            <div className="font-['Oswald'] text-[26px] font-semibold leading-[1.25] mt-8">
              Run the counter,
              <br />
              the racks, and the <span className="text-[#e2a336]">books</span>.
            </div>
            <p className="text-[#8f979b] text-[13px] leading-relaxed mt-3">
              Sign in to manage inventory, purchase orders, and point-of-sale
              transactions from one back-office console.
            </p>

            <div className="mt-7">
              <Barcode />
            </div>
          </div>

          <div>
            <ul className="list-none m-0 p-0 flex flex-col gap-3">
              {CAPABILITIES.map((c) => {
                const Icon = c.icon;
                return (
                  <li
                    className="flex items-center gap-2.5 text-[12.5px] text-[#c7c3ba]"
                    key={c.label}
                  >
                    <span className="w-6 h-6 rounded-md bg-[#1e2224] border border-[#2f3436] flex items-center justify-center text-[#e2a336] flex-shrink-0">
                      <Icon size={12} />
                    </span>
                    {c.label}
                  </li>
                );
              })}
            </ul>

            <div className="flex items-center justify-between font-['JetBrains_Mono'] text-[10px] text-[#5f676b] tracking-[0.04em] border-t border-[#2a2e30] pt-4 mt-6">
              
              <span className="tabular-nums">{timeStr}</span>
            </div>
          </div>
        </div>

        {/* Right: form panel */}
        <div className="flex-1 p-8 lg:p-10 flex flex-col justify-center">
          <div className="w-full max-w-[320px] mx-auto lg:mx-0">
            <div className="font-['Oswald'] text-[22px] font-semibold">
              Log in to your account
            </div>
            <div className="text-[#8f979b] text-[13px] mt-1.5 mb-6">
              Enter your credentials to access the back office.
            </div>

            {status && (
              <div
                className="flex items-start gap-[9px] bg-[#6a9a5b]/10 border border-[#6a9a5b]/40 text-[#cfe3c8] rounded-lg px-3 py-2.5 text-[12.5px] leading-relaxed mb-5"
                role="status"
              >
                <CheckCircle2 size={15} className="text-[#6a9a5b] flex-shrink-0 mt-px" />
                <span>{status}</span>
              </div>
            )}

            <form onSubmit={submit} noValidate>
              <div className="mb-[18px]">
                <label
                  className="block text-[12.5px] font-semibold text-[#eae7e0] mb-[7px]"
                  htmlFor="email"
                >
                  Email
                </label>
                <div
                  className={`group flex items-center gap-2 bg-[#15171a] border rounded-lg px-3 h-[42px] transition-colors focus-within:border-[#e2a336] ${
                    errors.email ? "border-[#c4552c]" : "border-[#33383b]"
                  }`}
                >
                  <Mail size={15} className="text-[#8f979b] group-focus-within:text-[#e2a336] flex-shrink-0" />
                  <input
                    id="email"
                    type="email"
                    name="email"
                    className="flex-1 bg-transparent border-none outline-none text-[#eae7e0] font-['Inter'] text-[13.5px] h-full placeholder:text-[#5f676b] focus-visible:outline-none"
                    placeholder="you@motoparts.ph"
                    value={data.email}
                    autoComplete="username"
                    autoFocus
                    aria-invalid={!!errors.email}
                    aria-describedby={errors.email ? "email-error" : undefined}
                    onChange={(e) => setData("email", e.target.value)}
                  />
                </div>
                {errors.email && (
                  <div className="flex items-center gap-1.5 text-[#c4552c] text-[11.5px] mt-1.5" id="email-error">
                    <AlertCircle size={12} />
                    {errors.email}
                  </div>
                )}
              </div>

              <div className="mb-[18px]">
                <label
                  className="block text-[12.5px] font-semibold text-[#eae7e0] mb-[7px]"
                  htmlFor="password"
                >
                  Password
                </label>
                <div
                  className={`group flex items-center gap-2 bg-[#15171a] border rounded-lg px-3 h-[42px] transition-colors focus-within:border-[#e2a336] ${
                    errors.password ? "border-[#c4552c]" : "border-[#33383b]"
                  }`}
                >
                  <Lock size={15} className="text-[#8f979b] group-focus-within:text-[#e2a336] flex-shrink-0" />
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    name="password"
                    className="flex-1 bg-transparent border-none outline-none text-[#eae7e0] font-['Inter'] text-[13.5px] h-full placeholder:text-[#5f676b] focus-visible:outline-none"
                    placeholder="••••••••"
                    value={data.password}
                    autoComplete="current-password"
                    aria-invalid={!!errors.password}
                    aria-describedby={errors.password ? "password-error" : undefined}
                    onChange={(e) => setData("password", e.target.value)}
                  />
                  <button
                    type="button"
                    className="flex items-center justify-center bg-transparent border-none text-[#8f979b] cursor-pointer p-1 flex-shrink-0 hover:text-[#eae7e0] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#e2a336] focus-visible:outline-offset-2 rounded"
                    onClick={() => setShowPassword((s) => !s)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    tabIndex={-1}
                  >
                    {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
                {errors.password && (
                  <div className="flex items-center gap-1.5 text-[#c4552c] text-[11.5px] mt-1.5" id="password-error">
                    <AlertCircle size={12} />
                    {errors.password}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between mb-6">
                <label className="flex items-center gap-2 text-[12.5px] text-[#8f979b] cursor-pointer select-none">
                  <span className="relative flex">
                    <input
                      type="checkbox"
                      name="remember"
                      className="peer absolute opacity-0 w-4 h-4 m-0 cursor-pointer"
                      checked={data.remember}
                      onChange={(e) => setData("remember", e.target.checked)}
                    />
                    <span
                      className={`w-4 h-4 rounded flex items-center justify-center text-[#17191b] text-[10px] flex-shrink-0 transition-colors border peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-[#e2a336] peer-focus-visible:outline-offset-2 ${
                        data.remember
                          ? "bg-[#e2a336] border-[#e2a336]"
                          : "bg-[#15171a] border-[#33383b]"
                      }`}
                    >
                      {data.remember && "✓"}
                    </span>
                  </span>
                  Remember me
                </label>

                {canResetPassword && (
                  <Link
                    href={route("password.request")}
                    className="text-[12.5px] text-[#8f979b] no-underline hover:text-[#e2a336] hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#e2a336] focus-visible:outline-offset-2 rounded"
                  >
                    Forgot password?
                  </Link>
                )}
              </div>

              <button
                type="submit"
                className="w-full h-11 flex items-center justify-center gap-2 bg-[#e2a336] text-[#17191b] border-none rounded-lg font-bold text-[13.5px] tracking-[0.02em] cursor-pointer hover:enabled:bg-[#eeb454] disabled:opacity-70 disabled:cursor-not-allowed transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#eae7e0]"
                disabled={processing}
              >
                {processing ? (
                  <>
                    <Loader2 size={16} className="animate-spin motion-reduce:animate-none" />
                    Signing in...
                  </>
                ) : (
                  <>
                    Log in
                    <ArrowRight size={15} />
                  </>
                )}
              </button>
            </form>

            <div className="mt-[22px] text-center text-xs text-[#8f979b]">
              Trouble signing in? Contact your store manager for access.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}