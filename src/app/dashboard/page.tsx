"use client";

import React, { useState, useEffect } from "react";
import axios from "axios";
import Link from "next/link";
import PageTitle from "@/components/shared/PageTitle";
import ActiveRadarView from "@/components/ActiveRadarView";
import {
  ShieldCheck, Warehouse, Camera, AlertTriangle, Truck, User,
  CheckCircle2, ArrowRight, Video, RefreshCw, Layers, Lock, Unlock, PackageCheck, Scale, Radio, FlaskConical, Image
} from "lucide-react";

const SUPER_ROLES = ["super admin", "admin", "superadmin", "administrator"];

export default function DashboardPage() {
  const [userPermissions, setUserPermissions] = useState<any>(null);
  const [isSuperUser, setIsSuperUser] = useState(false);
  const [roleName, setRoleName] = useState<string>("User");
  const [loading, setLoading] = useState(true);

  const [stats, setStats] = useState({
    activeSessions: 0,
    gatePending: 0,
    gateVerified: 0,
    dockPending: 0,
    unloadingActive: 0,
    openExceptions: 0,
    cameraCount: 0,
  });

  const [sessions, setSessions] = useState<any[]>([]);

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
      } else {
        setIsSuperUser(false);
      }

      setRoleName(rName || "User");
      setUserPermissions(mergedPerms);
    }
  }, []);

  const checkHasPerm = (permKeys?: string[]) => {
    if (isSuperUser) return true;
    if (!userPermissions || Object.keys(userPermissions).length === 0) return false;
    if (!permKeys || permKeys.length === 0) return true;
    return permKeys.some((k) => {
      const pView =
        userPermissions[`${k}_view`] ??
        userPermissions[`${k}_edit`] ??
        userPermissions[`${k}_create`] ??
        userPermissions[k];
      return pView === true;
    });
  };

  // Exact Sidebar Matching Permission Checks
  const canSeeRadar = checkHasPerm(["digital_twin", "dt_radar"]);
  const canSeeGate = checkHasPerm(["dt_gate_verification", "gate_verification"]);
  const canSeeDock = checkHasPerm(["dt_dock_verification", "digital_twin"]);
  const canSeeValidation = checkHasPerm(["dt_validation_engine", "digital_twin"]);
  const canSeeExceptions = checkHasPerm(["dt_exception_hub", "digital_twin"]);
  const canSeeCameras = checkHasPerm(["dt_camera_master", "camera_master"]);
  const canSeeSimulator = checkHasPerm(["dt_simulator", "ai_simulator"]);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const [sessRes, excRes, camRes] = await Promise.all([
        axios.get("/api/integration/iwms/dock-allocation").catch(() => ({ data: { sessions: [] } })),
        axios.get("/api/integration/exceptions").catch(() => ({ data: { exceptions: [] } })),
        axios.get("/api/integration/cameras").catch(() => ({ data: { cameras: [] } })),
      ]);

      const allSessions = sessRes.data?.sessions || [];
      setSessions(allSessions);

      const gatePending = allSessions.filter((s: any) => {
        const st = (s.status || "").toUpperCase();
        return st === "WAITING_FOR_ARRIVAL" || st === "ARRIVED_AT_GATE" || st === "GATE_PASS_ISSUED";
      }).length;

      const gateVerified = allSessions.filter((s: any) => {
        const st = (s.status || "").toUpperCase();
        return st === "GATE_CLEARED";
      }).length;

      const dockPending = allSessions.filter((s: any) => {
        const st = (s.status || "").toUpperCase();
        return st === "GATE_CLEARED" || st === "DOCK_ARRIVED";
      }).length;

      const unloadingActive = allSessions.filter((s: any) => {
        const st = (s.status || "").toUpperCase();
        return st === "DOCK_VERIFIED" || st === "UNLOADING_STARTED";
      }).length;

      const openExc = (excRes.data?.exceptions || []).filter((e: any) => e.status === "OPEN").length;

      setStats({
        activeSessions: allSessions.length,
        gatePending,
        gateVerified,
        dockPending,
        unloadingActive,
        openExceptions: openExc,
        cameraCount: (camRes.data?.cameras || []).length,
      });
    } catch (err) {
      console.error("Dashboard fetch error:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
    const interval = setInterval(fetchDashboardData, 30000);
    return () => clearInterval(interval);
  }, []);

  const pendingGateEntries = sessions.filter((s) => {
    const st = (s.status || "").toUpperCase();
    return st === "WAITING_FOR_ARRIVAL" || st === "ARRIVED_AT_GATE" || st === "GATE_PASS_ISSUED";
  });

  const pendingDockEntries = sessions.filter((s) => {
    const st = (s.status || "").toUpperCase();
    return st === "GATE_CLEARED" || st === "DOCK_ARRIVED";
  });

  return (
    <div className="w-full space-y-6">
      {/* Header Banner with Role Profile */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200 pb-5">
        <div>
          <PageTitle primary="DIGITAL TWIN" secondary="ROLE COMMAND CENTER" />
          <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mt-1">
            Displaying authorized monitoring modules for role: <span className="text-[#5a5a5a] font-black">{roleName}</span>
          </p>
        </div>

        <div className="flex items-center gap-3 self-start sm:self-auto font-mono">
          <div className="bg-[#5a5a5a] text-white border border-[#4b4b4b] px-3.5 py-1.5 flex items-center gap-2">
            <User className="w-4 h-4 text-[#f9d342]" />
            <div>
              <span className="text-[10px] text-slate-300 block leading-none uppercase font-sans">Role Access</span>
              <span className="text-xs font-black uppercase text-[#f9d342]">{roleName}</span>
            </div>
          </div>
          <button
            onClick={fetchDashboardData}
            className="p-2 bg-slate-100 hover:bg-slate-200 border border-slate-300 text-slate-800 transition"
            title="Refresh Dashboard"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      {/* Role-Filtered Metric Cards (Only Allowed Sidebar Modules Show Stat Cards) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 font-mono">
        {canSeeGate && (
          <div className="bg-white border border-slate-200 p-4 border-l-4 border-l-[#06b6d4] shadow-xs">
            <div className="flex justify-between items-start">
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-500 block">
                Gate Entry Queue
              </span>
              <ShieldCheck className="w-4 h-4 text-[#06b6d4]" />
            </div>
            <div className="flex items-baseline justify-between mt-2">
              <span className="text-2xl font-black text-slate-900">{stats.gatePending}</span>
              <span className="text-[10px] font-bold bg-cyan-100 text-cyan-800 px-1.5 py-0.5 border border-cyan-200 uppercase">
                Pending Gate
              </span>
            </div>
          </div>
        )}

        {canSeeDock && (
          <div className="bg-white border border-slate-200 p-4 border-l-4 border-l-amber-500 shadow-xs">
            <div className="flex justify-between items-start">
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-500 block">
                Dock Bay Verification
              </span>
              <Warehouse className="w-4 h-4 text-amber-500" />
            </div>
            <div className="flex items-baseline justify-between mt-2">
              <span className="text-2xl font-black text-amber-600">{stats.dockPending}</span>
              <span className="text-[10px] font-bold bg-amber-100 text-amber-800 px-1.5 py-0.5 border border-amber-200 uppercase">
                Ready for Dock
              </span>
            </div>
          </div>
        )}

        {canSeeDock && (
          <div className="bg-white border border-slate-200 p-4 border-l-4 border-l-emerald-500 shadow-xs">
            <div className="flex justify-between items-start">
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-500 block">
                Unloading Unlocked
              </span>
              <PackageCheck className="w-4 h-4 text-emerald-500" />
            </div>
            <div className="flex items-baseline justify-between mt-2">
              <span className="text-2xl font-black text-emerald-600">{stats.unloadingActive}</span>
              <span className="text-[10px] font-bold bg-emerald-100 text-emerald-800 px-1.5 py-0.5 border border-emerald-200 uppercase">
                IWMS Verified
              </span>
            </div>
          </div>
        )}

        {canSeeExceptions && (
          <div className="bg-white border border-slate-200 p-4 border-l-4 border-l-rose-500 shadow-xs">
            <div className="flex justify-between items-start">
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-500 block">
                AI Discrepancies
              </span>
              <AlertTriangle className="w-4 h-4 text-rose-500" />
            </div>
            <div className="flex items-baseline justify-between mt-2">
              <span className="text-2xl font-black text-rose-600">{stats.openExceptions}</span>
              <span className="text-[10px] font-bold bg-rose-100 text-rose-800 px-1.5 py-0.5 border border-rose-200 uppercase">
                Requires Review
              </span>
            </div>
          </div>
        )}

        {canSeeCameras && !canSeeGate && !canSeeDock && (
          <div className="bg-white border border-slate-200 p-4 border-l-4 border-l-blue-500 shadow-xs">
            <div className="flex justify-between items-start">
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-500 block">
                Active CCTV Streams
              </span>
              <Camera className="w-4 h-4 text-blue-500" />
            </div>
            <div className="flex items-baseline justify-between mt-2">
              <span className="text-2xl font-black text-blue-600">{stats.cameraCount}</span>
              <span className="text-[10px] font-bold bg-blue-100 text-blue-800 px-1.5 py-0.5 border border-blue-200 uppercase">
                RTSP Feeds
              </span>
            </div>
          </div>
        )}
      </div>

      {/* MODULE WIDGET 1: Gate Verification Detailed Dashboard Widget */}
      {canSeeGate && (
        <div className="bg-white border border-slate-200 p-6 space-y-4 shadow-xs">
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <div>
              <h3 className="text-sm font-black uppercase tracking-wider text-slate-800 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#06b6d4]" /> Step 1: Inbound Gate Verification Module
              </h3>
              <p className="text-[11px] text-slate-500 font-mono mt-0.5">
                Vehicles currently waiting at security gate for license plate ANPR match or driver QR code scan.
              </p>
            </div>
            <Link
              href="/dashboard/gate-verification"
              className="px-3.5 py-1.5 bg-[#5a5a5a] text-white hover:bg-[#4b4b4b] text-[11px] font-black uppercase font-mono tracking-wider flex items-center gap-1.5 transition"
            >
              Open Full Gate Verification <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 font-mono text-xs">
            {pendingGateEntries.length === 0 ? (
              <div className="md:col-span-3 text-center py-8 bg-slate-50 border border-slate-200 text-slate-400">
                <CheckCircle2 className="w-6 h-6 text-emerald-500 mx-auto mb-1" />
                <p className="font-bold text-slate-700">No pending vehicles at Security Gate.</p>
              </div>
            ) : (
              pendingGateEntries.slice(0, 3).map((sess) => (
                <div key={sess.sessionId || sess._id} className="bg-slate-50 border border-slate-300 p-3.5 space-y-2">
                  <div className="flex justify-between items-start">
                    <span className="font-black text-slate-900 text-sm">{sess.vehicleNumber}</span>
                    <span className="text-[9px] bg-cyan-100 text-cyan-800 font-bold px-1.5 py-0.5 border border-cyan-300 uppercase">
                      {sess.status}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500 space-y-1">
                    <div>Pass: <span className="font-bold text-slate-800">{sess.gatePassNumber}</span></div>
                    <div>Dock: <span className="font-bold text-[#f9d342] bg-[#5a5a5a] px-1">{sess.dockId}</span></div>
                  </div>
                  <Link
                    href="/dashboard/gate-verification"
                    className="w-full py-1.5 bg-slate-900 hover:bg-slate-800 text-white text-[10px] font-black uppercase tracking-wider block text-center mt-2"
                  >
                    Verify Gate Entry →
                  </Link>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* MODULE WIDGET 2: Dock Bay Verification Detailed Dashboard Widget */}
      {canSeeDock && (
        <div className="bg-white border border-slate-200 p-6 space-y-4 shadow-xs">
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <div>
              <h3 className="text-sm font-black uppercase tracking-wider text-slate-800 flex items-center gap-2">
                <Warehouse className="w-4 h-4 text-amber-500" /> Step 2: Dock Bay Verification Module
              </h3>
              <p className="text-[11px] text-slate-500 font-mono mt-0.5">
                Vehicles cleared at security gate, ready for CCTV photo capture or QR scan at physical dock bay.
              </p>
            </div>
            <Link
              href="/dashboard/dock-verification"
              className="px-3.5 py-1.5 bg-[#5a5a5a] text-white hover:bg-[#4b4b4b] text-[11px] font-black uppercase font-mono tracking-wider flex items-center gap-1.5 transition"
            >
              Open Full Dock Verification <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 font-mono text-xs">
            {pendingDockEntries.length === 0 ? (
              <div className="md:col-span-3 text-center py-8 bg-slate-50 border border-slate-200 text-slate-400">
                <CheckCircle2 className="w-6 h-6 text-emerald-500 mx-auto mb-1" />
                <p className="font-bold text-slate-700">No vehicles waiting for Dock Bay verification.</p>
              </div>
            ) : (
              pendingDockEntries.slice(0, 3).map((sess) => (
                <div key={sess.sessionId || sess._id} className="bg-slate-50 border border-slate-300 p-3.5 space-y-2">
                  <div className="flex justify-between items-start">
                    <span className="font-black text-slate-900 text-sm">{sess.vehicleNumber}</span>
                    <span className="text-[9px] bg-amber-100 text-amber-800 font-bold px-1.5 py-0.5 border border-amber-300 uppercase">
                      {sess.status}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500 space-y-1">
                    <div>Assigned Dock: <span className="font-bold text-[#f9d342] bg-[#5a5a5a] px-1">{sess.dockId}</span></div>
                    <div>Gate Pass: <span className="font-bold text-slate-800">{sess.gatePassNumber}</span></div>
                  </div>
                  <Link
                    href="/dashboard/dock-verification"
                    className="w-full py-1.5 bg-[#5a5a5a] hover:bg-[#4b4b4b] text-white text-[10px] font-black uppercase tracking-wider block text-center mt-2"
                  >
                    Confirm Dock Bay →
                  </Link>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* MODULE WIDGET 3: 3D Active Vehicle Session Radar */}
      {canSeeRadar && (
        <div className="bg-white border border-slate-200 p-6 space-y-4 shadow-xs">
          <ActiveRadarView />
        </div>
      )}

      {/* Available Authorized Sidebar Modules Navigation Bar */}
      <div className="bg-white border border-slate-200 p-6 space-y-4 shadow-xs">
        <div className="border-b border-slate-200 pb-3">
          <h3 className="text-sm font-black uppercase tracking-wider text-slate-800 flex items-center gap-2">
            <Layers className="w-4 h-4 text-[#5a5a5a]" /> Authorized Sidebar Navigation Modules
          </h3>
          <p className="text-[11px] text-slate-500 font-mono mt-0.5">
            Strictly matching authorized sidebar items for your logged-in role.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 font-mono text-xs">
          {canSeeGate && (
            <Link
              href="/dashboard/gate-verification"
              className="p-4 bg-slate-50 border border-slate-200 hover:border-[#5a5a5a] hover:bg-slate-100 transition flex items-center justify-between group"
            >
              <div className="flex items-center gap-3">
                <ShieldCheck className="w-5 h-5 text-[#06b6d4]" />
                <div>
                  <span className="font-black text-slate-900 block">Gate Verification</span>
                  <span className="text-[10px] text-slate-500">ANPR & Driver QR Check</span>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-slate-900 group-hover:translate-x-0.5 transition" />
            </Link>
          )}

          {canSeeDock && (
            <Link
              href="/dashboard/dock-verification"
              className="p-4 bg-slate-50 border border-slate-200 hover:border-[#5a5a5a] hover:bg-slate-100 transition flex items-center justify-between group"
            >
              <div className="flex items-center gap-3">
                <Warehouse className="w-5 h-5 text-amber-500" />
                <div>
                  <span className="font-black text-slate-900 block">Dock Bay Verification</span>
                  <span className="text-[10px] text-slate-500">CCTV Photo & Dock Confirm</span>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-slate-900 group-hover:translate-x-0.5 transition" />
            </Link>
          )}

          {canSeeValidation && (
            <Link
              href="/dashboard/validation"
              className="p-4 bg-slate-50 border border-slate-200 hover:border-[#5a5a5a] hover:bg-slate-100 transition flex items-center justify-between group"
            >
              <div className="flex items-center gap-3">
                <Scale className="w-5 h-5 text-purple-500" />
                <div>
                  <span className="font-black text-slate-900 block">Validation Engine</span>
                  <span className="text-[10px] text-slate-500">Computer Vision Checks</span>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-slate-900 group-hover:translate-x-0.5 transition" />
            </Link>
          )}

          {canSeeExceptions && (
            <Link
              href="/dashboard/exceptions"
              className="p-4 bg-slate-50 border border-slate-200 hover:border-[#5a5a5a] hover:bg-slate-100 transition flex items-center justify-between group"
            >
              <div className="flex items-center gap-3">
                <AlertTriangle className="w-5 h-5 text-rose-500" />
                <div>
                  <span className="font-black text-slate-900 block">Exception Hub</span>
                  <span className="text-[10px] text-slate-500">AI Discrepancy Hub</span>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-slate-900 group-hover:translate-x-0.5 transition" />
            </Link>
          )}

          {canSeeCameras && (
            <Link
              href="/dashboard/cameras"
              className="p-4 bg-slate-50 border border-slate-200 hover:border-[#5a5a5a] hover:bg-slate-100 transition flex items-center justify-between group"
            >
              <div className="flex items-center gap-3">
                <Camera className="w-5 h-5 text-blue-500" />
                <div>
                  <span className="font-black text-slate-900 block">Camera Master</span>
                  <span className="text-[10px] text-slate-500">RTSP CCTV Streams</span>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-slate-900 group-hover:translate-x-0.5 transition" />
            </Link>
          )}

          {canSeeSimulator && (
            <Link
              href="/dashboard/simulator"
              className="p-4 bg-slate-50 border border-slate-200 hover:border-[#5a5a5a] hover:bg-slate-100 transition flex items-center justify-between group"
            >
              <div className="flex items-center gap-3">
                <FlaskConical className="w-5 h-5 text-emerald-500" />
                <div>
                  <span className="font-black text-slate-900 block">AI Vision Simulator</span>
                  <span className="text-[10px] text-slate-500">CCTV ANPR Event Testing</span>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-slate-900 group-hover:translate-x-0.5 transition" />
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
