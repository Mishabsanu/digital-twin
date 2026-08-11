"use client";

import React from "react";
import Link from "next/link";

interface NavbarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  openCount: number;
}

export default function Navbar({ activeTab, setActiveTab, openCount }: NavbarProps) {
  const navItems = [
    { id: "overview", label: "Dashboard & Radar", icon: "📡" },
    { id: "validation", label: "Validation Engine", icon: "⚖️" },
    { id: "exceptions", label: "Exception Hub", icon: "🚨", badge: openCount },
    { id: "cameras", label: "Camera Master", icon: "📹" },
    { id: "simulator", label: "AI Simulator", icon: "⚡" },
  ];

  return (
    <header className="bg-[#131b2e] border-b border-slate-800 sticky top-0 z-50 shadow-xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo Brand */}
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-gradient-to-br from-[#f9d342] to-[#e6bc1a] text-slate-900 flex items-center justify-center font-black text-xl shadow-lg border border-[#f9d342]/50">
              DT
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-black text-base tracking-wider text-white uppercase">
                  Digital<span className="text-[#f9d342]">Twin</span> Engine
                </span>
                <span className="text-[10px] bg-[#f9d342]/10 border border-[#f9d342]/30 text-[#f9d342] font-black px-2 py-0.5 uppercase tracking-widest">
                  PORT 3001
                </span>
              </div>
              <p className="text-[10px] text-slate-400 font-medium">
                Camera AI Vision & Validation Hub
              </p>
            </div>
          </div>

          {/* Navigation Items */}
          <nav className="flex space-x-1 sm:space-x-2 overflow-x-auto">
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`flex items-center gap-2 px-3 py-2 text-xs font-bold transition-all relative ${
                    isActive
                      ? "bg-[#f9d342] text-slate-950 font-black shadow-md"
                      : "text-slate-300 hover:bg-slate-800/80 hover:text-white"
                  }`}
                >
                  <span>{item.icon}</span>
                  <span>{item.label}</span>
                  {item.badge !== undefined && item.badge > 0 && (
                    <span className="ml-1 bg-red-500 text-white text-[10px] font-black px-1.5 py-0.5 rounded-full animate-pulse">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* System Connection Status */}
          <div className="hidden md:flex items-center gap-3 border-l border-slate-800 pl-4">
            <div className="flex items-center gap-2 text-xs text-slate-300 font-mono">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping" />
              <span>iWMS: CONNECTED</span>
            </div>
            <a
              href="http://localhost:3000"
              target="_blank"
              rel="noreferrer"
              className="text-[10px] font-bold uppercase tracking-widest text-[#f9d342] hover:underline"
            >
              Open iWMS (3000) ↗
            </a>
          </div>
        </div>
      </div>
    </header>
  );
}
