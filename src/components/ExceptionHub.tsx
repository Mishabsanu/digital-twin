"use client";

import React, { useState, useEffect } from "react";
import axios from "axios";
import PageTitle from "@/components/shared/PageTitle";

export default function ExceptionHub() {
  const [exceptions, setExceptions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState<string | null>(null);

  const fetchExceptions = async () => {
    try {
      setLoading(true);
      const res = await axios.get("/api/integration/exceptions");
      if (res.data?.status) {
        setExceptions(res.data.exceptions || []);
      }
    } catch (err) {
      console.error("Failed to fetch exceptions:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchExceptions();
    const interval = setInterval(fetchExceptions, 300000);
    return () => clearInterval(interval);
  }, []);

  const handleTriage = async (exceptionId: string, action: "ACCEPT" | "REJECT") => {
    try {
      setProcessingId(exceptionId);
      const res = await axios.post("/api/integration/exceptions", {
        exceptionId,
        action,
        supervisorId: "WE-SUP-01",
        remarks: `Supervisor manually ${action}ED exception ${exceptionId}`,
      });
      if (res.data?.status) {
        fetchExceptions();
      }
    } catch (err: any) {
      alert("Triage error: " + err.message);
    } finally {
      setProcessingId(null);
    }
  };

  return (
    <div className="w-full space-y-6">
      {/* Header Banner - Matches iWMS PageTitle */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200 pb-5">
        <div>
          <PageTitle primary="WAREHOUSE EXECUTIVE" secondary="EXCEPTION TRIAGE HUB" />
          <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mt-1">
            Inspect AI vision mismatches (wrong bin, operator discrepancy) and authorize supervisor overrides.
          </p>
        </div>
        <div className="inline-flex items-center gap-2 bg-red-50 border border-red-200 px-3 py-1.5 text-xs font-mono font-bold text-red-700">
          <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-ping" />
          <span>OPEN EXCEPTIONS: {exceptions.filter((e) => e.status === "OPEN").length}</span>
        </div>
      </div>

      {/* Exception List */}
      {loading && exceptions.length === 0 ? (
        <div className="p-12 text-center text-slate-500 font-mono text-xs bg-white border border-slate-200">
          Loading exception records...
        </div>
      ) : exceptions.length === 0 ? (
        <div className="bg-white border border-slate-200 p-12 text-center space-y-3 shadow-xs">
          <svg className="w-10 h-10 mx-auto text-emerald-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
          </svg>
          <h3 className="text-xs font-black text-slate-800 uppercase tracking-widest">
            Zero Open Exceptions
          </h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            All computer vision processes match iWMS expectations cleanly. If a camera detects an issue (e.g. wrong destination bin), an exception alert will trigger here.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {exceptions.map((exc) => (
            <div
              key={exc.exceptionId}
              className={`bg-white border ${
                exc.status === "OPEN"
                  ? "border-l-4 border-l-red-500 border-slate-200 shadow-md"
                  : "border-l-4 border-l-slate-300 border-slate-200 opacity-75"
              } p-6 space-y-4 shadow-xs transition-all`}
            >
              <div className="flex flex-wrap items-center justify-between border-b border-slate-100 pb-3 gap-2">
                <div className="flex items-center gap-3">
                  <span className="font-mono text-sm font-black text-red-600 flex items-center gap-1">
                    <svg className="w-4 h-4 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                    </svg>
                    {exc.exceptionId}
                  </span>
                  <span className="text-xs font-bold bg-red-50 text-red-700 border border-red-200 px-2.5 py-0.5 uppercase tracking-wider font-mono">
                    {exc.exceptionType.replace(/_/g, " ")}
                  </span>
                  <span className="text-xs font-mono text-slate-500">
                    Task: {exc.iwmsTaskId || exc.dtTaskId}
                  </span>
                </div>
                <div className="flex items-center gap-2 font-mono text-xs">
                  <span>Confidence: <strong>{(exc.confidence * 100).toFixed(0)}%</strong></span>
                  <span
                    className={`px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider border ${
                      exc.status === "OPEN"
                        ? "bg-red-500 text-white border-red-400 animate-pulse"
                        : exc.status === "ACCEPTED"
                        ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                        : "bg-slate-100 text-slate-500 border-slate-200"
                    }`}
                  >
                    {exc.status}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 font-mono text-xs">
                <div className="bg-slate-50 border border-slate-200 p-4 space-y-1">
                  <span className="text-slate-500 font-sans text-[10px] uppercase font-bold tracking-wider block">
                    iWMS EXPECTED PARAMETERS
                  </span>
                  <div className="text-emerald-700 font-bold">
                    Bin Location: {exc.expected?.bin || "BIN-A1-02"}
                  </div>
                  <div className="text-slate-700">
                    Operator: {exc.expected?.operator || "EMP-105"}
                  </div>
                  <div className="text-slate-700">
                    Expected Qty: {exc.expected?.quantity || 120} BOX
                  </div>
                </div>

                <div className="bg-red-50 border border-red-200 p-4 space-y-1">
                  <span className="text-red-700 font-sans text-[10px] uppercase font-bold tracking-wider block">
                    CAMERA AI DETECTED ACTUALS
                  </span>
                  <div className="text-red-600 font-bold">
                    Bin Location: {exc.actual?.bin || "BIN-B2-05"}
                  </div>
                  <div className="text-slate-700">
                    Operator: {exc.actual?.operator || "EMP-105"}
                  </div>
                  <div className="text-slate-700">
                    Detected Qty: {exc.actual?.quantity || 120} BOX
                  </div>
                </div>
              </div>

              {exc.status === "OPEN" ? (
                <div className="flex flex-wrap items-center justify-between border-t border-slate-100 pt-4 gap-3">
                  <p className="text-xs text-slate-600 font-medium">
                    Warehouse Executive Action Required: Review discrepancy and choose to override accept or reject.
                  </p>
                  <div className="flex items-center gap-3">
                    <button
                      disabled={processingId === exc.exceptionId}
                      onClick={() => handleTriage(exc.exceptionId, "REJECT")}
                      className="bg-white border border-red-300 text-red-600 font-black text-xs px-5 py-2.5 uppercase tracking-wider hover:bg-red-50 transition-all shadow-xs"
                    >
                      [ REJECT DISCREPANCY ]
                    </button>
                    <button
                      disabled={processingId === exc.exceptionId}
                      onClick={() => handleTriage(exc.exceptionId, "ACCEPT")}
                      className="bg-[#06b6d4] border border-[#0891b2] text-white font-black text-xs px-5 py-2.5 uppercase tracking-wider hover:bg-[#0891b2] transition-all shadow-md"
                    >
                      [ ACCEPT OVERRIDE ]
                    </button>
                  </div>
                </div>
              ) : (
                <div className="border-t border-slate-100 pt-3 text-[10px] text-slate-500 font-mono flex justify-between">
                  <span>Resolved By: {exc.resolvedBy || "WE-SUP-01"}</span>
                  <span>Remarks: {exc.remarks || "Resolved"}</span>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
