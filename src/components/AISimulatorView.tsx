"use client";

import React, { useState } from "react";
import axios from "axios";
import PageTitle from "@/components/shared/PageTitle";

export default function AISimulatorView() {
  const [log, setLog] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  const [cameraId, setCameraId] = useState("CAM-PUT-01");
  const [vehicleNumber, setVehicleNumber] = useState("KL08AB1234");
  const [targetBin, setTargetBin] = useState("BIN-A1-02");
  const [operator, setOperator] = useState("EMP-105");
  const [sku, setSku] = useState("SKU-1001");
  const [quantity, setQuantity] = useState(120);

  const addLog = (msg: string) => {
    setLog((prev) => [`[${new Date().toLocaleTimeString()}] ${msg}`, ...prev]);
  };

  const triggerDockAllocationSim = async () => {
    try {
      setLoading(true);
      addLog(`Sending test Dock Allocation payload from iWMS to DT...`);
      const payload = {
        event: "DOCK_ALLOCATED",
        transactionId: `TRX-${Date.now().toString().slice(-5)}`,
        gatePassNumber: `GP-IN-${Date.now().toString().slice(-4)}`,
        lorryReceiptNumber: `LR-${Date.now().toString().slice(-4)}`,
        vehicle: {
          number: vehicleNumber,
          type: "TRUCK",
          color: "WHITE",
          make: "TATA",
        },
        transactionType: "INBOUND",
        dock: {
          dockId: "DOCK-01",
          dockNumber: "DOCK-01",
        },
        supplier: { id: "SUP-001", name: "ABC Supplier" },
        document: { poNumber: "PO-10001", invoiceNumber: "INV-10001" },
        expectedArrival: new Date().toISOString(),
      };

      const res = await axios.post("/api/integration/iwms/dock-allocation", payload);
      if (res.data?.status) {
        addLog(`SUCCESS: Active Monitoring Session Created: ${res.data.sessionId}`);
      }
    } catch (err: any) {
      addLog(`ERROR: Dock Allocation Error: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const triggerANPRScanSim = async () => {
    try {
      setLoading(true);
      addLog(`Simulating CAM-GATE-01 ANPR Camera detection for Vehicle ${vehicleNumber}...`);
      const payload = {
        cameraId: "CAM-GATE-01",
        eventType: "ANPR_SCAN",
        detectedEntities: {
          vehicleNumber,
        },
        confidence: 0.98,
      };
      const res = await axios.post("/api/integration/camera/events", payload);
      if (res.data?.status) {
        addLog(`SUCCESS: ANPR Verified! Session status updated and dock verification triggered.`);
      }
    } catch (err: any) {
      addLog(`ERROR: ANPR Vision Trigger Error: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const triggerCreateETaskSim = async () => {
    try {
      setLoading(true);
      addLog(`Sending test Putaway eTask from iWMS to DT...`);
      const payload = {
        iwmsTaskId: `ET-${Date.now().toString().slice(-4)}`,
        transactionId: `TRX-${Date.now().toString().slice(-5)}`,
        taskType: "PUTAWAY",
        expected: {
          operator,
          sku,
          quantity: Number(quantity),
          uom: "BOX",
          sourceZone: "STAGING-01",
          destinationBin: targetBin,
        },
        gatePass: "GP-IN-000123",
      };

      const res = await axios.post("/api/integration/iwms/tasks", payload);
      if (res.data?.status) {
        addLog(`SUCCESS: DT Monitoring Task Created: ${res.data.dtTaskId} (Expected Bin: ${targetBin})`);
      }
    } catch (err: any) {
      addLog(`ERROR: Create eTask Error: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const triggerPutawayMatchSim = async () => {
    try {
      setLoading(true);
      addLog(`Simulating ${cameraId} Camera Detection: Operator ${operator} placing SKU ${sku} into CORRECT Bin ${targetBin}...`);
      const payload = {
        cameraId,
        eventType: "PUTAWAY_DETECTION",
        detectedEntities: {
          operator,
          sku,
          quantity: Number(quantity),
          targetBin,
        },
        confidence: 0.96,
      };

      const res = await axios.post("/api/integration/camera/events", payload);
      if (res.data?.status) {
        addLog(`SUCCESS: ${res.data.message} (Result: ${res.data.result})`);
      }
    } catch (err: any) {
      addLog(`ERROR: Putaway Match Vision Trigger Error: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const triggerPutawayWrongBinSim = async () => {
    try {
      setLoading(true);
      const wrongBin = "BIN-B2-05";
      addLog(`Simulating ${cameraId} Camera Detection: Operator ${operator} placing SKU ${sku} into WRONG Bin ${wrongBin}!`);
      const payload = {
        cameraId,
        eventType: "PUTAWAY_DETECTION",
        detectedEntities: {
          operator,
          sku,
          quantity: Number(quantity),
          targetBin: wrongBin,
        },
        confidence: 0.94,
      };

      const res = await axios.post("/api/integration/camera/events", payload);
      if (res.data?.status) {
        addLog(`EXCEPTION GENERATED: ${res.data.message} (Result: ${res.data.result})`);
      }
    } catch (err: any) {
      addLog(`ERROR: Putaway Exception Trigger Error: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full space-y-6">
      {/* Header Banner - Matches iWMS PageTitle */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200 pb-5">
        <div>
          <PageTitle primary="INTERACTIVE AI VISION" secondary="EVENT SIMULATOR" />
          <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mt-1">
            Simulate camera vision triggers live without physical RTSP hardware to test end-to-end integration.
          </p>
        </div>
        <div className="inline-flex items-center gap-2 bg-[#ecfeff] border border-[#06b6d4]/40 px-3 py-1.5 text-xs font-mono font-bold text-[#0891b2]">
          <span className="w-2.5 h-2.5 bg-cyan-500 rounded-full animate-ping" />
          <span>VISION TEST BENCH</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Quick Action Triggers */}
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 p-6 space-y-4 shadow-xs">
            <h3 className="text-xs font-black uppercase tracking-wider text-slate-800 flex items-center gap-2">
              <span className="h-3 w-1 bg-[#06b6d4]" />
              1. Preset Workflow Actions
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                disabled={loading}
                onClick={triggerDockAllocationSim}
                className="bg-slate-50 border border-slate-200 text-slate-800 text-xs font-bold p-3 text-left hover:border-[#06b6d4] hover:bg-[#ecfeff] transition-all"
              >
                <span className="block font-black text-slate-900 flex items-center gap-2">
                  <svg className="w-4 h-4 text-[#06b6d4]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17a2 2 0 11-4 0 2 2 0 014 0zM19 17a2 2 0 11-4 0 2 2 0 014 0zM13 16V6a1 1 0 00-1-1H4a1 1 0 00-1 1v10a1 1 0 001 1h1m8-1a1 1 0 01-1 1H9m4-1V8a1 1 0 011-1h2.586a1 1 0 01.707.293l2.414 2.414a1 1 0 01.293.707V16a1 1 0 01-1 1h-1m-6-1a1 1 0 001 1h1M5 17h5" />
                  </svg>
                  Dock Allocation Call
                </span>
                <span className="text-[10px] text-slate-500 block mt-1">
                  iWMS → DT session creation
                </span>
              </button>

              <button
                disabled={loading}
                onClick={triggerANPRScanSim}
                className="bg-slate-50 border border-slate-200 text-slate-800 text-xs font-bold p-3 text-left hover:border-[#06b6d4] hover:bg-[#ecfeff] transition-all"
              >
                <span className="block font-black text-slate-900 flex items-center gap-2">
                  <svg className="w-4 h-4 text-[#06b6d4]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                  </svg>
                  ANPR Gate Scan
                </span>
                <span className="text-[10px] text-slate-500 block mt-1">
                  Camera ANPR truck match
                </span>
              </button>

              <button
                disabled={loading}
                onClick={triggerCreateETaskSim}
                className="bg-slate-50 border border-slate-200 text-slate-800 text-xs font-bold p-3 text-left hover:border-[#06b6d4] hover:bg-[#ecfeff] transition-all"
              >
                <span className="block font-black text-slate-900 flex items-center gap-2">
                  <svg className="w-4 h-4 text-[#06b6d4]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                  </svg>
                  Create Putaway eTask
                </span>
                <span className="text-[10px] text-slate-500 block mt-1">
                  iWMS → DT task contract
                </span>
              </button>

              <button
                disabled={loading}
                onClick={triggerPutawayMatchSim}
                className="bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs font-bold p-3 text-left hover:bg-emerald-100 transition-all"
              >
                <span className="block font-black text-emerald-700 flex items-center gap-2">
                  <svg className="w-4 h-4 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                  </svg>
                  Simulate Correct Putaway
                </span>
                <span className="text-[10px] text-emerald-600 block mt-1">
                  Triggers MATCH & iWMS update
                </span>
              </button>
            </div>

            <div className="pt-2">
              <button
                disabled={loading}
                onClick={triggerPutawayWrongBinSim}
                className="w-full bg-red-50 border border-red-300 text-red-900 text-xs font-bold p-3 text-left hover:bg-red-100 transition-all"
              >
                <span className="block font-black text-red-700 flex items-center gap-2">
                  <svg className="w-4 h-4 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                  </svg>
                  Simulate Exception (Putaway in WRONG Bin B2-05)
                </span>
                <span className="text-[10px] text-red-600 block mt-1">
                  Triggers EXCEPTION alert in Exception Hub for Warehouse Executive review
                </span>
              </button>
            </div>
          </div>

          <div className="bg-white border border-slate-200 p-6 space-y-3 text-xs shadow-xs">
            <h3 className="text-xs font-black uppercase tracking-wider text-slate-800 flex items-center gap-2">
              <span className="h-3 w-1 bg-[#06b6d4]" />
              2. Custom Parameters
            </h3>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[10px] font-black uppercase text-slate-500 block">Camera ID</label>
                <input
                  type="text"
                  value={cameraId}
                  onChange={(e) => setCameraId(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 px-3 py-1.5 text-slate-800 font-mono text-xs mt-1 focus:border-[#06b6d4]"
                />
              </div>
              <div>
                <label className="text-[10px] font-black uppercase text-slate-500 block">Vehicle Number</label>
                <input
                  type="text"
                  value={vehicleNumber}
                  onChange={(e) => setVehicleNumber(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 px-3 py-1.5 text-slate-800 font-mono text-xs mt-1 focus:border-[#06b6d4]"
                />
              </div>
              <div>
                <label className="text-[10px] font-black uppercase text-slate-500 block">Target Bin</label>
                <input
                  type="text"
                  value={targetBin}
                  onChange={(e) => setTargetBin(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 px-3 py-1.5 text-slate-800 font-mono text-xs mt-1 focus:border-[#06b6d4]"
                />
              </div>
              <div>
                <label className="text-[10px] font-black uppercase text-slate-500 block">Operator ID</label>
                <input
                  type="text"
                  value={operator}
                  onChange={(e) => setOperator(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 px-3 py-1.5 text-slate-800 font-mono text-xs mt-1 focus:border-[#06b6d4]"
                />
              </div>
              <div>
                <label className="text-[10px] font-black uppercase text-slate-500 block">SKU Code</label>
                <input
                  type="text"
                  value={sku}
                  onChange={(e) => setSku(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 px-3 py-1.5 text-slate-800 font-mono text-xs mt-1 focus:border-[#06b6d4]"
                />
              </div>
              <div>
                <label className="text-[10px] font-black uppercase text-slate-500 block">Quantity</label>
                <input
                  type="number"
                  value={quantity}
                  onChange={(e) => setQuantity(Number(e.target.value))}
                  className="w-full bg-slate-50 border border-slate-200 px-3 py-1.5 text-slate-800 font-mono text-xs mt-1 focus:border-[#06b6d4]"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Live Terminal Output */}
        <div className="bg-slate-900 border border-slate-700 p-5 font-mono flex flex-col justify-between h-[480px] shadow-xs text-slate-200">
          <div>
            <div className="flex justify-between items-center border-b border-slate-800 pb-3 mb-3">
              <span className="text-xs font-black uppercase tracking-wider text-[#06b6d4] flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                Live Simulation Output Terminal
              </span>
              <button
                onClick={() => setLog([])}
                className="text-[10px] text-slate-400 hover:text-white uppercase font-bold"
              >
                Clear Log
              </button>
            </div>
            <div className="space-y-2 text-xs overflow-y-auto max-h-[380px] pr-2">
              {log.length === 0 ? (
                <div className="text-slate-500 italic text-[11px] pt-16 text-center font-sans">
                  Click any button on the left to trigger simulated camera vision events and observe real-time engine decisions...
                </div>
              ) : (
                log.map((line, idx) => (
                  <div
                    key={idx}
                    className={`p-2 rounded text-[11px] border leading-relaxed ${
                      line.includes("SUCCESS")
                        ? "bg-emerald-950/60 border-emerald-700/80 text-emerald-300"
                        : line.includes("EXCEPTION") || line.includes("ERROR")
                        ? "bg-red-950/60 border-red-700/80 text-red-300"
                        : "bg-slate-950 border-slate-800 text-slate-300"
                    }`}
                  >
                    {line}
                  </div>
                ))
              )}
            </div>
          </div>
          <div className="border-t border-slate-800 pt-3 text-[10px] text-slate-500 flex justify-between">
            <span>DT Engine Port: 3001</span>
            <span>Target iWMS Webhook: http://localhost:3000</span>
          </div>
        </div>
      </div>
    </div>
  );
}
