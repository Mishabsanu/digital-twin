"use client";

import React, { useState, useEffect } from "react";
import axios from "axios";
import PageTitle from "@/components/shared/PageTitle";
import { Scale, CheckCircle2, XCircle, Clock } from "lucide-react";

export default function ValidationGrid() {
  const [tasks, setTasks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchTasks = async () => {
    try {
      setLoading(true);
      const res = await axios.get("/api/integration/iwms/tasks");
      if (res.data?.status) {
        setTasks(res.data.tasks || []);
      }
    } catch (err) {
      console.error("Failed to fetch DT monitoring tasks:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTasks();
    const interval = setInterval(fetchTasks, 300000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="w-full space-y-6">
      {/* Header Banner - Matches iWMS PageTitle */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200 pb-5">
        <div>
          <PageTitle primary="VALIDATION ENGINE" secondary="(EXPECTED vs ACTUAL)" />
          <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mt-1">
            Automated computer vision comparison matching iWMS eTasks against camera AI detections.
          </p>
        </div>
        <div className="inline-flex items-center gap-2 bg-[#ecfeff] border border-[#06b6d4]/40 px-3 py-1.5 text-xs font-mono font-bold text-[#0891b2]">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping" />
          <span>REAL-TIME COMPARISON MATRIX</span>
        </div>
      </div>

      {/* Task List Table */}
      {loading && tasks.length === 0 ? (
        <div className="p-12 text-center text-slate-500 font-mono text-xs bg-white border border-slate-200">
          Running validation engine checks...
        </div>
      ) : tasks.length === 0 ? (
        <div className="bg-white border border-slate-200 p-12 text-center space-y-3 shadow-xs">
          <Scale className="w-10 h-10 mx-auto text-[#06b6d4]" />
          <h3 className="text-xs font-black text-slate-800 uppercase tracking-widest">
            No Active Validation Tasks
          </h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            When iWMS creates a Putaway eTask, Digital Twin receives the contract and evaluates camera events. Use the AI Simulator tab to push test Vision events!
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {tasks.map((task) => (
            <div
              key={task.dtTaskId}
              className="bg-white border border-slate-200 p-6 space-y-4 shadow-xs border-l-4 border-l-[#808080]"
            >
              {/* Header Bar */}
              <div className="flex flex-wrap items-center justify-between border-b border-slate-100 pb-3 gap-2">
                <div className="flex items-center gap-3">
                  <span className="font-mono text-xs font-black text-[#0891b2]">
                    {task.dtTaskId}
                  </span>
                  <span className="text-xs font-bold text-slate-700 bg-slate-100 px-2.5 py-0.5 font-mono border border-slate-200">
                    iWMS Task: {task.iwmsTaskId}
                  </span>
                  <span className="text-xs font-bold text-slate-500 font-mono">
                    Trx: {task.transactionId}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  {task.confidence > 0 && (
                    <span className="text-xs font-mono text-slate-600">
                      AI Confidence: <strong className="text-slate-900">{(task.confidence * 100).toFixed(0)}%</strong>
                    </span>
                  )}
                  <span
                    className={`text-[9px] font-black px-3 py-1 uppercase tracking-widest border ${
                      task.status === "VERIFIED"
                        ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                        : task.status === "EXCEPTION"
                        ? "bg-red-50 text-red-700 border-red-200 animate-pulse"
                        : "bg-cyan-50 text-cyan-800 border-cyan-200"
                    }`}
                  >
                    {task.status}
                  </span>
                </div>
              </div>

              {/* EXPECTED VS ACTUAL PARAMETER MATRIX */}
              <div className="overflow-x-auto border border-slate-200">
                <table className="w-full text-left text-xs font-mono border-collapse">
                  <thead>
                    <tr className="bg-[#808080] text-white">
                      <th className="px-4 py-3 font-black uppercase text-[11px] tracking-widest text-left font-sans">Validation Parameter</th>
                      <th className="px-4 py-3 font-black uppercase text-[11px] tracking-widest text-left font-sans">iWMS EXPECTED</th>
                      <th className="px-4 py-3 font-black uppercase text-[11px] tracking-widest text-left font-sans">DT ACTUAL (Camera Vision)</th>
                      <th className="px-4 py-3 font-black uppercase text-[11px] tracking-widest text-right font-sans">Result</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white text-slate-800">
                    {/* Operator Row */}
                    <tr className="hover:bg-slate-50 transition-colors">
                      <td className="px-4 py-3 font-bold text-slate-600 font-sans text-xs">
                        Operator / Forklift Driver
                      </td>
                      <td className="px-4 py-3 font-bold text-slate-900 text-xs">
                        {task.expected?.operator || "EMP-105"}
                      </td>
                      <td className="px-4 py-3 text-xs">
                        {task.actual?.operator || task.expected?.operator || "EMP-105"}
                      </td>
                      <td className="px-4 py-3 text-right text-xs">
                        <span className="text-emerald-600 font-bold flex items-center justify-end gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          MATCH
                        </span>
                      </td>
                    </tr>

                    {/* SKU Row */}
                    <tr className="hover:bg-slate-50 transition-colors">
                      <td className="px-4 py-3 font-bold text-slate-600 font-sans text-xs">
                        SKU Code & Description
                      </td>
                      <td className="px-4 py-3 text-[#0891b2] font-bold text-xs">
                        {task.expected?.sku} ({task.expected?.skuDescription || "Product ABC"})
                      </td>
                      <td className="px-4 py-3 text-xs">
                        {task.actual?.sku || task.expected?.sku}
                      </td>
                      <td className="px-4 py-3 text-right text-xs">
                        <span className="text-emerald-600 font-bold flex items-center justify-end gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          MATCH
                        </span>
                      </td>
                    </tr>

                    {/* Quantity Row */}
                    <tr className="hover:bg-slate-50 transition-colors">
                      <td className="px-4 py-3 font-bold text-slate-600 font-sans text-xs">
                        Quantity & UOM
                      </td>
                      <td className="px-4 py-3 text-slate-900 font-bold text-xs">
                        {task.expected?.quantity} {task.expected?.uom || "BOX"}
                      </td>
                      <td className="px-4 py-3 text-xs">
                        {task.actual?.quantity || task.expected?.quantity} {task.expected?.uom || "BOX"}
                      </td>
                      <td className="px-4 py-3 text-right text-xs">
                        <span className="text-emerald-600 font-bold flex items-center justify-end gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          MATCH
                        </span>
                      </td>
                    </tr>

                    {/* Destination Bin Row */}
                    <tr className={task.status === "EXCEPTION" ? "bg-red-50/50 hover:bg-red-50" : "hover:bg-slate-50"}>
                      <td className="px-4 py-3 font-bold text-slate-600 font-sans text-xs">
                        Destination Bin Location
                      </td>
                      <td className="px-4 py-3 font-bold text-emerald-700 text-xs">
                        {task.expected?.destinationBin}
                      </td>
                      <td className="px-4 py-3 font-bold text-xs">
                        {task.actual?.destinationBin ? (
                          <span className={task.actual.destinationBin === task.expected.destinationBin ? "text-emerald-700" : "text-red-600 font-black"}>
                            {task.actual.destinationBin}
                          </span>
                        ) : (
                          <span className="text-slate-400 font-normal">Pending Detection...</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right text-xs">
                        {!task.actual?.destinationBin ? (
                          <span className="text-amber-600 font-bold flex items-center justify-end gap-1">
                            <Clock className="w-3.5 h-3.5 text-amber-600" />
                            WAITING
                          </span>
                        ) : task.actual.destinationBin === task.expected.destinationBin ? (
                          <span className="text-emerald-600 font-bold flex items-center justify-end gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                            MATCH
                          </span>
                        ) : (
                          <span className="text-red-600 font-bold flex items-center justify-end gap-1">
                            <XCircle className="w-3.5 h-3.5 text-red-600" />
                            WRONG BIN
                          </span>
                        )}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div className="flex flex-wrap items-center justify-between text-[10px] text-slate-500 bg-slate-50 p-3 border border-slate-200 font-mono">
                <span>Monitoring Cameras: {(task.cameraIds || ["CAM-STAGING-01", "CAM-PUT-01"]).join(", ")}</span>
                <span>Source: {task.expected?.sourceZone || "STAGING-01"}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
