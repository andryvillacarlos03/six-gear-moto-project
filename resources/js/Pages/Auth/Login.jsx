import { useState } from "react";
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
} from "lucide-react";

const BRAND_POINTS = [
  { icon: ShieldCheck, label: "Role-based access control" },
  { icon: Boxes, label: "Live inventory across every rack" },
  { icon: ScanBarcode, label: "Point-of-sale, built for the counter" },
  { icon: Gauge, label: "Real-time sales & stock analytics" },
];

export default function Login({ status, canResetPassword }) {
  const { data, setData, post, processing, errors, reset } = useForm({
    email: "",
    password: "",
    remember: false,
  });
  const [showPassword, setShowPassword] = useState(false);

  const submit = (e) => {
    e.preventDefault();
    post(route("login"), {
      onFinish: () => reset("password"),
    });
  };

  return (
    <div className="min-h-screen w-full flex bg-[#17191b] text-[#eae7e0] font-['Inter']">
      <Head title="Log in" />

      {/* Fonts (Tailwind has no built-in equivalents for these families) */}
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Oswald:wght@500;600;700&family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@500;700&display=swap');
      `}</style>

      {/* Left: brand panel */}
      <div className="hidden lg:flex flex-1 relative flex-col justify-between p-11 bg-[#131516] border-r border-[#33383b] overflow-hidden">
        <div
          className="absolute inset-0 pointer-events-none bg-[repeating-linear-gradient(135deg,rgba(226,163,54,0.045)_0px,rgba(226,163,54,0.045)_2px,transparent_2px,transparent_26px)]"
          aria-hidden="true"
        />

        <div className="relative z-10 flex items-center gap-3">
          <div className="w-[42px] h-[42px] rounded-[9px] bg-[#262b2e] border border-[#6b552a] flex items-center justify-center flex-shrink-0">
            <Wrench size={19} color="#e2a336" />
          </div>
          <div>
            <div className="font-['Oswald'] font-semibold text-[18px] tracking-[0.03em] uppercase leading-[1.1]">
              MotoParts OS
            </div>
            <div className="font-['JetBrains_Mono'] text-[11px] text-[#e2a336] tracking-[0.05em] mt-0.5">
              BACK-OFFICE / RACK 01
            </div>
          </div>
        </div>

        <div className="relative z-10 max-w-[380px]">
          <div className="font-['Oswald'] text-[34px] font-semibold leading-[1.2] mt-10">
            Run the counter,
            <br />
            the racks, and the <span className="text-[#e2a336]">books</span>.
          </div>
          <p className="text-[#8f979b] text-sm leading-relaxed mt-3.5">
            Sign in to manage inventory, purchase orders, and point-of-sale
            transactions from one back-office console.
          </p>

          <ul className="list-none m-0 p-0 flex flex-col gap-3.5 mt-8">
            {BRAND_POINTS.map((p) => {
              const Icon = p.icon;
              return (
                <li
                  className="flex items-center gap-3 text-[13px] text-[#eae7e0]"
                  key={p.label}
                >
                  <span className="w-[30px] h-[30px] rounded-[7px] bg-[#1e2224] border border-[#33383b] flex items-center justify-center text-[#e2a336] flex-shrink-0">
                    <Icon size={15} />
                  </span>
                  {p.label}
                </li>
              );
            })}
          </ul>
        </div>

        <div className="relative z-10 font-['JetBrains_Mono'] text-[10.5px] text-[#8f979b] tracking-[0.03em] border-t border-[#33383b] pt-4">
          MOTOPARTS-OS · SECURE TERMINAL SESSION
        </div>
      </div>

      {/* Right: form panel */}
      <div className="w-full lg:w-[460px] flex-shrink-0 flex items-center justify-center p-8">
        <div className="w-full max-w-[340px]">
          <div className="flex lg:hidden items-center gap-2.5 mb-7">
            <div className="w-9 h-9 rounded-lg bg-[#262b2e] border border-[#6b552a] flex items-center justify-center flex-shrink-0">
              <Wrench size={17} color="#e2a336" />
            </div>
            <div className="font-['Oswald'] font-semibold text-[15px] tracking-[0.03em] uppercase">
              MotoParts OS
            </div>
          </div>

          <div className="font-['Oswald'] text-[22px] font-semibold">
            Log in to your account
          </div>
          <div className="text-[#8f979b] text-[13px] mt-1.5 mb-[26px]">
            Enter your credentials to access the back office.
          </div>

          {status && (
            <div className="flex items-start gap-[9px] bg-[#6a9a5b]/10 border border-[#6a9a5b]/40 text-[#cfe3c8] rounded-lg px-3 py-2.5 text-[12.5px] leading-relaxed mb-5">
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
                className={`group flex items-center gap-2 bg-[#1e2224] border rounded-lg px-3 h-[42px] transition-colors focus-within:border-[#e2a336] ${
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
                className={`group flex items-center gap-2 bg-[#1e2224] border rounded-lg px-3 h-[42px] transition-colors focus-within:border-[#e2a336] ${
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
                  className="flex items-center justify-center bg-transparent border-none text-[#8f979b] cursor-pointer p-1 flex-shrink-0 hover:text-[#eae7e0] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#e2a336] focus-visible:outline-offset-2"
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
                    className="absolute opacity-0 w-4 h-4 m-0 cursor-pointer"
                    checked={data.remember}
                    onChange={(e) => setData("remember", e.target.checked)}
                  />
                  <span
                    className={`w-4 h-4 rounded flex items-center justify-center text-[#17191b] flex-shrink-0 transition-colors border ${
                      data.remember
                        ? "bg-[#e2a336] border-[#e2a336]"
                        : "bg-[#1e2224] border-[#33383b]"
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
                  className="text-[12.5px] text-[#8f979b] no-underline hover:text-[#e2a336] hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#e2a336] focus-visible:outline-offset-2"
                >
                  Forgot password?
                </Link>
              )}
            </div>

            <button
              type="submit"
              className="w-full h-11 flex items-center justify-center gap-2 bg-[#e2a336] text-[#17191b] border-none rounded-lg font-bold text-[13.5px] tracking-[0.02em] cursor-pointer hover:enabled:bg-[#eeb454] disabled:opacity-70 disabled:cursor-not-allowed transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#e2a336] focus-visible:outline-offset-2"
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
  );
}