"use client";

import React, { useState, useEffect } from "react";
import axios from "axios";
import { toast } from "sonner";
import PageTitle from "@/components/shared/PageTitle";
import ListToolbar from "@/components/shared/ListToolbar";

export interface CameraMaster {
  _id?: string;
  cameraId: string;
  cameraName: string;
  cameraType: "GATE" | "DOCK" | "STAGING" | "PUTAWAY" | "OVERHEAD";
  rtspUrl: string;
  ipAddress: string;
  capabilities: string[];
  coverageZones: string[];
  status: "ONLINE" | "OFFLINE" | "MAINTENANCE";
}

export default function CameraMasterView() {
  const [cameras, setCameras] = useState<CameraMaster[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);

  const [formData, setFormData] = useState<CameraMaster>({
    cameraId: "",
    cameraName: "",
    cameraType: "GATE",
    rtspUrl: "",
    ipAddress: "",
    capabilities: ["ANPR", "VEHICLE_DETECTION"],
    coverageZones: ["GATE-01"],
    status: "ONLINE",
  });

  const fetchCameras = async () => {
    try {
      setLoading(true);
      const res = await axios.get("/api/integration/cameras");
      if (res.data?.status) {
        setCameras(res.data.cameras || []);
      }
    } catch (err: any) {
      toast.error("Failed to load Camera Master registry");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCameras();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await axios.post("/api/integration/cameras", formData);
      if (res.data?.status) {
        toast.success("Camera registered successfully!");
        setIsModalOpen(false);
        fetchCameras();
      } else {
        toast.error(res.data?.message || "Failed to save camera");
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Error saving camera");
    }
  };

  const filteredCameras = cameras.filter(
    (c) =>
      c.cameraId.toLowerCase().includes(search.toLowerCase()) ||
      c.cameraName.toLowerCase().includes(search.toLowerCase()) ||
      c.cameraType.toLowerCase().includes(search.toLowerCase()) ||
      c.ipAddress.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="w-full space-y-6">
      {/* Header Banner - Matches iWMS PageTitle */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200 pb-5">
        <div>
          <PageTitle primary="RTSP CAMERA TOPOLOGY" secondary="MASTER" />
          <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mt-1">
            Register vision sensors, RTSP stream URLs, AI capabilities, and physical warehouse zone mapping.
          </p>
        </div>
        <button
          onClick={() => setIsModalOpen(true)}
          className="inline-flex items-center gap-2 bg-[#06b6d4] border border-[#0891b2] px-4 py-2.5 text-xs font-black text-white uppercase tracking-widest shadow-md hover:bg-slate-800 transition-all rounded-none"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
          </svg>
          Register New Camera
        </button>
      </div>

      {/* List Search Toolbar - Matches iWMS */}
      <div className="w-full max-w-md">
        <ListToolbar
          search={search}
          onSearchChange={setSearch}
          placeholder="Search camera ID, name, IP address, or type..."
        />
      </div>

      {/* Grid of Registered Cameras */}
      {loading ? (
        <div className="p-12 text-center text-slate-500 font-mono text-xs bg-white border border-slate-200">
          Loading camera topology master...
        </div>
      ) : filteredCameras.length === 0 ? (
        <div className="bg-white border border-slate-200 p-12 text-center space-y-3 shadow-xs">
          <div className="text-3xl font-mono text-[#06b6d4]">📹</div>
          <h3 className="text-xs font-black text-slate-800 uppercase tracking-widest">
            No Cameras Registered
          </h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Click "Register New Camera" above to add an RTSP camera stream or sensor.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredCameras.map((cam) => (
            <div
              key={cam.cameraId}
              className="bg-white border border-slate-200 p-6 flex flex-col justify-between shadow-xs hover:shadow-md transition-all space-y-4 border-l-4 border-l-[#06b6d4]"
            >
              <div>
                <div className="flex justify-between items-start border-b border-slate-100 pb-3 mb-3">
                  <div>
                    <span className="text-[10px] font-bold bg-[#ecfeff] text-[#0891b2] border border-[#06b6d4]/40 px-2 py-0.5 uppercase tracking-widest">
                      {cam.cameraType}
                    </span>
                    <h3 className="text-lg font-black text-slate-800 font-mono mt-1">
                      {cam.cameraId}
                    </h3>
                    <p className="text-xs text-slate-500 font-medium">{cam.cameraName}</p>
                  </div>
                  <span
                    className={`text-[9px] font-black px-2 py-0.5 uppercase border ${
                      cam.status === "ONLINE"
                        ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                        : "bg-slate-100 text-slate-500 border-slate-200"
                    }`}
                  >
                    ● {cam.status}
                  </span>
                </div>

                {/* RTSP Stream Feed Placeholder */}
                <div className="relative bg-slate-900 h-32 w-full flex items-center justify-center border border-slate-300 font-mono overflow-hidden">
                  <div className="absolute top-2 left-2 text-[9px] font-black text-emerald-400 bg-slate-950/80 px-1.5 py-0.5 border border-emerald-800">
                    LIVE RTSP FEED
                  </div>
                  <div className="text-center text-[#06b6d4] font-sans text-xs">
                    <svg className="w-8 h-8 mx-auto mb-1 text-[#06b6d4]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                    </svg>
                    <span className="text-[10px] opacity-75 font-mono">{cam.ipAddress}</span>
                  </div>
                </div>

                {/* Details list */}
                <div className="space-y-2 text-xs pt-3">
                  <div>
                    <span className="text-slate-400 text-[10px] uppercase font-bold block">
                      RTSP URL:
                    </span>
                    <span className="font-mono text-[11px] text-slate-700 truncate block">
                      {cam.rtspUrl}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 text-[10px] uppercase font-bold block">
                      Coverage Zones:
                    </span>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {cam.coverageZones.map((z) => (
                        <span
                          key={z}
                          className="bg-slate-100 text-slate-700 border border-slate-200 text-[9px] font-mono font-bold px-2 py-0.5"
                        >
                          {z}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div>
                    <span className="text-slate-400 text-[10px] uppercase font-bold block">
                      AI Capabilities:
                    </span>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {cam.capabilities.map((cap) => (
                        <span
                          key={cap}
                          className="bg-[#ecfeff] text-[#0891b2] border border-[#06b6d4]/40 text-[9px] font-black px-2 py-0.5 uppercase tracking-wider"
                        >
                          {cap}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal for adding new camera */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white border border-slate-300 w-full max-w-lg p-6 space-y-4 shadow-xl">
            <div className="flex justify-between items-center border-b border-slate-200 pb-3">
              <PageTitle primary="REGISTER NEW" secondary="RTSP CAMERA" />
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 text-sm font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-black uppercase text-slate-500 block">
                    Camera ID
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. CAM-PUT-02"
                    value={formData.cameraId}
                    onChange={(e) => setFormData({ ...formData, cameraId: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 px-3 py-2 text-slate-800 font-mono text-xs focus:border-[#06b6d4] outline-none mt-1"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-black uppercase text-slate-500 block">
                    Camera Name
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Putaway Aisle 2 Camera"
                    value={formData.cameraName}
                    onChange={(e) => setFormData({ ...formData, cameraName: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 px-3 py-2 text-slate-800 text-xs focus:border-[#06b6d4] outline-none mt-1"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-black uppercase text-slate-500 block">
                    Camera Type
                  </label>
                  <select
                    value={formData.cameraType}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        cameraType: e.target.value as any,
                      })
                    }
                    className="w-full bg-slate-50 border border-slate-200 px-3 py-2 text-slate-800 text-xs focus:border-[#06b6d4] outline-none mt-1"
                  >
                    <option value="GATE">GATE (ANPR / Lorry Arrival)</option>
                    <option value="DOCK">DOCK (Unloading & Truck)</option>
                    <option value="STAGING">STAGING (Pallet Detection)</option>
                    <option value="PUTAWAY">PUTAWAY (Bin Placement)</option>
                    <option value="OVERHEAD">OVERHEAD (Zone Count)</option>
                  </select>
                </div>

                <div>
                  <label className="text-[10px] font-black uppercase text-slate-500 block">
                    IP Address
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="192.168.1.100"
                    value={formData.ipAddress}
                    onChange={(e) => setFormData({ ...formData, ipAddress: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 px-3 py-2 text-slate-800 font-mono text-xs focus:border-[#06b6d4] outline-none mt-1"
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] font-black uppercase text-slate-500 block">
                  RTSP Stream URL
                </label>
                <input
                  type="text"
                  required
                  placeholder="rtsp://admin:pass@192.168.1.100:554/h264"
                  value={formData.rtspUrl}
                  onChange={(e) => setFormData({ ...formData, rtspUrl: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 px-3 py-2 text-slate-800 font-mono text-xs focus:border-[#06b6d4] outline-none mt-1"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-black uppercase text-slate-500 block">
                    Coverage Zones (Comma-separated)
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. BIN-A1-02, DOCK-01"
                    value={formData.coverageZones.join(", ")}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        coverageZones: e.target.value.split(",").map((s) => s.trim()),
                      })
                    }
                    className="w-full bg-slate-50 border border-slate-200 px-3 py-2 text-slate-800 text-xs focus:border-[#06b6d4] outline-none mt-1"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-black uppercase text-slate-500 block">
                    AI Capabilities
                  </label>
                  <div className="space-y-1 mt-1 text-[11px]">
                    {["ANPR", "VEHICLE_DETECTION", "PALLET_DETECTION", "PERSON_DETECTION"].map(
                      (cap) => (
                        <label key={cap} className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={formData.capabilities.includes(cap)}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setFormData({
                                  ...formData,
                                  capabilities: [...formData.capabilities, cap],
                                });
                              } else {
                                setFormData({
                                  ...formData,
                                  capabilities: formData.capabilities.filter((c) => c !== cap),
                                });
                              }
                            }}
                            className="accent-[#06b6d4]"
                          />
                          <span>{cap}</span>
                        </label>
                      )
                    )}
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 border border-slate-300 text-slate-600 text-xs font-bold uppercase hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#06b6d4] border border-[#0891b2] text-white text-xs font-black uppercase tracking-wider hover:bg-slate-800"
                >
                  Save Camera Sensor
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
