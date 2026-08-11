"use client";

import React, { useState, useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import axios from "axios";
import { toast } from "sonner";
import { Bell, LogOut, Menu, AlertTriangle } from "lucide-react";

interface HeaderProps {
  setIsOpen: (open: boolean) => void;
}

export default function Header({ setIsOpen }: HeaderProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [userName, setUserName] = useState("Warehouse User");
  const [roleName, setRoleName] = useState("DT Executive");
  const [profileImage, setProfileImage] = useState<string | null>(null);
  const [openExceptions, setOpenExceptions] = useState(0);
  const [showNotifications, setShowNotifications] = useState(false);

  useEffect(() => {
    try {
      const uStr = sessionStorage.getItem("user");
      if (uStr) {
        const u = JSON.parse(uStr);
        if (u.first_name) {
          setUserName(`${u.first_name} ${u.last_name || ""}`);
        }
        if (u.profile_image) {
          setProfileImage(u.profile_image);
        }
      }
      const r = sessionStorage.getItem("role_name");
      if (r) {
        setRoleName(r.replace(/"/g, ""));
      }
    } catch (e) {
      console.error(e);
    }
  }, []);

  useEffect(() => {
    const fetchExceptions = async () => {
      try {
        const res = await axios.get("/api/integration/exceptions");
        if (res.data?.status) {
          const openCount = (res.data.exceptions || []).filter(
            (e: any) => e.status === "OPEN"
          ).length;
          setOpenExceptions(openCount);
        }
      } catch (err) {
        // silent catch
      }
    };
    fetchExceptions();
    const interval = setInterval(fetchExceptions, 300000);
    return () => clearInterval(interval);
  }, []);

  const handleSignOut = async () => {
    try {
      await axios.post("/api/auth/signout");
    } catch (e) {
      // ignore
    }
    sessionStorage.clear();
    toast.success("Signed out of Digital Twin Hub");
    router.push("/login");
  };

  const getBreadcrumbs = () => {
    if (pathname === "/dashboard/validation") return ["DIGITAL TWIN", "VALIDATION MATRIX"];
    if (pathname === "/dashboard/exceptions") return ["DIGITAL TWIN", "EXCEPTION HUB"];
    if (pathname === "/dashboard/cameras") return ["HARDWARE", "CAMERA MASTER"];
    if (pathname === "/dashboard/simulator") return ["HARDWARE", "AI SIMULATOR"];
    return ["DIGITAL TWIN", "ACTIVE RADAR"];
  };

  const crumbs = getBreadcrumbs();

  return (
    <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-4 sm:px-6 z-30">
      {/* Left: Mobile Toggle & Breadcrumbs */}
      <div className="flex items-center gap-3">
        <button
          onClick={() => setIsOpen(true)}
          className="p-1.5 text-slate-500 hover:bg-[#ecfeff] hover:text-[#06b6d4] lg:hidden"
        >
          <Menu className="w-5 h-5" />
        </button>

        {/* Breadcrumb Path */}
        <div className="flex items-center gap-2 text-xs font-mono">
          <span className="text-slate-400 font-bold">{crumbs[0]}</span>
          <span className="text-slate-300">/</span>
          <span className="text-slate-800 font-black tracking-wide">{crumbs[1]}</span>
        </div>
      </div>

      {/* Right: Live Notifications & User Profile */}
      <div className="flex items-center gap-4">
        {/* Exception Alert Bell - lucide-react */}
        <div className="relative">
          <button
            onClick={() => setShowNotifications(!showNotifications)}
            className="flex items-center justify-center h-9 w-9 bg-slate-50 border border-slate-200 text-slate-600 hover:bg-[#ecfeff] hover:border-[#06b6d4] hover:text-[#06b6d4] transition-all relative"
          >
            <Bell className="w-4 h-4" />
            {openExceptions > 0 && (
              <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[9px] font-black h-4 w-4 rounded-full flex items-center justify-center border-2 border-white animate-bounce">
                {openExceptions}
              </span>
            )}
          </button>

          {/* Notifications Dropdown */}
          {showNotifications && (
            <div className="absolute right-0 mt-2 w-72 bg-white border border-slate-200 shadow-lg p-4 z-50">
              <div className="bg-[#06b6d4] px-4 py-2.5 flex items-center justify-between border-b border-[#0891b2] text-white">
                <span className="text-xs font-black uppercase tracking-wider">
                  Vision Alerts
                </span>
                <span className="text-[10px] font-mono font-bold bg-white/20 px-2 py-0.5">
                  {openExceptions} OPEN
                </span>
              </div>
              <div className="p-3 text-xs">
                {openExceptions > 0 ? (
                  <div className="space-y-2">
                    <p className="text-red-600 font-bold flex items-center gap-1.5">
                      <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
                      <span>{openExceptions} Computer Vision Exception(s) require supervisor review.</span>
                    </p>
                    <button
                      onClick={() => {
                        setShowNotifications(false);
                        router.push("/dashboard/exceptions");
                      }}
                      className="w-full text-center bg-red-50 border border-red-200 text-red-700 py-1.5 text-[10px] font-black uppercase tracking-wider hover:bg-red-100"
                    >
                      Open Exception Hub ➔
                    </button>
                  </div>
                ) : (
                  <p className="text-slate-500 text-center py-2 italic font-mono text-[11px]">
                    All camera AI detections match iWMS cleanly!
                  </p>
                )}
              </div>
            </div>
          )}
        </div>

        {/* User Info Badge */}
        <div className="flex items-center gap-3 pl-3 border-l border-slate-200">
          <div className="flex h-9 w-9 items-center justify-center bg-[#06b6d4] text-white font-black text-sm shadow-inner border border-[#0891b2] overflow-hidden">
            {profileImage ? (
              <img src={profileImage} alt="Avatar" className="h-full w-full object-cover" />
            ) : (
              userName.charAt(0).toUpperCase()
            )}
          </div>
          <div className="hidden md:flex flex-col text-left">
            <span className="text-xs font-bold text-slate-800 leading-tight">
              {userName}
            </span>
            <span className="text-[10px] text-[#0891b2] font-semibold tracking-wider uppercase font-mono">
              {roleName}
            </span>
          </div>

          <button
            onClick={handleSignOut}
            title="Sign Out"
            className="ml-2 text-xs text-slate-400 hover:text-red-600 font-mono font-bold px-2 py-1 border border-slate-200 hover:border-red-200 hover:bg-red-50 transition-all flex items-center gap-1"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>LOGOUT</span>
          </button>
        </div>
      </div>
    </header>
  );
}
