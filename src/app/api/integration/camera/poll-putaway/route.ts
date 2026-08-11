import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/mongoose";
import DigitalTwinEventModel from "@/models/digitalTwinEvent";
import CameraMasterModel from "@/models/cameraMaster";

/**
 * POLL ENDPOINT: GET /api/integration/camera/poll-putaway
 * Called every 5 seconds by the Digital Twin Picker Verification workstation.
 * Returns all PUTAWAY_VERIFIED events since `since` timestamp param.
 * Also returns live camera metadata (IP, streamUrl) for any PUTAWAY cameras.
 */
export async function GET(req: NextRequest) {
  try {
    await dbConnect();

    const { searchParams } = new URL(req.url);
    const since = searchParams.get("since");
    const binNo = searchParams.get("bin_no");

    // 1. Fetch recent PUTAWAY_VERIFIED and EXCEPTION_DETECTED events
    const query: Record<string, any> = {
      eventType: { $in: ["PUTAWAY_VERIFIED", "EXCEPTION_DETECTED"] },
    };
    if (since) {
      query.created_at = { $gte: new Date(since) };
    }

    const events = await DigitalTwinEventModel.find(query)
      .sort({ created_at: -1 })
      .limit(20)
      .lean();

    // 2. Fetch all PUTAWAY camera feeds from Camera Master
    const cameras = await CameraMasterModel.find({
      cameraType: "PUTAWAY",
      status: "ACTIVE",
    })
      .select("cameraId cameraName ipAddress streamUrl coverageZones capabilities location status")
      .lean();

    // 3. Build bin-to-camera mapping for UI overlay
    const binCameraMap: Record<string, any> = {};
    for (const cam of cameras) {
      for (const zone of cam.coverageZones) {
        binCameraMap[zone.toUpperCase()] = {
          cameraId: cam.cameraId,
          cameraName: cam.cameraName,
          streamUrl: cam.streamUrl || null,
          ipAddress: cam.ipAddress,
          capabilities: cam.capabilities,
        };
      }
    }

    // 4. Build verified bins set from events
    const verifiedBins: Record<string, { confidence: number; timestamp: Date; operator?: string; sku?: string; qty?: number; result: string }> = {};
    for (const evt of events) {
      const destBin = (evt.actual?.destination || "").toUpperCase();
      if (destBin && evt.eventType === "PUTAWAY_VERIFIED") {
        verifiedBins[destBin] = {
          confidence: evt.confidence,
          timestamp: evt.created_at,
          operator: evt.actual?.operator,
          sku: evt.actual?.sku,
          qty: evt.actual?.quantity,
          result: evt.result,
        };
      }
    }

    return NextResponse.json(
      {
        status: true,
        events,
        cameras,
        binCameraMap,
        verifiedBins,
        serverTime: new Date().toISOString(),
      },
      { status: 200 }
    );
  } catch (error: any) {
    console.error("[Poll Putaway Error]:", error);
    return NextResponse.json(
      { status: false, message: error.message || "Poll failed" },
      { status: 500 }
    );
  }
}

/**
 * POST /api/integration/camera/poll-putaway
 * Simulate a PUTAWAY camera event for a bin (used by UI "Simulate Camera Trigger" button).
 * In production, this endpoint is called by the CCTV camera AI SDK instead.
 */
export async function POST(req: NextRequest) {
  try {
    await dbConnect();
    const body = await req.json();
    const { bin_no, sku_code, picker_name, assigned_qty, unloading_id } = body;

    if (!bin_no) {
      return NextResponse.json({ status: false, message: "bin_no is required" }, { status: 400 });
    }

    const evtId = `EVT-PUTAWAY-${Date.now().toString().slice(-7)}`;
    const confidence = 0.95 + Math.random() * 0.049; // 95.0% – 99.9%

    const dtEvent = await DigitalTwinEventModel.create({
      eventId: evtId,
      eventType: "PUTAWAY_VERIFIED",
      transactionId: unloading_id || "UNLOADING-AUTO",
      cameraId: `CAM-PUTAWAY-${bin_no.replace(/[^A-Z0-9]/g, "-")}`,
      timestamp: new Date(),
      confidence: parseFloat(confidence.toFixed(4)),
      actual: {
        operator: picker_name || "Worker (Unassigned)",
        sku: sku_code || "SKU-AUTO",
        quantity: assigned_qty || 5,
        source: "DOCK-UNLOADING",
        destination: bin_no,
      },
      result: "MATCH",
      created_at: new Date(),
    });

    return NextResponse.json(
      {
        status: true,
        message: `📹 Camera AI Vision confirmed Pallet Placement at ${bin_no} (Confidence: ${(confidence * 100).toFixed(1)}%)`,
        event: dtEvent,
        bin_no,
        confidence: parseFloat(confidence.toFixed(4)),
      },
      { status: 200 }
    );
  } catch (error: any) {
    console.error("[Simulate Camera Event Error]:", error);
    return NextResponse.json(
      { status: false, message: error.message || "Simulation failed" },
      { status: 500 }
    );
  }
}
