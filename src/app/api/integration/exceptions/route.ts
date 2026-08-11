import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/mongoose";
import DTExceptionModel from "@/models/dtException";
import DTMonitoringTaskModel from "@/models/dtMonitoringTask";
import axios from "axios";

const IWMS_APP_URL = process.env.IWMS_APP_URL || "http://localhost:3000";

export async function GET(req: NextRequest) {
  try {
    await dbConnect();
    const { searchParams } = new URL(req.url);
    const userId = searchParams.get("userId") || "";
    const role = searchParams.get("role") || "";

    const isAdmin =
      role.toLowerCase().includes("admin") ||
      role.toLowerCase().includes("supervisor") ||
      role.toLowerCase().includes("executive") ||
      !userId;

    let filter: any = {};
    if (!isAdmin && userId) {
      filter = { "expected.operator": { $regex: userId, $options: "i" } };
    }

    const exceptions = await DTExceptionModel.find(filter).sort({ created_at: -1 });
    return NextResponse.json({ status: true, exceptions, isAdmin });
  } catch (error: any) {
    return NextResponse.json({ status: false, message: error.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    await dbConnect();
    const body = await req.json();

    const { exceptionId, action, remarks, supervisorId = "WE-SUP-01" } = body;

    if (!exceptionId || !["ACCEPT", "REJECT"].includes(action)) {
      return NextResponse.json(
        { status: false, message: "exceptionId and action ('ACCEPT' | 'REJECT') are required" },
        { status: 400 }
      );
    }

    const exc = await DTExceptionModel.findOne({ exceptionId });
    if (!exc) {
      return NextResponse.json({ status: false, message: "Exception not found" }, { status: 404 });
    }

    exc.status = action === "ACCEPT" ? "ACCEPTED" : "REJECTED";
    exc.resolvedBy = supervisorId;
    exc.resolvedAt = new Date();
    exc.remarks = remarks || `Supervisor ${action}ED discrepancy`;
    await exc.save();

    if (exc.dtTaskId) {
      const task = await DTMonitoringTaskModel.findOne({ dtTaskId: exc.dtTaskId });
      if (task) {
        task.status = action === "ACCEPT" ? "VERIFIED" : "EXCEPTION";
        await task.save();
      }
    }

    try {
      await axios.post(`${IWMS_APP_URL}/api/integration/dt/task-confirmation`, {
        event: action === "ACCEPT" ? "PUTAWAY_OVERRIDDEN_ACCEPT" : "PUTAWAY_REJECTED",
        exceptionId: exc.exceptionId,
        iwmsTaskId: exc.iwmsTaskId,
        dtTaskId: exc.dtTaskId,
        transactionId: exc.transactionId,
        result: action === "ACCEPT" ? "CONFIRMED_OVERRIDE" : "REJECTED",
        actual: exc.actual,
        remarks: exc.remarks,
      });
    } catch (err: any) {
      console.warn("[DT Engine Warning] Webhook error on exception triage dispatch:", err.message);
    }

    return NextResponse.json({
      status: true,
      message: `Exception marked as ${exc.status}`,
      exception: exc,
    });
  } catch (error: any) {
    return NextResponse.json({ status: false, message: error.message }, { status: 500 });
  }
}
