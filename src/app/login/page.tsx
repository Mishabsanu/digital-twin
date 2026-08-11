"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import axios from "axios";
import { toast } from "sonner";

const STATS = [
  { value: "RTSP", label: "Live Cameras" },
  { value: "AI Vision", label: "Validation Engine" },
  { value: "99.9%", label: "Accuracy Rate" },
];

export default function LoginPage() {
  const router = useRouter();
  const [employeeId, setEmployeeId] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!employeeId || !password) {
      toast.error("Please enter Employee ID and Password");
      return;
    }

    try {
      setLoading(true);
      const res = await axios.post("/api/auth/signin", {
        employee_id: Number(employeeId),
        password,
      });

      if (res.data?.status) {
        const u = res.data.result;
        sessionStorage.setItem("isAuthenticated", "true");
        sessionStorage.setItem("user", JSON.stringify(u));
        sessionStorage.setItem(
          "permissions",
          JSON.stringify(u?.role_id?.permissions || {})
        );
        sessionStorage.setItem("role_name", u?.role_id?.role_name || "DT Executive");
        toast.success("Welcome to Digital Twin Hub!");
        router.push("/dashboard");
      } else {
        toast.error(res.data?.message || "Login failed");
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Invalid credentials");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-white">
      {/* LEFT PANEL · Brand Gray with Electric Cyan Accents */}
      <div className="hidden lg:flex lg:w-5/12 xl:w-[45%] flex-col relative overflow-hidden bg-gradient-to-br from-[#808080] via-[#737373] to-[#595959]">
        {/* Pattern overlay */}
        <div
          className="absolute inset-0 opacity-[0.08]"
          style={{
            backgroundImage: `linear-gradient(rgba(255,255,255,0.15) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.15) 1px, transparent 1px)`,
            backgroundSize: "32px 32px",
          }}
        />

        {/* Ambient glow */}
        <div className="absolute top-[-10%] left-[-10%] w-[60%] h-[60%] rounded-full bg-[#06b6d4]/20 blur-[90px] pointer-events-none" />

        {/* Cyan top accent bar */}
        <div className="absolute top-0 left-0 right-0 h-2 bg-gradient-to-r from-[#06b6d4] to-[#67e8f9] z-20" />

        <div className="relative z-10 flex flex-col h-full px-12 py-12">
          {/* Brand Logo Header */}
          <div className="flex items-center gap-4 mb-5">
            <div className="w-12 h-12 bg-[#06b6d4] text-white flex items-center justify-center font-black text-2xl shadow-lg border border-[#0891b2]">
              DT
            </div>
            <div className="flex flex-col">
              <p className="text-xl font-black tracking-wider text-white">VENSHA</p>
              <p className="text-[10px] font-bold tracking-widest text-[#67e8f9] uppercase">
                DIGITAL TWIN ENGINE
              </p>
            </div>
          </div>

          <div className="mt-auto mb-10">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 text-[10px] font-black tracking-widest uppercase mb-6 rounded-none shadow-lg bg-[#06b6d4] text-white">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              Camera AI Vision Online
            </div>

            <h1 className="text-5xl xl:text-6xl font-black leading-[1.15] tracking-tight text-white mb-6">
              Monitor your<br />
              <span className="text-[#67e8f9]">twin processes.</span>
            </h1>

            <p className="text-base leading-relaxed max-w-sm mb-8 font-medium text-white/80">
              Real-time computer vision tracking, license plate ANPR scanning, and automated eTask validation engine.
            </p>

            <div className="flex items-center gap-3 mb-10">
              <div className="h-1.5 w-14 bg-[#06b6d4] rounded-full" />
              <div className="h-1.5 w-5 bg-white/20 rounded-full" />
            </div>

            <div className="grid grid-cols-3 gap-5">
              {STATS.map((s, i) => (
                <div
                  key={i}
                  className="p-4 rounded-none backdrop-blur-md border border-white/10 border-l-2 border-l-[#06b6d4] bg-white/5"
                >
                  <p className="text-xl font-black text-white">{s.value}</p>
                  <p className="text-[10px] font-bold mt-1 uppercase tracking-wider text-[#67e8f9]">
                    {s.label}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <p className="text-xs font-semibold tracking-wide text-white/50">
            © {new Date().getFullYear()} Vensha Techsoft Pvt Ltd. All rights reserved.
          </p>
        </div>
      </div>

      {/* RIGHT PANEL · Form */}
      <div className="flex flex-1 flex-col items-center justify-center px-8 md:px-16 lg:px-24 relative bg-slate-50">
        <div className="w-full max-w-[420px] relative z-10">
          <div className="mb-8">
           
            <h2 className="text-3xl font-black tracking-tight text-slate-800">
              Digital Twin Hub Sign In
            </h2>
            <p className="text-sm mt-2 font-medium text-slate-500">
              Enter your iWMS employee credentials to access the Camera AI Engine.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Employee ID */}
            <div>
              <label className="block text-[9px] font-black uppercase tracking-widest mb-1 text-slate-500">
                Employee ID
              </label>
              <div className="relative group">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none transition-colors group-focus-within:text-[#06b6d4] text-slate-400">
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                </span>
                <input
                  type="text"
                  required
                  placeholder="e.g. 1001"
                  value={employeeId}
                  onChange={(e) => setEmployeeId(e.target.value)}
                  className="h-10 border border-slate-300 bg-white pl-10 pr-3 text-xs font-bold text-slate-800 outline-none transition-all focus:border-[#06b6d4] focus:ring-1 focus:ring-[#06b6d4]/20 w-full"
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label className="block text-[9px] font-black uppercase tracking-widest mb-1 text-slate-500">
                Password
              </label>
              <div className="relative group">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none transition-colors group-focus-within:text-[#06b6d4] text-slate-400">
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                  </svg>
                </span>
                <input
                  type={showPw ? "text" : "password"}
                  required
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="h-10 border border-slate-300 bg-white pl-10 pr-10 text-xs font-bold text-slate-800 outline-none transition-all focus:border-[#06b6d4] focus:ring-1 focus:ring-[#06b6d4]/20 w-full"
                />
                <button
                  type="button"
                  onClick={() => setShowPw(!showPw)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#06b6d4] transition-colors"
                >
                  {showPw ? (
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                    </svg>
                  ) : (
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                    </svg>
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full h-10 bg-[#06b6d4] border border-[#0891b2] px-6 text-xs font-black text-white uppercase tracking-widest shadow-md hover:bg-slate-800 hover:border-slate-800 transition-all rounded-none flex items-center justify-center gap-2"
            >
              {loading ? "AUTHENTICATING..." : "SIGN IN TO DIGITAL TWIN ➔"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
