import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/mongoose";
import CameraMasterModel from "@/models/cameraMaster";

const DEFAULT_SEED_CAMERAS = [
  {
    cameraId: "CAM-GATE-01",
    cameraName: "Main Entrance Gate Camera (ANPR)",
    warehouseId: "WH-01",
    zoneId: "GATE_AREA",
    cameraType: "ANPR" as const,
    streamUrl: "rtsp://192.168.1.101:554/live/ch0",
    ipAddress: "192.168.1.101",
    location: { physicalPosition: "Gate 1 Overhead Gantry" },
    coverageZones: ["GATE-01", "Yard Entry"],
    capabilities: ["ANPR" as const, "VEHICLE_DETECTION" as const],
    status: "ACTIVE" as const,
  },
  {
    cameraId: "CAM-DOCK-01",
    cameraName: "Inbound Dock 1 Camera",
    warehouseId: "WH-01",
    zoneId: "INBOUND_DOCKS",
    cameraType: "DOCK" as const,
    streamUrl: "rtsp://192.168.1.102:554/live/ch0",
    ipAddress: "192.168.1.102",
    location: { physicalPosition: "Dock 01 Overhead Ceiling" },
    coverageZones: ["DOCK-01", "Unloading Area 1"],
    capabilities: [
      "VEHICLE_DETECTION" as const,
      "PALLET_DETECTION" as const,
      "PERSON_DETECTION" as const,
    ],
    status: "ACTIVE" as const,
  },
  {
    cameraId: "CAM-STAGING-01",
    cameraName: "Inbound Staging Grid Camera",
    warehouseId: "WH-01",
    zoneId: "STAGING",
    cameraType: "WAREHOUSE" as const,
    streamUrl: "rtsp://192.168.1.103:554/live/ch0",
    ipAddress: "192.168.1.103",
    location: { physicalPosition: "Staging Grid Truss A" },
    coverageZones: ["STAGING-01", "Receiving Grid"],
    capabilities: [
      "PALLET_DETECTION" as const,
      "OBJECT_DETECTION" as const,
      "COUNTING" as const,
    ],
    status: "ACTIVE" as const,
  },
  {
    cameraId: "CAM-PUT-01",
    cameraName: "Storage Aisle A1 Putaway Camera",
    warehouseId: "WH-01",
    zoneId: "STORAGE_A",
    cameraType: "PUTAWAY" as const,
    streamUrl: "rtsp://192.168.1.104:554/live/ch0",
    ipAddress: "192.168.1.104",
    location: { physicalPosition: "Rack A1 High Bay View" },
    coverageZones: ["BIN-A1-01", "BIN-A1-02", "BIN-A1-03"],
    capabilities: [
      "PERSON_DETECTION" as const,
      "PALLET_DETECTION" as const,
      "ZONE_DETECTION" as const,
    ],
    status: "ACTIVE" as const,
  },
];

export async function GET() {
  try {
    await dbConnect();
    let cameras: any = await CameraMasterModel.find({});
    if (cameras.length === 0) {
      cameras = await CameraMasterModel.insertMany(DEFAULT_SEED_CAMERAS as any);
    }
    return NextResponse.json({ status: true, cameras });
  } catch (error: any) {
    return NextResponse.json({ status: false, message: error.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    await dbConnect();
    const body = await req.json();

    const {
      cameraId,
      cameraName,
      warehouseId = "WH-01",
      zoneId = "INBOUND",
      cameraType = "DOCK",
      streamUrl = "",
      ipAddress = "192.168.1.100",
      coverageZones = [],
      capabilities = ["VEHICLE_DETECTION"],
      status = "ACTIVE",
    } = body;

    if (!cameraId || !cameraName) {
      return NextResponse.json(
        { status: false, message: "cameraId and cameraName are required" },
        { status: 400 }
      );
    }

    const newCamera = await CameraMasterModel.create({
      cameraId,
      cameraName,
      warehouseId,
      zoneId,
      cameraType,
      streamUrl,
      ipAddress,
      coverageZones,
      capabilities,
      status,
    });

    return NextResponse.json({
      status: true,
      message: "Camera registered successfully",
      camera: newCamera,
    });
  } catch (error: any) {
    return NextResponse.json({ status: false, message: error.message }, { status: 500 });
  }
}
