import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/mongoose";
import DTMonitoringTaskModel from "@/models/dtMonitoringTask";
import CameraMasterModel from "@/models/cameraMaster";

export async function POST(req: NextRequest) {
  try {
    await dbConnect();
    const body = await req.json();

    const {
      iwmsTaskId,
      transactionId,
      taskType,
      expected,
      assignedUser,
      gatePass,
    } = body;

    if (!iwmsTaskId || !expected?.sku || !expected?.destinationBin) {
      return NextResponse.json(
        {
          status: false,
          message: "Missing required task fields: iwmsTaskId, expected.sku, or expected.destinationBin",
        },
        { status: 400 }
      );
    }

    const putawayCameras = await CameraMasterModel.find({
      cameraType: "PUTAWAY",
      coverageZones: { $in: [expected.destinationBin, expected.sourceZone || "STAGING-01"] },
    }).select("cameraId");

    const dtTaskId = `DT-TASK-${Date.now().toString().slice(-6)}`;

    const newTask = await DTMonitoringTaskModel.create({
      dtTaskId,
      iwmsTaskId,
      transactionId: transactionId || `TRX-${Date.now().toString().slice(-5)}`,
      taskType: taskType || "PUTAWAY",
      expected: {
        operator: expected.operator || assignedUser || "EMP-105",
        sku: expected.sku,
        skuDescription: expected.skuDescription || "Standard Warehouse Item",
        quantity: expected.quantity || 1,
        uom: expected.uom || "BOX",
        sourceZone: expected.sourceZone || "STAGING-01",
        destinationBin: expected.destinationBin,
      },
      cameraIds: putawayCameras.map((c) => c.cameraId).concat(["CAM-STAGING-01", "CAM-PUT-01"]),
      status: "WAITING",
    });

    return NextResponse.json({
      status: true,
      message: "DT Monitoring Task created successfully",
      dtTaskId,
      task: newTask,
    });
  } catch (error: any) {
    return NextResponse.json(
      { status: false, message: error.message || "Internal server error" },
      { status: 500 }
    );
  }
}

export async function GET(req: NextRequest) {
  try {
    await dbConnect();
    const { searchParams } = new URL(req.url);
    const userId = searchParams.get("userId") || searchParams.get("operator") || "";
    const role = searchParams.get("role") || "";

    const isAdmin =
      role.toLowerCase().includes("admin") ||
      role.toLowerCase().includes("supervisor") ||
      role.toLowerCase().includes("executive") ||
      !userId;

    let filter: any = {};
    if (!isAdmin && userId) {
      // Non-admin operators see ONLY tasks assigned to their Employee ID / Username
      filter = { "expected.operator": { $regex: userId, $options: "i" } };
    }

    const tasks = await DTMonitoringTaskModel.find(filter)
      .sort({ created_at: -1 })
      .limit(50);

    return NextResponse.json({ status: true, tasks, isAdmin });
  } catch (error: any) {
    return NextResponse.json({ status: false, message: error.message }, { status: 500 });
  }
}
