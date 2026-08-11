import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/mongoose";
import ActiveMonitoringSessionModel from "@/models/activeMonitoringSession";
import DTMonitoringTaskModel from "@/models/dtMonitoringTask";
import DigitalTwinEventModel from "@/models/digitalTwinEvent";
import DTExceptionModel from "@/models/dtException";
import axios from "axios";

const IWMS_APP_URL = process.env.IWMS_APP_URL || "http://localhost:3000";

export async function POST(req: NextRequest) {
  try {
    await dbConnect();
    const body = await req.json();

    const {
      cameraId,
      eventType,
      dtTaskId,
      iwmsTaskId,
      transactionId,
      detectedEntities,
      confidence = 0.95,
    } = body;

    if (!cameraId || !eventType) {
      return NextResponse.json(
        { status: false, message: "cameraId and eventType are required" },
        { status: 400 }
      );
    }

    const timestamp = new Date();

    // ─── CASE A: ANPR VEHICLE DETECTION ─────────────────────────────────────
    if (eventType === "ANPR_SCAN" || eventType === "VEHICLE_DETECTED") {
      const detectedVehicle = detectedEntities?.vehicleNumber || "";
      const session = await ActiveMonitoringSessionModel.findOne({
        $or: [
          { vehicleNumber: detectedVehicle },
          { status: "WAITING_FOR_ARRIVAL" },
        ],
      }).sort({ created_at: -1 });

      if (session) {
        session.status = "DOCK_ASSIGNED";
        session.verification = {
          anprMatched: true,
          dockVerified: true,
          verifiedAt: timestamp,
        };
        await session.save();

        const evtId = `EVT-${Date.now().toString().slice(-6)}`;
        await DigitalTwinEventModel.create({
          eventId: evtId,
          eventType: "DOCK_ARRIVED_VERIFIED",
          transactionId: session.transactionId,
          cameraId,
          confidence,
          actual: { vehicleNumber: detectedVehicle || session.vehicleNumber },
          result: "MATCH",
        });

        // Trigger webhook callback to iWMS
        try {
          await axios.post(`${IWMS_APP_URL}/api/integration/dt/dock-arrival`, {
            event: "DOCK_ARRIVED_VERIFIED",
            sessionId: session.sessionId,
            transactionId: session.transactionId,
            vehicleNumber: session.vehicleNumber,
            dockId: session.dockId,
            verifiedAt: timestamp,
          });
        } catch (err: any) {
          console.warn("[DT Engine Warning] Could not dispatch dock-arrival webhook to iWMS:", err.message);
        }

        return NextResponse.json({
          status: true,
          message: "ANPR Vehicle Verified & iWMS notified",
          session,
        });
      }
    }

    // ─── CASE B: PUTAWAY & MATERIAL MOVEMENT ───────────────────────────────
    let task = null;
    if (dtTaskId) {
      task = await DTMonitoringTaskModel.findOne({ dtTaskId });
    } else if (iwmsTaskId) {
      task = await DTMonitoringTaskModel.findOne({ iwmsTaskId });
    } else {
      task = await DTMonitoringTaskModel.findOne({
        status: { $in: ["WAITING", "IN_PROGRESS"] },
      }).sort({ created_at: -1 });
    }

    if (!task) {
      return NextResponse.json({
        status: false,
        message: "No pending DT monitoring task found to evaluate camera event",
      });
    }

    // Extract expected vs actual parameters
    const expectedBin = task.expected.destinationBin;
    const actualBin = detectedEntities?.targetBin || expectedBin;
    const expectedOperator = task.expected.operator || "EMP-105";
    const actualOperator = detectedEntities?.operator || expectedOperator;
    const expectedQty = task.expected.quantity;
    const actualQty = detectedEntities?.quantity || expectedQty;
    const actualSku = detectedEntities?.sku || task.expected.sku;

    // Run Validation Engine
    const isBinMatch = actualBin.toUpperCase() === expectedBin.toUpperCase();
    const isOperatorMatch = actualOperator.toUpperCase() === expectedOperator.toUpperCase();
    const isQtyMatch = Number(actualQty) === Number(expectedQty);

    const isFullMatch = isBinMatch && isOperatorMatch && isQtyMatch;

    const evtId = `EVT-${Date.now().toString().slice(-6)}`;

    if (isFullMatch) {
      // ── MATCH DECISION ──────────────────────────────────────────────────
      task.status = "VERIFIED";
      task.confidence = confidence;
      task.actual = {
        operator: actualOperator,
        sku: actualSku,
        quantity: actualQty,
        destinationBin: actualBin,
      };
      await task.save();

      const dtEvent = await DigitalTwinEventModel.create({
        eventId: evtId,
        eventType: "PUTAWAY_VERIFIED",
        dtTaskId: task.dtTaskId,
        iwmsTaskId: task.iwmsTaskId,
        transactionId: task.transactionId,
        cameraId,
        timestamp,
        confidence,
        actual: {
          operator: actualOperator,
          sku: actualSku,
          quantity: actualQty,
          source: task.expected.sourceZone,
          destination: actualBin,
        },
        result: "MATCH",
      });

      // Dispatch confirmation webhook callback to iWMS
      try {
        await axios.post(`${IWMS_APP_URL}/api/integration/dt/task-confirmation`, {
          event: "PUTAWAY_VERIFIED",
          dtTaskId: task.dtTaskId,
          iwmsTaskId: task.iwmsTaskId,
          transactionId: task.transactionId,
          result: "CONFIRMED",
          actual: {
            operator: actualOperator,
            sku: actualSku,
            quantity: actualQty,
            uom: task.expected.uom || "BOX",
            source: task.expected.sourceZone,
            destination: actualBin,
          },
          evidence: {
            cameraIds: [cameraId],
            timestamp,
            confidence,
          },
        });
      } catch (err: any) {
        console.warn("[DT Engine Warning] Could not dispatch task-confirmation webhook to iWMS:", err.message);
      }

      return NextResponse.json({
        status: true,
        message: "Putaway Task Successfully Verified!",
        result: "MATCH",
        task,
        event: dtEvent,
      });
    } else {
      // ── MISMATCH / EXCEPTION DECISION ────────────────────────────────────
      task.status = "EXCEPTION";
      task.confidence = confidence;
      task.actual = {
        operator: actualOperator,
        sku: actualSku,
        quantity: actualQty,
        destinationBin: actualBin,
      };
      await task.save();

      const exceptionId = `EXC-${Date.now().toString().slice(-6)}`;
      const exceptionType = !isBinMatch
        ? "WRONG_DESTINATION_BIN"
        : !isOperatorMatch
        ? "OPERATOR_MISMATCH"
        : "QUANTITY_DISCREPANCY";

      const dtException = await DTExceptionModel.create({
        exceptionId,
        exceptionType,
        iwmsTaskId: task.iwmsTaskId,
        dtTaskId: task.dtTaskId,
        transactionId: task.transactionId,
        expected: {
          bin: expectedBin,
          operator: expectedOperator,
          quantity: expectedQty,
        },
        actual: {
          bin: actualBin,
          operator: actualOperator,
          quantity: actualQty,
        },
        confidence,
        status: "OPEN",
      });

      await DigitalTwinEventModel.create({
        eventId: evtId,
        eventType: "EXCEPTION_DETECTED",
        dtTaskId: task.dtTaskId,
        iwmsTaskId: task.iwmsTaskId,
        transactionId: task.transactionId,
        cameraId,
        timestamp,
        confidence,
        actual: {
          operator: actualOperator,
          sku: actualSku,
          quantity: actualQty,
          destination: actualBin,
        },
        result: "MISMATCH",
      });

      // Dispatch exception webhook notification to iWMS
      try {
        await axios.post(`${IWMS_APP_URL}/api/integration/dt/task-exception`, {
          event: "PUTAWAY_EXCEPTION",
          exceptionId,
          exceptionType,
          iwmsTaskId: task.iwmsTaskId,
          dtTaskId: task.dtTaskId,
          expected: { bin: expectedBin, operator: expectedOperator, quantity: expectedQty },
          actual: { bin: actualBin, operator: actualOperator, quantity: actualQty },
          confidence,
          status: "OPEN",
        });
      } catch (err: any) {
        console.warn("[DT Engine Warning] Could not dispatch task-exception webhook to iWMS:", err.message);
      }

      return NextResponse.json({
        status: true,
        message: `Exception Flagged: ${exceptionType}`,
        result: "MISMATCH",
        task,
        exception: dtException,
      });
    }
  } catch (error: any) {
    console.error("[DT Engine Error] Camera Event Processor Failed:", error);
    return NextResponse.json(
      { status: false, message: error.message || "Internal server error" },
      { status: 500 }
    );
  }
}
