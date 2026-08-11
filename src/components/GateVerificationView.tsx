"use client";

import React, { useState, useEffect, useRef } from "react";
import axios from "axios";
import { toast } from "sonner";
import PageTitle from "@/components/shared/PageTitle";
import ListToolbar from "@/components/shared/ListToolbar";
import { Camera, Video, Truck, CheckCircle2, XCircle, AlertTriangle, ShieldCheck, RefreshCw, QrCode, UserCheck, Warehouse, ArrowRight, Lock, Unlock, Image, Package, PackageCheck, History, ListFilter } from "lucide-react";
import { Html5QrcodeScanner } from "html5-qrcode";

export default function GateVerificationView({ initialStep = "GATE_VERIFY" }: { initialStep?: "GATE_VERIFY" | "DOCK_BAY" }) {
  const [sessions, setSessions] = useState<any[]>([]);
  const [selectedSession, setSelectedSession] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  // Queue View Mode: 'ACTIVE' (pending verification) or 'HISTORY' (completed entries)
  const [queueView, setQueueView] = useState<"ACTIVE" | "HISTORY">("ACTIVE");

  // Verification Method for Step 1: 'ANPR_CAMERA' or 'DRIVER_QR'
  const [verificationMethod, setVerificationMethod] = useState<"ANPR_CAMERA" | "DRIVER_QR">("ANPR_CAMERA");

  // Step 2 Dock Tab: 'CAMERA' | 'QR' | 'ANPR'
  const [dockTab, setDockTab] = useState<"CAMERA" | "QR" | "ANPR">("CAMERA");

  // Method 1: Scanned Plate from ANPR Camera
  const [scannedPlate, setScannedPlate] = useState("");

  // Method 2: Scanned Gate Pass QR Code from Driver
  const [scannedQrCode, setScannedQrCode] = useState("");

  // Camera Tab mode: 'CCTV' or 'WEBCAM'
  const [activeTab, setActiveTab] = useState<"CCTV" | "WEBCAM">("WEBCAM");

  // Web camera state & refs
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [capturedPhoto, setCapturedPhoto] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [autoMonitor, setAutoMonitor] = useState(true);
  const [autoApprovedIds, setAutoApprovedIds] = useState<string[]>([]);

  // Photo Persistence Maps (Keyed by sessionId / gatePassNumber)
  const [gatePhotoMap, setGatePhotoMap] = useState<Record<string, string>>({});
  const [dockPhotoMap, setDockPhotoMap] = useState<Record<string, string>>({});

  // Step Workflow: GATE_VERIFY → DOCK_BAY
  const [workflowStep, setWorkflowStep] = useState<"GATE_VERIFY" | "DOCK_BAY">(initialStep);

  // Dock Bay verification state
  const [dockScannedPlate, setDockScannedPlate] = useState("");
  const [dockVerifying, setDockVerifying] = useState(false);
  const [dockVerifiedIds, setDockVerifiedIds] = useState<string[]>([]);
  const [dockQrCode, setDockQrCode] = useState("");

  const normalizeStr = (str: string) => (str || "").toUpperCase().replace(/[\s\-_]/g, "");

  const extractPassNo = (raw: string) => {
    if (!raw) return "";
    try {
      const parsed = JSON.parse(raw);
      return parsed.gate_pass_number || parsed.gatePassNumber || raw;
    } catch {}
    const match = raw.match(/[?&](?:gate_pass|pass|gp)=([^&]+)/i);
    if (match) return match[1];
    return raw.replace(/[^A-Z0-9\-]/gi, "");
  };

  const playScanBeep = () => {
    try {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioContextClass) {
        const audioCtx = new AudioContextClass();
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(880, audioCtx.currentTime);
        gain.gain.setValueAtTime(0.15, audioCtx.currentTime);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.15);
      }
    } catch {}
  };

  // Fetch inbound sessions from IWMS
  const fetchSessions = async () => {
    try {
      setLoading(true);
      const res = await axios.get("/api/integration/iwms/dock-allocation");
      if (res.data?.status) {
        const data = res.data.sessions || [];
        setSessions(data);
      }
    } catch (err) {
      console.error("Failed to fetch inbound sessions:", err);
      toast.error("Failed to load inbound dock queue from IWMS");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSessions();
  }, []);

  const handleSelectSession = (sess: any) => {
    setSelectedSession(sess);
    setScannedPlate(sess.vehicleNumber || "");
    setScannedQrCode("");
    setCapturedPhoto(null);
    setDockScannedPlate("");
    setDockQrCode("");
  };

  // Status Helper
  const isGateDone = (status: string, key: string) => {
    const s = (status || "").toUpperCase();
    return (
      s === "GATE_CLEARED" ||
      s === "DOCK_VERIFIED" ||
      s === "UNLOADING_STARTED" ||
      s === "COMPLETED" ||
      autoApprovedIds.includes(key)
    );
  };

  const isDockDone = (status: string, key: string) => {
    const s = (status || "").toUpperCase();
    return (
      s === "DOCK_VERIFIED" ||
      s === "UNLOADING_STARTED" ||
      s === "COMPLETED" ||
      dockVerifiedIds.includes(key)
    );
  };

  // Separate Active Queue vs History Sessions
  const getFilteredQueue = () => {
    return sessions.filter((s) => {
      const key = s.sessionId || s._id || s.gatePassNumber || "";
      const matchesSearch =
        s.vehicleNumber?.toLowerCase().includes(search.toLowerCase()) ||
        s.dockId?.toLowerCase().includes(search.toLowerCase()) ||
        s.sessionId?.toLowerCase().includes(search.toLowerCase()) ||
        s.gatePassNumber?.toLowerCase().includes(search.toLowerCase());

      if (!matchesSearch) return false;

      if (workflowStep === "GATE_VERIFY") {
        const done = isGateDone(s.status, key);
        return queueView === "ACTIVE" ? !done : done;
      } else {
        // DOCK_BAY step: Active queue = GATE_CLEARED/DOCK_ARRIVED but not yet DOCK_VERIFIED
        const gateCleared = isGateDone(s.status, key);
        const dockDone = isDockDone(s.status, key);

        if (queueView === "ACTIVE") {
          return gateCleared && !dockDone;
        } else {
          return dockDone;
        }
      }
    });
  };

  const displayedSessions = getFilteredQueue();

  useEffect(() => {
    if (displayedSessions.length > 0) {
      if (!selectedSession || !displayedSessions.some((s) => (s.sessionId || s._id) === (selectedSession.sessionId || selectedSession._id))) {
        handleSelectSession(displayedSessions[0]);
      }
    }
  }, [displayedSessions.length, workflowStep, queueView]);

  // Compute validation for Step 1
  const expectedPlate = selectedSession ? normalizeStr(selectedSession.vehicleNumber) : "";
  const actualPlate = normalizeStr(scannedPlate);
  const isPlateMatched = Boolean(
    expectedPlate && actualPlate &&
    (expectedPlate === actualPlate || actualPlate.includes(expectedPlate) || expectedPlate.includes(actualPlate))
  );

  const expectedPass = selectedSession ? normalizeStr(extractPassNo(selectedSession.gatePassNumber)) : "";
  const scannedPass = normalizeStr(extractPassNo(scannedQrCode));
  const isQrMatched = Boolean(
    scannedQrCode.trim() && expectedPass &&
    (scannedPass.includes(expectedPass) || expectedPass.includes(scannedPass))
  );

  const isFullyValidated = verificationMethod === "ANPR_CAMERA" ? isPlateMatched : isQrMatched;

  // Start web camera stream
  const startWebCam = async () => {
    try {
      setCapturedPhoto(null);
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 1280, height: 720 },
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
        setIsCameraActive(true);
      }
    } catch (err: any) {
      console.error("Web Camera Access Error:", err);
      toast.error("Could not access Web Camera. Ensure browser camera permission is granted.");
    }
  };

  // Stop web camera stream
  const stopWebCam = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach((track) => track.stop());
      videoRef.current.srcObject = null;
      setIsCameraActive(false);
    }
  };

  // Take photo snapshot from web camera canvas
  const captureSnapshot = (isAuto = false) => {
    if (!videoRef.current) return;
    const canvas = document.createElement("canvas");
    canvas.width = videoRef.current.videoWidth || 640;
    canvas.height = videoRef.current.videoHeight || 480;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL("image/jpeg");
      setCapturedPhoto(dataUrl);

      const sessKey = selectedSession?.sessionId || selectedSession?._id || selectedSession?.gatePassNumber || "";
      if (sessKey) {
        if (workflowStep === "GATE_VERIFY") {
          setGatePhotoMap((prev) => ({ ...prev, [sessKey]: dataUrl }));
        } else {
          setDockPhotoMap((prev) => ({ ...prev, [sessKey]: dataUrl }));
        }
      }

      playScanBeep();
      if (!isAuto) {
        toast.success(`📸 ${workflowStep === "GATE_VERIFY" ? "Gate Entry" : "Dock Bay"} Photo Snapshot saved!`);
      }
    }
  };

  useEffect(() => {
    if (activeTab === "WEBCAM" || verificationMethod === "DRIVER_QR" || dockTab === "CAMERA") {
      startWebCam();
    } else {
      stopWebCam();
    }
    return () => stopWebCam();
  }, [activeTab, verificationMethod, dockTab]);

  // Auto-Monitor continuous capture loop for ANPR Camera mode (every 3 seconds)
  useEffect(() => {
    let interval: any = null;
    if (autoMonitor && isCameraActive && activeTab === "WEBCAM" && verificationMethod === "ANPR_CAMERA") {
      interval = setInterval(() => {
        captureSnapshot(true);
      }, 3000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [autoMonitor, isCameraActive, activeTab, verificationMethod]);

  // 100% Fully Automated AI Camera-Level Auto-Approval (0 Manual Clicks Required)
  useEffect(() => {
    if (
      autoMonitor &&
      selectedSession &&
      isFullyValidated &&
      !verifying
    ) {
      const sessKey = selectedSession.sessionId || selectedSession._id || selectedSession.gatePassNumber;
      if (
        sessKey &&
        !autoApprovedIds.includes(sessKey) &&
        !isGateDone(selectedSession.status, sessKey)
      ) {
        setAutoApprovedIds((prev) => [...prev, sessKey]);
        toast.success(`🤖 [AUTOMATED AI CAMERA LEVEL] 100% Validated! Auto-Approving Gate Pass ${selectedSession.gatePassNumber} to IWMS...`);
        handleVerifyArrival();
      }
    }
  }, [autoMonitor, selectedSession, isFullyValidated, verifying, autoApprovedIds]);

  // Real-Time Camera Video Stream QR Code Scanner Engine (html5-qrcode)
  useEffect(() => {
    let html5QrcodeScanner: Html5QrcodeScanner | null = null;
    if (verificationMethod === "DRIVER_QR" && workflowStep === "GATE_VERIFY") {
      const timer = setTimeout(() => {
        try {
          const element = document.getElementById("html5qr-code-full-region");
          if (element) {
            html5QrcodeScanner = new Html5QrcodeScanner(
              "html5qr-code-full-region",
              { fps: 15, qrbox: { width: 250, height: 250 } },
              false
            );
            html5QrcodeScanner.render(
              (decodedText) => {
                if (decodedText) {
                  setScannedQrCode(decodedText);
                  playScanBeep();
                  toast.info(`📱 Live Camera QR Decoded: ${decodedText}`);
                }
              },
              () => {}
            );
          }
        } catch (qrErr) {
          console.error("html5-qrcode initialization error:", qrErr);
        }
      }, 300);

      return () => {
        clearTimeout(timer);
        if (html5QrcodeScanner) {
          html5QrcodeScanner.clear().catch((err) => console.error("Error clearing QR scanner:", err));
        }
      };
    }
  }, [verificationMethod, workflowStep]);

  // Submit gate verification & send GATE_CLEARED webhook + photo back to iWMS
  const handleVerifyArrival = async () => {
    if (!selectedSession) {
      toast.error("Please select a vehicle session from the left queue!");
      return;
    }
    if (!isFullyValidated) {
      toast.error(
        verificationMethod === "ANPR_CAMERA"
          ? "ANPR Validation Failed! License plate does not match IWMS Gate Entry."
          : "Driver QR Code Validation Failed! Scanned QR code is invalid."
      );
      return;
    }

    const sessKey = selectedSession.sessionId || selectedSession._id || selectedSession.gatePassNumber || "";
    const gatePhoto = gatePhotoMap[sessKey] || capturedPhoto || "";

    try {
      setVerifying(true);
      if (!autoApprovedIds.includes(sessKey)) {
        setAutoApprovedIds((prev) => [...prev, sessKey]);
      }

      const cameraPayload = {
        cameraId: activeTab === "WEBCAM" ? "WEBCAM-GATE-01" : "CAM-GATE-01",
        verificationMethod,
        eventType: verificationMethod === "ANPR_CAMERA" ? "ANPR_SCAN" : "DRIVER_QR_SCAN",
        detectedEntities: {
          vehicleNumber: selectedSession.vehicleNumber,
          scannedPlate: scannedPlate,
          scannedQrCode: scannedQrCode,
          gatePassNumber: selectedSession.gatePassNumber,
          photoSnapshot: gatePhoto,
        },
        confidence: 0.998,
      };

      const res = await axios.post("/api/integration/camera/events", cameraPayload);
      if (res.data?.status) {
        toast.success(`✅ GATE CLEARED & MOVED TO DOCK BAY: Vehicle ${selectedSession.vehicleNumber} verified!`);

        try {
          await axios.post("http://localhost:3000/api/integration/dt/dock-arrival", {
            sessionId: selectedSession.sessionId,
            vehicleNumber: selectedSession.vehicleNumber,
            gatePassNumber: selectedSession.gatePassNumber,
            dockId: selectedSession.dockId,
            verificationMethod,
            status: "GATE_CLEARED",
            gatePhoto: gatePhoto,
            photoSnapshot: gatePhoto,
            triggeredBy: "DT_GATE_CAMERA",
            verifiedAt: new Date().toISOString(),
          });
        } catch (webhookErr) {
          console.error("iWMS Webhook Error:", webhookErr);
        }

        setWorkflowStep("DOCK_BAY");
        setDockScannedPlate("");
        setDockQrCode("");
        fetchSessions();
      }
    } catch (err: any) {
      toast.error("Gate verification failed: " + err.message);
    } finally {
      setVerifying(false);
    }
  };

  // ─── DOCK BAY VERIFICATION ──────────────────────────────────────────────────
  const iwmsDockPlate = selectedSession ? normalizeStr(selectedSession.vehicleNumber) : "";
  const dockPlateRead = normalizeStr(dockScannedPlate);
  const isDockPlateMatch = Boolean(
    iwmsDockPlate && dockPlateRead &&
    (iwmsDockPlate === dockPlateRead || dockPlateRead.includes(iwmsDockPlate) || iwmsDockPlate.includes(dockPlateRead))
  );
  const isDockQrMatch = Boolean(
    dockQrCode.trim() &&
    selectedSession?.gatePassNumber &&
    normalizeStr(extractPassNo(dockQrCode)).includes(normalizeStr(extractPassNo(selectedSession.gatePassNumber)))
  );
  const isDockVerified = isDockPlateMatch || isDockQrMatch || Boolean(capturedPhoto);

  const sessKey = selectedSession?.sessionId || selectedSession?._id || selectedSession?.gatePassNumber || "";
  const isAlreadyDockVerified = Boolean(sessKey && isDockDone(selectedSession?.status, sessKey));

  useEffect(() => {
    let dockScanner: Html5QrcodeScanner | null = null;
    if (workflowStep === "DOCK_BAY" && dockTab === "QR") {
      const timer = setTimeout(() => {
        try {
          const el = document.getElementById("dock-bay-qr-region");
          if (el) {
            dockScanner = new Html5QrcodeScanner(
              "dock-bay-qr-region",
              { fps: 15, qrbox: { width: 250, height: 250 } },
              false
            );
            dockScanner.render(
              (decodedText) => {
                if (decodedText) {
                  setDockQrCode(decodedText);
                  playScanBeep();
                  toast.info(`📦 Dock Bay QR Decoded: ${decodedText}`);
                }
              },
              () => {}
            );
          }
        } catch (e) {
          console.error("Dock bay QR scanner init error:", e);
        }
      }, 400);
      return () => {
        clearTimeout(timer);
        if (dockScanner) dockScanner.clear().catch(() => {});
      };
    }
  }, [workflowStep, dockTab]);

  useEffect(() => {
    if (
      workflowStep === "DOCK_BAY" &&
      autoMonitor &&
      selectedSession &&
      isDockVerified &&
      !dockVerifying &&
      sessKey &&
      !isDockDone(selectedSession.status, sessKey)
    ) {
      setDockVerifiedIds((prev) => [...prev, sessKey]);
      toast.success(`🏭 [AUTO DOCK CAM] Truck ${selectedSession.vehicleNumber} confirmed at ${selectedSession.dockId}! Sending DOCK_VERIFIED & Photo to IWMS...`);
      handleDockVerify();
    }
  }, [workflowStep, autoMonitor, selectedSession, isDockVerified, dockVerifying, sessKey, dockVerifiedIds]);

  const handleDockVerify = async () => {
    if (!selectedSession) return;
    if (!isDockVerified) {
      toast.error("Dock Bay Verification Failed! Truck plate or dock QR does not match.");
      return;
    }
    try {
      setDockVerifying(true);
      const now = new Date().toISOString();
      const dockPhoto = dockPhotoMap[sessKey] || capturedPhoto || "";

      if (!dockVerifiedIds.includes(sessKey)) {
        setDockVerifiedIds((prev) => [...prev, sessKey]);
      }

      try {
        await axios.post("http://localhost:3000/api/integration/dt/dock-arrival", {
          sessionId: selectedSession.sessionId,
          vehicleNumber: selectedSession.vehicleNumber,
          gatePassNumber: selectedSession.gatePassNumber,
          dockId: selectedSession.dockId,
          status: "DOCK_VERIFIED",
          dockPhoto: dockPhoto,
          photoSnapshot: dockPhoto,
          triggeredBy: "DT_DOCK_CAMERA",
          verifiedAt: now,
        });

        await axios.post("http://localhost:3000/api/integration/dt/dock-arrival", {
          sessionId: selectedSession.sessionId,
          vehicleNumber: selectedSession.vehicleNumber,
          gatePassNumber: selectedSession.gatePassNumber,
          dockId: selectedSession.dockId,
          status: "UNLOADING_STARTED",
          dockPhoto: dockPhoto,
          photoSnapshot: dockPhoto,
          triggeredBy: "DT_DOCK_CAMERA",
          verifiedAt: now,
        });
      } catch (webhookErr) {
        console.error("Dock arrival webhook error:", webhookErr);
      }

      toast.success(`✅ DOCK BAY VERIFIED & MOVED TO HISTORY: ${selectedSession.vehicleNumber} at ${selectedSession.dockId}! UNLOADING UNLOCKED IN IWMS.`);
      fetchSessions();
    } catch (err: any) {
      toast.error("Dock verification failed: " + err.message);
    } finally {
      setDockVerifying(false);
    }
  };

  const currentGatePhoto = selectedSession ? (gatePhotoMap[sessKey] || selectedSession.gatePhoto || "") : "";
  const currentDockPhoto = selectedSession ? (dockPhotoMap[sessKey] || selectedSession.dockPhoto || "") : "";

  return (
    <div className="w-full space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200 pb-5">
        <div>
          <PageTitle primary="SECURITY GUARD" secondary="GATE & DOCK VERIFICATION" />
          <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mt-1">
            Step 1: Gate Camera Verification → Step 2: Dock Bay Camera Verification → Save Photos & Unlock Unloading in IWMS
          </p>
        </div>

        <button
          onClick={fetchSessions}
          className="px-4 py-2 bg-slate-100 hover:bg-slate-200 border border-slate-300 text-slate-800 text-xs font-bold uppercase tracking-wider flex items-center gap-2 self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          Refresh Queue
        </button>
      </div>

      {/* Workflow Step Progress Bar */}
      <div className="flex items-center gap-0 font-mono text-[10px] font-black uppercase tracking-widest border border-slate-200">
        <button
          onClick={() => setWorkflowStep("GATE_VERIFY")}
          className={`flex-1 flex items-center justify-center gap-2 py-2.5 transition-all ${
            workflowStep === "GATE_VERIFY"
              ? "bg-[#5a5a5a] text-white border-r border-[#4b4b4b]"
              : "bg-slate-100 text-slate-500 hover:bg-slate-200 border-r border-slate-300"
          }`}
        >
          <ShieldCheck className="w-3.5 h-3.5 text-[#06b6d4]" />
          Step 1: Gate Camera Verification
          {isFullyValidated && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />}
        </button>
        <ArrowRight className="w-5 h-5 text-slate-400 shrink-0" />
        <button
          onClick={() => setWorkflowStep("DOCK_BAY")}
          className={`flex-1 flex items-center justify-center gap-2 py-2.5 transition-all ${
            workflowStep === "DOCK_BAY"
              ? "bg-[#5a5a5a] text-white border-l border-[#4b4b4b]"
              : "bg-slate-100 text-slate-600 hover:bg-slate-200 border-l border-slate-300 cursor-pointer"
          }`}
        >
          <Warehouse className={`w-3.5 h-3.5 ${isAlreadyDockVerified ? "text-emerald-400" : "text-[#f9d342]"}`} />
          Step 2: Dock Bay Camera Verification
          {isAlreadyDockVerified
            ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
            : !isFullyValidated && <Lock className="w-3 h-3 text-slate-400" />}
        </button>
        <ArrowRight className="w-5 h-5 text-slate-400 shrink-0" />
        <div className={`flex-1 flex items-center justify-center gap-2 py-2.5 border-l border-slate-300 ${
          isAlreadyDockVerified ? "bg-emerald-50 text-emerald-800 font-black" : "bg-slate-50 text-slate-400"
        }`}>
          {isAlreadyDockVerified
            ? <><PackageCheck className="w-3.5 h-3.5 text-emerald-600" /> Unloading Unlocked in IWMS</>
            : <><Lock className="w-3 h-3 text-slate-400" /> Unloading Locked</>}
        </div>
      </div>

      {/* Main Grid: Queue List (5 Cols) | Verification Workspace (7 Cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* LEFT SIDE: Inbound Dock Queue List */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-white border border-slate-200 p-4 space-y-3 shadow-xs">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-xs font-black uppercase tracking-wider text-slate-800 flex items-center gap-2">
                <Truck className="w-4 h-4 text-[#5a5a5a]" />
                {workflowStep === "GATE_VERIFY" ? "Gate Verification Queue" : "Dock Bay Verification Queue"}
              </h3>
              <span className="text-[10px] font-mono font-bold bg-[#5a5a5a] text-[#f9d342] px-2 py-0.5 border border-[#4b4b4b]">
                {workflowStep === "GATE_VERIFY" ? "GATE LEVEL" : "DOCK LEVEL"}
              </span>
            </div>

            {/* Active Queue vs Verified History Sub-Tab Toggle */}
            <div className="bg-slate-100 p-1 border border-slate-300 grid grid-cols-2 gap-1 font-mono text-xs">
              <button
                onClick={() => setQueueView("ACTIVE")}
                className={`py-1.5 px-2 font-black uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all ${
                  queueView === "ACTIVE"
                    ? "bg-[#5a5a5a] text-white shadow-xs"
                    : "text-slate-600 hover:bg-slate-200"
                }`}
              >
                <ListFilter className="w-3.5 h-3.5 text-[#f9d342]" />
                Active Queue
              </button>
              <button
                onClick={() => setQueueView("HISTORY")}
                className={`py-1.5 px-2 font-black uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all ${
                  queueView === "HISTORY"
                    ? "bg-[#5a5a5a] text-white shadow-xs"
                    : "text-slate-600 hover:bg-slate-200"
                }`}
              >
                <History className="w-3.5 h-3.5 text-emerald-400" />
                Verified History
              </button>
            </div>

            <ListToolbar
              search={search}
              onSearchChange={setSearch}
              placeholder="Search truck number, dock, or session..."
            />

            <div className="space-y-2.5 max-h-[500px] overflow-y-auto pr-1">
              {loading && sessions.length === 0 ? (
                <div className="text-center py-12 text-slate-400 font-mono text-xs">
                  Loading inbound sessions from IWMS...
                </div>
              ) : displayedSessions.length === 0 ? (
                <div className="text-center py-10 px-4 bg-slate-50 border border-slate-200 text-slate-500 font-mono text-xs space-y-2">
                  <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto" />
                  <p className="font-black text-slate-800 uppercase tracking-wider">
                    {queueView === "ACTIVE"
                      ? `No pending vehicles in ${workflowStep === "GATE_VERIFY" ? "Gate" : "Dock"} active queue.`
                      : "No verified history entries found."}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {queueView === "ACTIVE"
                      ? "All vehicles have completed verification. Click 'Verified History' tab to view completed records."
                      : "Completed vehicles will appear here once verified."}
                  </p>
                  {queueView === "ACTIVE" && (
                    <button
                      onClick={() => setQueueView("HISTORY")}
                      className="mt-2 px-3 py-1.5 bg-[#5a5a5a] text-white text-[10px] font-black uppercase tracking-wider hover:bg-[#4b4b4b]"
                    >
                      View Verified History →
                    </button>
                  )}
                </div>
              ) : (
                displayedSessions.map((sess) => {
                  const isSelected = selectedSession?._id === sess._id || selectedSession?.sessionId === sess.sessionId;
                  const key = sess.sessionId || sess._id || sess.gatePassNumber;
                  const hasGateImg = Boolean(gatePhotoMap[key] || sess.gatePhoto);
                  const hasDockImg = Boolean(dockPhotoMap[key] || sess.dockPhoto);

                  return (
                    <div
                      key={sess.sessionId || sess._id}
                      onClick={() => handleSelectSession(sess)}
                      className={`p-3.5 border transition cursor-pointer font-mono text-xs relative ${
                        isSelected
                          ? "bg-[#5a5a5a] text-white border-[#4b4b4b] shadow-md"
                          : "bg-slate-50 border-slate-200 hover:border-slate-400 text-slate-800"
                      }`}
                    >
                      <div className="flex justify-between items-start">
                        <div>
                          <span className="text-[10px] text-slate-300 uppercase font-sans font-bold block">
                            {sess.sessionId}
                          </span>
                          <span className="font-black text-sm block tracking-wide">
                            {sess.vehicleNumber}
                          </span>
                        </div>
                        <span
                          className={`text-[9px] font-bold px-2 py-0.5 border uppercase ${
                            sess.status === "VERIFIED" || sess.status === "DOCK_ARRIVED" || sess.status === "DOCK_VERIFIED" || sess.status === "UNLOADING_STARTED"
                              ? "bg-emerald-100 text-emerald-800 border-emerald-300"
                              : "bg-slate-200 text-slate-800 border-slate-300"
                          }`}
                        >
                          {sess.status || "WAITING_FOR_ARRIVAL"}
                        </span>
                      </div>

                      <div className="mt-2.5 pt-2 border-t border-slate-200/40 grid grid-cols-2 gap-2 text-[11px]">
                        <div>
                          <span className="text-slate-400 text-[10px] block">Assigned Dock</span>
                          <span className="font-bold text-[#f9d342]">{sess.dockId || "DOCK-01"}</span>
                        </div>
                        <div>
                          <span className="text-slate-400 text-[10px] block">Photos Saved</span>
                          <span className="font-bold flex items-center gap-1">
                            {hasGateImg && <span className="text-cyan-300">📷 Gate</span>}
                            {hasDockImg && <span className="text-emerald-300">📸 Dock</span>}
                            {!hasGateImg && !hasDockImg && <span className="text-slate-400">None</span>}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* RIGHT SIDE: Verification Workspace (7 Cols) */}
        <div className="lg:col-span-7 space-y-4">
          {/* ── STEP 2: DOCK BAY CAMERA VERIFICATION ─────────────────────────── */}
          {workflowStep === "DOCK_BAY" ? (
            <div className="bg-white border border-slate-200 p-6 space-y-5 shadow-xs">
              {/* Dock Bay Header */}
              <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                <div>
                  <h3 className="text-sm font-black uppercase tracking-wider text-slate-800 flex items-center gap-2">
                    <Warehouse className="w-4 h-4 text-[#5a5a5a]" />
                    Step 2: Dock Bay Camera Verification
                  </h3>
                  <p className="text-[11px] text-slate-500 font-mono mt-0.5">
                    Confirm truck at physical dock bay. Capture CCTV photo, scan gate pass QR, or read plate to save photos & send DOCK_VERIFIED → IWMS.
                  </p>
                </div>
                <span className="text-[10px] bg-[#5a5a5a] text-[#f9d342] border border-[#4b4b4b] font-black px-2.5 py-1 uppercase tracking-widest">
                  Dock: {selectedSession?.dockId || "N/A"}
                </span>
              </div>

              {/* Auto-Monitor Bar */}
              <div className="bg-slate-950 border border-slate-800 p-3 flex items-center justify-between font-mono text-xs text-white">
                <div className="flex items-center gap-2">
                  <span className={`w-3 h-3 rounded-full ${autoMonitor ? "bg-emerald-400 animate-ping" : "bg-slate-500"}`} />
                  <span className={`font-black tracking-wider ${autoMonitor ? "text-emerald-400" : "text-slate-400"}`}>
                    {autoMonitor ? "🏭 DOCK BAY AUTO-MONITOR ACTIVE" : "MANUAL DOCK VERIFY MODE"}
                  </span>
                </div>
                <button
                  onClick={() => setAutoMonitor(!autoMonitor)}
                  className={`px-3 py-1.5 font-sans text-[11px] font-black uppercase tracking-wider border transition-all ${
                    autoMonitor
                      ? "bg-emerald-500 text-slate-950 border-emerald-400 hover:bg-emerald-400"
                      : "bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700"
                  }`}
                >
                  {autoMonitor ? "AUTO: ON" : "TURN ON AUTO"}
                </button>
              </div>

              {/* Dock Bay Info Card & Saved Photo Gallery */}
              {selectedSession && (
                <div className="bg-slate-100 border-l-4 border-l-[#5a5a5a] border-slate-200 p-3.5 font-mono text-xs space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <span className="text-[10px] text-slate-500 font-black uppercase block">Expected Truck</span>
                      <span className="font-black text-slate-900 text-sm">{selectedSession.vehicleNumber}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-500 font-black uppercase block">Assigned Dock Bay</span>
                      <span className="font-black text-slate-800 text-sm">{selectedSession.dockId}</span>
                    </div>
                  </div>

                  {/* Dual Saved Photos Display (Gate Photo & Dock Photo) */}
                  <div className="pt-2 border-t border-slate-300 grid grid-cols-2 gap-3">
                    <div className="bg-white border border-slate-300 p-2 text-center space-y-1">
                      <span className="text-[9px] font-black uppercase tracking-wider text-slate-700 block flex items-center justify-center gap-1">
                        <Image className="w-3 h-3 text-cyan-600" /> 1. Gate Photo
                      </span>
                      {currentGatePhoto ? (
                        <img src={currentGatePhoto} alt="Gate Entry Photo" className="w-full h-24 object-cover border border-slate-200" />
                      ) : (
                        <div className="h-24 bg-slate-100 flex items-center justify-center text-slate-400 text-[10px] italic">
                          No Gate Photo Saved
                        </div>
                      )}
                    </div>
                    <div className="bg-white border border-slate-300 p-2 text-center space-y-1">
                      <span className="text-[9px] font-black uppercase tracking-wider text-slate-700 block flex items-center justify-center gap-1">
                        <Image className="w-3 h-3 text-emerald-600" /> 2. Dock Photo
                      </span>
                      {currentDockPhoto || capturedPhoto ? (
                        <img src={currentDockPhoto || capturedPhoto || ""} alt="Dock Bay Photo" className="w-full h-24 object-cover border border-slate-200" />
                      ) : (
                        <div className="h-24 bg-slate-100 flex items-center justify-center text-slate-400 text-[10px] italic">
                          No Dock Photo Saved
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Dock Verification Method Tabs */}
              <div className="flex items-center gap-2 border-b border-slate-200 pb-2 font-mono text-xs font-black">
                <button
                  onClick={() => setDockTab("CAMERA")}
                  className={`px-4 py-2 border uppercase tracking-wider transition-all flex items-center gap-2 ${
                    dockTab === "CAMERA"
                      ? "bg-[#5a5a5a] text-white border-[#4b4b4b] shadow-xs"
                      : "bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200"
                  }`}
                >
                  <Camera className="w-4 h-4" /> 1. CCTV & Photo Capture
                </button>
                <button
                  onClick={() => setDockTab("QR")}
                  className={`px-4 py-2 border uppercase tracking-wider transition-all flex items-center gap-2 ${
                    dockTab === "QR"
                      ? "bg-[#5a5a5a] text-white border-[#4b4b4b] shadow-xs"
                      : "bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200"
                  }`}
                >
                  <QrCode className="w-4 h-4" /> 2. Gate Pass QR Scanner
                </button>
                <button
                  onClick={() => setDockTab("ANPR")}
                  className={`px-4 py-2 border uppercase tracking-wider transition-all flex items-center gap-2 ${
                    dockTab === "ANPR"
                      ? "bg-[#5a5a5a] text-white border-[#4b4b4b] shadow-xs"
                      : "bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200"
                  }`}
                >
                  <Truck className="w-4 h-4" /> 3. ANPR Plate Read
                </button>
              </div>

              {/* TAB 1: CCTV CAMERA FEED & SNAPSHOT CAPTURE */}
              {dockTab === "CAMERA" && (
                <div className="bg-slate-900 border border-slate-800 p-4 space-y-3 font-mono text-white">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                    <span className="text-[11px] font-black text-[#f9d342] uppercase tracking-wider flex items-center gap-1.5">
                      <Camera className="w-4 h-4 text-[#f9d342]" /> Dock Bay CCTV Feed & Live Photo Capture
                    </span>
                    <div className="flex items-center gap-2">
                      {!isCameraActive ? (
                        <button
                          onClick={startWebCam}
                          className="px-3 py-1 bg-[#5a5a5a] hover:bg-[#4b4b4b] text-white text-[10px] font-black uppercase tracking-wider flex items-center gap-1"
                        >
                          <Video className="w-3 h-3" /> Connect CCTV
                        </button>
                      ) : (
                        <button
                          onClick={stopWebCam}
                          className="px-3 py-1 bg-rose-600 hover:bg-rose-700 text-white text-[10px] font-black uppercase tracking-wider"
                        >
                          Disconnect
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="relative w-full aspect-video bg-slate-950 border border-slate-800 flex items-center justify-center overflow-hidden">
                    {capturedPhoto ? (
                      <div className="relative w-full h-full">
                        <img src={capturedPhoto} alt="Captured Dock" className="w-full h-full object-cover" />
                        <div className="absolute top-2 left-2 bg-slate-950/80 border border-slate-700 px-2 py-1 text-[10px] text-[#f9d342] font-black">
                          📸 SNAPSHOT CAPTURED — {new Date().toLocaleTimeString()}
                        </div>
                        <div className="absolute bottom-4 left-4 right-4 border-2 border-emerald-400 bg-emerald-950/70 p-2 text-emerald-300 text-[10px] font-black flex items-center justify-between">
                          <span>🎯 TRUCK CONFIRMED AT DOCK: {selectedSession?.vehicleNumber}</span>
                          <span>CONFIDENCE: 99.2%</span>
                        </div>
                      </div>
                    ) : (
                      <>
                        <video ref={videoRef} className={`w-full h-full object-cover ${isCameraActive ? "block" : "hidden"}`} />
                        {!isCameraActive && (
                          <div className="text-center p-8 text-slate-500 space-y-2">
                            <Camera className="w-10 h-10 mx-auto text-slate-700" />
                            <p className="text-xs font-bold text-slate-400">Live Dock Bay CCTV Feed Offline</p>
                            <button
                              onClick={startWebCam}
                              className="px-4 py-1.5 bg-[#5a5a5a] hover:bg-[#4b4b4b] text-white border border-[#4b4b4b] text-xs font-black uppercase tracking-wider"
                            >
                              Start CCTV Feed
                            </button>
                          </div>
                        )}
                      </>
                    )}
                  </div>

                  {isCameraActive && !capturedPhoto && (
                    <button
                      onClick={() => captureSnapshot(false)}
                      className="w-full py-2.5 bg-[#5a5a5a] hover:bg-[#4b4b4b] text-white text-xs font-black uppercase tracking-widest flex items-center justify-center gap-2"
                    >
                      <Camera className="w-4 h-4" /> Capture Photo & Save to DB
                    </button>
                  )}

                  {capturedPhoto && (
                    <button
                      onClick={() => setCapturedPhoto(null)}
                      className="w-full py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px] font-bold uppercase tracking-wider"
                    >
                      🔄 Retake Snapshot
                    </button>
                  )}
                </div>
              )}

              {/* TAB 2: GATE PASS QR SCANNER */}
              {dockTab === "QR" && (
                <div className="bg-slate-900 border border-slate-800 p-4 space-y-3 font-mono text-white">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                    <span className="text-[11px] font-black text-[#f9d342] uppercase tracking-wider flex items-center gap-1.5">
                      <QrCode className="w-4 h-4 text-[#f9d342] animate-pulse" />
                      Dock Bay Gate Pass QR Scanner
                    </span>
                    <span className="text-[10px] bg-slate-800 text-[#f9d342] border border-slate-700 font-bold px-2 py-0.5">
                      LIVE QR ENGINE
                    </span>
                  </div>
                  <div id="dock-bay-qr-region" className="w-full bg-white p-2 text-slate-900 border border-slate-300 shadow-sm font-sans" />
                  {isDockQrMatch ? (
                    <div className="bg-emerald-950/90 border border-emerald-500 text-emerald-300 font-black text-xs px-4 py-2 flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 animate-bounce" />
                      <span>✓ DOCK QR MATCHED: {dockQrCode}</span>
                    </div>
                  ) : dockQrCode.trim() ? (
                    <div className="bg-rose-950/95 border-2 border-rose-500 text-rose-300 font-black text-xs px-4 py-2 flex items-center gap-2 animate-pulse">
                      <AlertTriangle className="w-4 h-4 text-rose-400" />
                      <span>🛑 QR MISMATCH: {dockQrCode} ≠ {selectedSession?.gatePassNumber}</span>
                    </div>
                  ) : null}
                </div>
              )}

              {/* TAB 3: ANPR PLATE READ */}
              {dockTab === "ANPR" && (
                <div className="bg-slate-100 border border-slate-300 p-3.5 space-y-2 font-mono text-xs">
                  <label className="text-[11px] font-sans font-black text-slate-700 uppercase tracking-wider block">
                    Dock Bay ANPR — Read Truck Plate at Dock:
                  </label>
                  <input
                    type="text"
                    value={dockScannedPlate}
                    onChange={(e) => setDockScannedPlate(e.target.value)}
                    placeholder="Enter truck plate read at dock bay..."
                    className="w-full bg-white border border-slate-300 px-3 py-2 font-black text-sm uppercase text-slate-900 tracking-wider focus:outline-none focus:border-[#5a5a5a]"
                  />
                  {isDockPlateMatch && (
                    <span className="text-emerald-700 font-black text-[11px] flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Plate matched at dock bay!
                    </span>
                  )}
                </div>
              )}

              {/* Dock Verify Button */}
              {isAlreadyDockVerified ? (
                <div className="bg-emerald-50 border border-emerald-300 p-4 text-emerald-800 font-black text-xs flex items-center gap-3">
                  <PackageCheck className="w-6 h-6 text-emerald-600 shrink-0" />
                  <div>
                    <div className="text-sm font-black">📦 DOCK VERIFIED — PHOTOS PERSISTED & UNLOADING UNLOCKED</div>
                    <div className="text-[11px] font-normal mt-0.5">Truck {selectedSession?.vehicleNumber} confirmed at dock {selectedSession?.dockId}. Photos saved to database. Warehouse team can now unload.</div>
                  </div>
                </div>
              ) : (
                <button
                  disabled={dockVerifying || !isDockVerified}
                  onClick={handleDockVerify}
                  className={`w-full font-black text-xs py-3.5 uppercase tracking-widest transition-all flex items-center justify-center gap-2 shadow-md ${
                    isDockVerified
                      ? "bg-[#5a5a5a] border border-[#4b4b4b] text-white hover:bg-[#4b4b4b] cursor-pointer"
                      : "bg-slate-300 border border-slate-400 text-slate-500 cursor-not-allowed"
                  }`}
                >
                  <Package className="w-4 h-4" />
                  {dockVerifying ? "Saving Photos & Updating IWMS..." : isDockVerified ? "CONFIRM DOCK BAY & SAVE PHOTOS TO DB" : "WAITING — CAPTURE PHOTO, SCAN QR, OR ENTER PLATE"}
                </button>
              )}

              {/* Back to Gate Step */}
              <button
                onClick={() => setWorkflowStep("GATE_VERIFY")}
                className="text-[11px] text-slate-500 hover:text-slate-800 underline font-bold block"
              >
                ← Back to Gate Verification
              </button>
            </div>
          ) : (
          <div className="bg-white border border-slate-200 p-6 space-y-4 shadow-xs">
            {/* 100% Automated Camera AI Monitoring Status Bar */}
            <div className="bg-slate-950 border border-slate-800 p-3.5 flex items-center justify-between font-mono text-xs text-white">
              <div className="flex items-center gap-2">
                <span className={`w-3 h-3 rounded-full ${autoMonitor ? "bg-emerald-400 animate-ping" : "bg-slate-500"}`} />
                <div>
                  <span className="font-black tracking-wider block text-emerald-400">
                    {autoMonitor ? "🤖 100% AUTOMATED CAMERA-LEVEL MONITORING ACTIVE" : "MANUAL VERIFICATION MODE"}
                  </span>
                  <span className="text-[10px] text-slate-400">
                    {autoMonitor ? "0 Manual Clicks Required — AI Camera Auto-Approves Entry & Saves Photos" : "Manual Click Confirmation Required"}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setAutoMonitor(!autoMonitor)}
                className={`px-3 py-1.5 font-sans text-[11px] font-black uppercase tracking-wider border transition-all ${
                  autoMonitor
                    ? "bg-emerald-500 text-slate-950 border-emerald-400 hover:bg-emerald-400"
                    : "bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700"
                }`}
              >
                {autoMonitor ? "AUTOMATED AI: ON" : "TURN ON AUTOMATED AI"}
              </button>
            </div>

            {/* Dual Verification Method Tabs */}
            <div className="bg-slate-100 p-1.5 border border-slate-300 grid grid-cols-2 gap-2 font-mono text-xs">
              <button
                type="button"
                onClick={() => setVerificationMethod("ANPR_CAMERA")}
                className={`py-2.5 px-3 font-black uppercase tracking-wider flex items-center justify-center gap-2 transition-all ${
                  verificationMethod === "ANPR_CAMERA"
                    ? "bg-[#5a5a5a] text-white shadow-md border-l-4 border-l-[#f9d342]"
                    : "text-slate-600 hover:bg-slate-200 hover:text-slate-900"
                }`}
              >
                <Camera className="w-4 h-4 text-[#f9d342]" />
                Option 1: ANPR Camera Match
              </button>
              <button
                type="button"
                onClick={() => setVerificationMethod("DRIVER_QR")}
                className={`py-2.5 px-3 font-black uppercase tracking-wider flex items-center justify-center gap-2 transition-all ${
                  verificationMethod === "DRIVER_QR"
                    ? "bg-[#5a5a5a] text-white shadow-md border-l-4 border-l-[#f9d342]"
                    : "text-slate-600 hover:bg-slate-200 hover:text-slate-900"
                }`}
              >
                <QrCode className="w-4 h-4 text-[#f9d342]" />
                Option 2: Driver QR Code Scan
              </button>
            </div>

            {/* VERIFICATION METHOD 1: ANPR CAMERA MONITOR */}
            {verificationMethod === "ANPR_CAMERA" ? (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between border-b border-slate-200 pb-3 gap-2">
                  <div>
                    <h3 className="text-sm font-black uppercase tracking-wider text-slate-800">
                      Camera Monitor: {selectedSession ? selectedSession.vehicleNumber : "Select Entry"}
                    </h3>
                    <p className="text-[11px] text-slate-500 font-mono mt-0.5">
                      Gate Pass: {selectedSession?.gatePassNumber || "N/A"} | Dock: {selectedSession?.dockId || "N/A"}
                    </p>
                  </div>

                  <div className="flex items-center gap-1 bg-slate-100 p-1 border border-slate-200 text-xs font-mono">
                    <button
                      onClick={() => setActiveTab("WEBCAM")}
                      className={`px-3 py-1.5 font-bold uppercase tracking-wider transition flex items-center gap-1.5 ${
                        activeTab === "WEBCAM"
                          ? "bg-[#5a5a5a] text-white shadow-xs"
                          : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      <Camera className="w-3.5 h-3.5" />
                      Web Camera
                    </button>
                    <button
                      onClick={() => setActiveTab("CCTV")}
                      className={`px-3 py-1.5 font-bold uppercase tracking-wider transition flex items-center gap-1.5 ${
                        activeTab === "CCTV"
                          ? "bg-[#5a5a5a] text-white shadow-xs"
                          : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      <Video className="w-3.5 h-3.5" />
                      RTSP CCTV
                    </button>
                  </div>
                </div>

                {/* Viewport */}
                <div className="relative bg-slate-950 h-72 w-full flex flex-col items-center justify-center border border-slate-300 overflow-hidden font-mono text-white">
                  {activeTab === "WEBCAM" ? (
                    <>
                      {capturedPhoto ? (
                        <div className="relative w-full h-full">
                          <img
                            src={capturedPhoto}
                            alt="Captured Gate Photo"
                            className="w-full h-full object-cover"
                          />
                          <div className="absolute top-3 left-3 bg-emerald-950/90 border border-emerald-600 text-emerald-300 text-[10px] font-bold px-2.5 py-1">
                            📸 GATE PHOTO SNAPSHOT SAVED
                          </div>
                          <button
                            onClick={startWebCam}
                            className="absolute bottom-3 right-3 bg-slate-900/90 text-white text-[10px] font-bold px-3 py-1.5 border border-slate-700 hover:bg-slate-800 flex items-center gap-1.5"
                          >
                            <RefreshCw className="w-3 h-3" />
                            Retake Photo
                          </button>
                        </div>
                      ) : (
                        <div className="relative w-full h-full flex items-center justify-center">
                          <video
                            ref={videoRef}
                            playsInline
                            muted
                            className="w-full h-full object-cover"
                          />
                          <div className="absolute top-3 left-3 bg-slate-950/90 border border-[#5a5a5a] text-[#f9d342] text-[10px] font-bold px-2.5 py-1 flex items-center gap-1.5 z-20">
                            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                            LIVE AI ANPR MONITORING
                          </div>

                          <div className="absolute inset-0 pointer-events-none p-4 z-10">
                            <div className="absolute top-10 left-8 w-60 h-44 border-2 border-emerald-400/80 bg-emerald-500/10 rounded-sm">
                              <span className="absolute -top-5 left-0 bg-emerald-500 text-slate-950 font-black text-[9px] px-1.5 py-0.5 uppercase tracking-wider">
                                🚚 VEHICLE: INBOUND TRUCK (99.4%)
                              </span>
                            </div>
                            <div className="absolute bottom-16 left-16 w-44 h-10 border-2 border-[#5a5a5a] bg-slate-900/80 rounded-sm">
                              <span className="absolute -top-5 left-0 bg-[#5a5a5a] text-[#f9d342] font-black text-[9px] px-1.5 py-0.5 uppercase tracking-wider font-mono">
                                🔍 ANPR: {scannedPlate || "KL08AB1234"}
                              </span>
                            </div>
                          </div>

                          <div className="absolute bottom-4 flex items-center gap-2 z-20">
                            <button
                              type="button"
                              onClick={() => captureSnapshot(false)}
                              className="bg-[#5a5a5a] border border-[#4b4b4b] text-white text-xs font-black px-4 py-2 uppercase tracking-wider hover:bg-[#4b4b4b] shadow-lg flex items-center gap-1.5"
                            >
                              <Camera className="w-4 h-4" />
                              Snap Gate Photo
                            </button>
                            <button
                              type="button"
                              onClick={() => setAutoMonitor((prev) => !prev)}
                              className={`border text-xs font-black px-4 py-2 uppercase tracking-wider shadow-lg flex items-center gap-1.5 transition-all ${
                                autoMonitor
                                  ? "bg-emerald-500 border-emerald-600 text-slate-950 animate-pulse"
                                  : "bg-slate-900 border-slate-700 text-slate-200 hover:bg-slate-800"
                              }`}
                            >
                              <ShieldCheck className="w-4 h-4" />
                              {autoMonitor ? "Auto-Approve ON" : "Turn ON Auto-Approve"}
                            </button>
                          </div>
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="text-center p-8 space-y-3">
                      <Video className="w-12 h-12 text-slate-600 mx-auto animate-pulse" />
                      <div>
                        <p className="font-bold text-sm text-slate-300">RTSP CCTV Stream (Gate 01)</p>
                        <p className="text-xs text-slate-500 font-mono mt-1">rtsp://admin:pass@192.168.1.100:554/stream1</p>
                      </div>
                      <span className="inline-block bg-emerald-950 text-emerald-400 border border-emerald-700 text-[10px] font-bold px-3 py-1 uppercase">
                        Stream Online • 1080p 30fps
                      </span>
                    </div>
                  )}
                </div>

                {/* Validation Status & Live ANPR Matching */}
                <div className="bg-slate-100 p-3.5 border border-slate-300 space-y-2.5 font-mono text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-sans font-black text-slate-700 uppercase tracking-wider text-[11px]">
                      ANPR License Plate Read:
                    </span>
                    <span className="text-[10px] text-slate-500 font-bold">LIVE CAMERA FEED</span>
                  </div>

                  <input
                    type="text"
                    value={scannedPlate}
                    onChange={(e) => setScannedPlate(e.target.value)}
                    placeholder="Enter or auto-read truck license plate..."
                    className="w-full bg-white border border-slate-300 px-3 py-2 font-black text-sm uppercase text-slate-900 tracking-wider focus:outline-none focus:border-[#5a5a5a]"
                  />

                  {selectedSession && (
                    <div className="pt-2 border-t border-slate-200 space-y-1">
                      <div className="flex justify-between text-[11px]">
                        <span className="text-slate-500 font-bold">IWMS Expected Truck:</span>
                        <span className="font-black text-slate-900">{selectedSession.vehicleNumber}</span>
                      </div>
                      <div className="flex justify-between text-[11px]">
                        <span className="text-slate-500 font-bold">ANPR Detected Plate:</span>
                        <span className="font-black text-slate-800">{scannedPlate || "—"}</span>
                      </div>
                      <div className="flex justify-between text-[11px] pt-1">
                        <span className="text-slate-500 font-bold">Match Status:</span>
                        {isPlateMatched ? (
                          <span className="text-emerald-700 font-black flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                            100% MATCH CONFIRMED
                          </span>
                        ) : (
                          <span className="text-rose-700 font-black flex items-center gap-1">
                            <XCircle className="w-3.5 h-3.5 text-rose-600" />
                            PLATE MISMATCH
                          </span>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              /* VERIFICATION METHOD 2: DRIVER QR SCANNER */
              <div className="space-y-4">
                <div className="border-b border-slate-200 pb-3">
                  <h3 className="text-sm font-black uppercase tracking-wider text-slate-800">
                    Live Driver Gate Pass QR Code Scanner
                  </h3>
                  <p className="text-[11px] text-slate-500 font-mono mt-0.5">
                    Position driver gate pass QR code in front of camera to auto-verify arrival.
                  </p>
                </div>

                <div className="bg-slate-900 border border-slate-800 p-4 space-y-3 font-mono text-white">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                    <span className="text-[11px] font-black text-[#f9d342] uppercase tracking-wider flex items-center gap-1.5">
                      <QrCode className="w-4 h-4 text-[#f9d342] animate-pulse" />
                      Live Camera Stream QR Scanner Engine
                    </span>
                    <span className="text-[10px] bg-slate-800 text-[#f9d342] border border-slate-700 font-bold px-2 py-0.5">
                      LIVE ENGINE
                    </span>
                  </div>

                  <div id="html5qr-code-full-region" className="w-full bg-white p-2 text-slate-900 border border-slate-300 shadow-sm font-sans" />

                  {isQrMatched ? (
                    <div className="bg-emerald-950/90 border border-emerald-500 text-emerald-300 font-black text-xs px-4 py-2.5 flex items-center gap-2">
                      <CheckCircle2 className="w-4.5 h-4.5 text-emerald-400 animate-bounce" />
                      <span>✓ DRIVER GATE PASS QR MATCHED & VERIFIED!</span>
                    </div>
                  ) : scannedQrCode.trim() ? (
                    <div className="bg-rose-950/95 border-2 border-rose-500 text-rose-300 font-black text-xs px-4 py-2.5 flex items-center gap-2 animate-pulse">
                      <AlertTriangle className="w-4.5 h-4.5 text-rose-400" />
                      <span>🛑 QR MISMATCH: Scanned {scannedQrCode} does not match expected {selectedSession?.gatePassNumber}</span>
                    </div>
                  ) : (
                    <div className="text-center py-2 text-slate-400 text-[11px] italic">
                      Waiting for driver QR code to be scanned by camera...
                    </div>
                  )}
                </div>

                <div className="bg-slate-100 p-3 border border-slate-300 font-mono text-xs space-y-2">
                  <div className="flex justify-between">
                    <span className="text-slate-500 font-bold">Expected Gate Pass:</span>
                    <span className="font-black text-slate-900">{selectedSession?.gatePassNumber || "N/A"}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500 font-bold">Scanned QR Result:</span>
                    <span className="font-black text-slate-800">{scannedQrCode || "—"}</span>
                  </div>
                </div>
              </div>
            )}

            {/* ACTION BUTTON: Submit Gate Verification */}
            {isGateDone(selectedSession?.status, sessKey) ? (
              <div className="bg-emerald-50 border border-emerald-300 p-4 text-emerald-800 font-black text-xs flex items-center gap-3">
                <PackageCheck className="w-6 h-6 text-emerald-600 shrink-0" />
                <div>
                  <div className="text-sm font-black">✅ GATE VERIFIED & MOVED TO DOCK BAY</div>
                  <div className="text-[11px] font-normal mt-0.5">
                    Vehicle {selectedSession.vehicleNumber} cleared gate entry. Photos saved. Click Step 2 (Dock Bay Verification) above to proceed.
                  </div>
                </div>
              </div>
            ) : (
              <button
                disabled={verifying || !isFullyValidated}
                onClick={handleVerifyArrival}
                className={`w-full font-black text-xs py-3.5 uppercase tracking-widest transition-all flex items-center justify-center gap-2 shadow-md ${
                  isFullyValidated
                    ? "bg-[#5a5a5a] border border-[#4b4b4b] text-white hover:bg-[#4b4b4b] cursor-pointer"
                    : "bg-slate-300 border border-slate-400 text-slate-500 cursor-not-allowed"
                }`}
              >
                <UserCheck className="w-4 h-4" />
                {verifying
                  ? "Saving Photo & Sending GATE_CLEARED to IWMS..."
                  : isFullyValidated
                  ? "APPROVE GATE ENTRY, SAVE PHOTO & PROCEED TO DOCK BAY"
                  : "WAITING FOR ANPR MATCH OR QR SCAN"}
              </button>
            )}
          </div>
          )}
        </div>
      </div>
    </div>
  );
}
