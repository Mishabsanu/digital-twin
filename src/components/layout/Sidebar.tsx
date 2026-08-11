"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Logo from "@/components/common/Logo";
import { Radio, Scale, AlertTriangle, Camera, FlaskConical, ShieldCheck, X, Warehouse, UserCheck } from "lucide-react";

interface SidebarProps {
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
}

interface MenuItem {
  label: string;
  href: string;
  icon: React.ReactNode;
  permKeys?: string[];
}

const MENU_GROUPS: { title: string; items: MenuItem[] }[] = [
  {
    title: "DASHBOARD",
    items: [
      { label: "Main Dashboard", href: "/dashboard", icon: <Radio className="w-4 h-4" /> },
    ],
  },
  {
    title: "DIGITAL TWIN MONITORING",
    items: [
      { label: "Active Radar", href: "/dashboard", icon: <Radio className="w-4 h-4" />, permKeys: ["digital_twin", "dt_radar"] },
      { label: "Gate Verification", href: "/dashboard/gate-verification", icon: <ShieldCheck className="w-4 h-4" />, permKeys: ["dt_gate_verification", "gate_verification"] },
      { label: "Dock Bay Verification", href: "/dashboard/dock-verification", icon: <Warehouse className="w-4 h-4" />, permKeys: ["dt_dock_verification", "digital_twin"] },
      { label: "Picker & Bin Verification", href: "/dashboard/picker-verification", icon: <UserCheck className="w-4 h-4" />, permKeys: ["dt_dock_verification", "digital_twin"] },
      { label: "Validation Engine", href: "/dashboard/validation", icon: <Scale className="w-4 h-4" />, permKeys: ["dt_validation_engine", "digital_twin"] },
      { label: "Exception Hub", href: "/dashboard/exceptions", icon: <AlertTriangle className="w-4 h-4" />, permKeys: ["dt_exception_hub", "digital_twin"] },
    ],
  },
  {
    title: "HARDWARE & VISION SETUP",
    items: [
      { label: "Camera Master", href: "/dashboard/cameras", icon: <Camera className="w-4 h-4" />, permKeys: ["dt_camera_master", "camera_master"] },
      { label: "AI Vision Simulator", href: "/dashboard/simulator", icon: <FlaskConical className="w-4 h-4" />, permKeys: ["dt_simulator", "ai_simulator"] },
    ],
  },
];

const SUPER_ROLES = ["super admin", "admin", "superadmin", "administrator"];

export default function Sidebar({ isOpen, setIsOpen }: SidebarProps) {
  const pathname = usePathname();
  const [userPermissions, setUserPermissions] = useState<any>(null);
  const [isSuperUser, setIsSuperUser] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const uStr = sessionStorage.getItem("user");
      const rNameRaw = sessionStorage.getItem("role_name");
      const pStr = sessionStorage.getItem("permissions");

      let rName = rNameRaw ? (rNameRaw.startsWith('"') ? JSON.parse(rNameRaw) : rNameRaw) : "";
      
      let mergedPerms: any = {};
      if (uStr) {
        try {
          const u = JSON.parse(uStr);
          mergedPerms = { ...u?.role_id?.permissions };
          if (!rName && u?.role_id?.role_name) {
            rName = u.role_id.role_name;
          }
        } catch (e) {
          console.error(e);
        }
      }

      if (pStr) {
        try {
          const parsedP = JSON.parse(pStr);
          mergedPerms = { ...mergedPerms, ...parsedP };
        } catch (e) {
          console.error(e);
        }
      }

      if (rName && SUPER_ROLES.includes(rName.toLowerCase().trim())) {
        setIsSuperUser(true);
      }

      setUserPermissions(mergedPerms);
    }
  }, []);

  const visibleGroups = MENU_GROUPS.map((group) => {
    if (isSuperUser || !userPermissions || Object.keys(userPermissions).length === 0) {
      return group;
    }
    const filtered = group.items.filter((item) => {
      if (!item.permKeys || item.permKeys.length === 0) return true;
      return item.permKeys.some((k) => {
        const pView =
          userPermissions[`${k}_view`] ??
          userPermissions[`${k}_edit`] ??
          userPermissions[`${k}_create`] ??
          userPermissions[k];
        return pView === true;
      });
    });
    return { ...group, items: filtered };
  }).filter((group) => group.items.length > 0);

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-40 lg:hidden"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={`fixed top-0 left-0 bottom-0 z-50 w-64 bg-white border-r border-slate-200 flex flex-col transition-transform duration-300 ease-in-out lg:static lg:translate-x-0 ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Brand Header Bar with Official Vensha Logo */}
        <div className="flex items-center justify-between h-16 px-5 border-b border-slate-200 bg-slate-50">
          <Logo size={36} />

          <button
            onClick={() => setIsOpen(false)}
            className="p-1 text-slate-400 hover:text-slate-700 lg:hidden"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Section Links */}
        <div className="flex-1 overflow-y-auto py-4 px-3 space-y-6">
          {visibleGroups.map((group, idx) => (
            <div key={idx} className="space-y-1.5">
              <span className="px-3 text-[9px] font-black text-slate-400 uppercase tracking-widest block">
                {group.title}
              </span>
              <div className="space-y-1">
                {group.items.map((item) => {
                  const isActive = pathname === item.href;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setIsOpen(false)}
                      className={`flex items-center gap-3 px-3 py-2.5 text-xs font-bold transition-all border-l-4 ${
                        isActive
                          ? "bg-[#ecfeff] text-slate-900 border-l-[#06b6d4] shadow-xs font-black"
                          : "border-l-transparent text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                      }`}
                    >
                      <span className={`${isActive ? "text-[#06b6d4]" : "text-slate-400"}`}>
                        {item.icon}
                      </span>
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </aside>
    </>
  );
}
