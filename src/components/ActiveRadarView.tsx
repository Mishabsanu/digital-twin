"use client";

import React, { useState, useEffect } from "react";
import axios from "axios";
import PageTitle from "@/components/shared/PageTitle";
import ListToolbar from "@/components/shared/ListToolbar";
import { Truck, CheckCircle2, Clock } from "lucide-react";

export default function ActiveRadarView() {
  const [sessions, setSessions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("ALL");

  const fetchSessions = async () => {
    try {
      setLoading(true);
      const res = await axios.get("/api/integration/iwms/dock-allocation");
      if (res.data?.status) {
        setSessions(res.data.sessions || []);
      }
    } catch (err) {
      console.error("Failed to fetch active monitoring sessions:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSessions();
    // 5 minutes polling interval (300,000 ms)
    const interval = setInterval(fetchSessions, 300000);
    return () => clearInterval(interval);
  }, []);

  const filteredSessions = sessions.filter((s) => {
    const matchesSearch =
      s.vehicleNumber?.toLowerCase().includes(search.toLowerCase()) ||
      s.dockId?.toLowerCase().includes(search.toLowerCase()) ||
      s.transactionId?.toLowerCase().includes(search.toLowerCase()) ||
      s.gatePassNumber?.toLowerCase().includes(search.toLowerCase());

    const matchesStatus =
      filterStatus === "ALL" || s.status === filterStatus;

    return matchesSearch && matchesStatus;
  });

  return (
    <div className="w-full space-y-6">
      {/* Header Banner - Matches iWMS PageTitle Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200 pb-5">
        <div>
          <PageTitle primary="ACTIVE VEHICLE & DOCK" secondary="SESSION RADAR" />
          <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mt-1">
            Real-time computer vision tracking for iWMS dock allocations and ANPR gate arrivals.
          </p>
        </div>
        <div className="inline-flex items-center gap-2 bg-[#ecfeff] border border-[#06b6d4]/40 px-3 py-1.5 text-xs font-mono font-bold text-[#0891b2]">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping" />
          <span>LIVE RADAR POLLING (5 min)</span>
        </div>
      </div>

      {/* List Toolbar - Matches iWMS ListToolbar */}
      <div className="w-full flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="w-full max-w-md">
          <ListToolbar
            search={search}
            onSearchChange={setSearch}
            placeholder="Search vehicle number, dock, or gate pass..."
          />
        </div>

        <div className="flex items-center gap-2 overflow-x-auto w-full sm:w-auto">
          {["ALL", "WAITING_FOR_ARRIVAL", "DOCK_ASSIGNED", "COMPLETED"].map((st) => (
            <button
              key={st}
              onClick={() => setFilterStatus(st)}
              className={`h-10 px-3.5 text-xs font-bold uppercase tracking-wider transition ${
                filterStatus === st
                  ? "bg-[#06b6d4] text-white border border-[#0891b2]"
                  : "bg-white text-[#808080] border border-slate-200 hover:border-[#06b6d4] hover:text-slate-900"
              }`}
            >
              {st.replace(/_/g, " ")}
            </button>
          ))}
        </div>
      </div>

      {/* Session Cards Grid */}
      {loading && sessions.length === 0 ? (
        <div className="p-12 text-center text-slate-500 font-mono text-xs bg-white border border-slate-200">
          Scanning active radar sessions...
        </div>
      ) : filteredSessions.length === 0 ? (
        <div className="bg-white border border-slate-200 p-12 text-center space-y-3 shadow-xs">
          <Truck className="w-10 h-10 mx-auto text-[#06b6d4]" />
          <h3 className="text-xs font-black text-slate-800 uppercase tracking-widest">
            No Matching Radar Sessions Found
          </h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            No dock allocations match your search criteria. Trigger a new dock session from iWMS or the AI Simulator tab!
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredSessions.map((sess) => (
            <div
              key={sess.sessionId}
              className={`bg-white border ${
                sess.status === "DOCK_ASSIGNED" || sess.status === "UNLOADING_IN_PROGRESS"
                  ? "border-l-4 border-l-emerald-500 border-slate-200"
                  : "border-l-4 border-l-[#06b6d4] border-slate-200"
              } p-6 flex flex-col justify-between shadow-xs hover:shadow-md transition-all`}
            >
              <div>
                <div className="flex items-start justify-between border-b border-slate-100 pb-3 mb-4">
                  <div>
                    <span className="font-mono text-xs font-black text-[#0891b2]">
                      {sess.sessionId}
                    </span>
                    <h3 className="text-lg font-black text-slate-800 font-mono mt-0.5">
                      {sess.vehicleNumber}
                    </h3>
                  </div>
                  <span
                    className={`text-[9px] font-black px-2.5 py-1 uppercase tracking-widest border ${
                      sess.status === "DOCK_ASSIGNED"
                        ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                        : "bg-cyan-50 text-cyan-800 border-cyan-200"
                    }`}
                  >
                    {sess.status.replace(/_/g, " ")}
                  </span>
                </div>

                <div className="space-y-3 text-xs">
                  <div className="grid grid-cols-2 gap-2 bg-slate-50 border border-slate-200 p-3 font-mono text-[11px]">
                    <div>
                      <span className="text-slate-400 block text-[9px] font-sans uppercase font-bold">
                        Dock ID
                      </span>
                      <span className="text-slate-900 font-bold">{sess.dockId}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[9px] font-sans uppercase font-bold">
                        Gate Pass
                      </span>
                      <span className="text-[#0891b2] font-bold">
                        {sess.gatePassNumber || "GP-IN-000123"}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-1.5 text-slate-600 pt-1">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Transaction ID:</span>
                      <span className="font-mono text-slate-800 font-bold">{sess.transactionId}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Vehicle Type:</span>
                      <span className="font-semibold text-slate-700">{sess.vehicleType || "TRUCK"} ({sess.vehicleMake || "TATA"})</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Supplier:</span>
                      <span className="font-semibold text-slate-800">{sess.supplierName || "ABC Supplier"}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">PO / Invoice:</span>
                      <span className="font-mono text-slate-700 font-bold">
                        {sess.poNumber || "PO-10001"}
                      </span>
                    </div>
                  </div>

                  <div className="border-t border-slate-100 pt-3 mt-3">
                    <span className="text-[10px] font-bold uppercase text-slate-400 tracking-wider block mb-1.5">
                      Camera AI Verification:
                    </span>
                    <div className="flex items-center justify-between bg-slate-50 p-2.5 border border-slate-200 text-[10px]">
                      <span className="flex items-center gap-1.5 text-slate-700 font-medium">
                        CAM-GATE-01 (ANPR)
                      </span>
                      {sess.verification?.anprMatched ? (
                        <span className="text-emerald-700 font-black flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          MATCHED
                        </span>
                      ) : (
                        <span className="text-amber-600 font-bold flex items-center gap-1 animate-pulse">
                          <Clock className="w-3.5 h-3.5 text-amber-600" />
                          SCANNING...
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              <div className="border-t border-slate-100 pt-3 mt-4 flex justify-between items-center text-[10px] text-slate-400 font-mono">
                <span>Source: {sess.source || "IWMS"}</span>
                <span>Started: {new Date(sess.startedAt).toLocaleTimeString()}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
