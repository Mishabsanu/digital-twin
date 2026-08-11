import mongoose, { Schema, Document, Model } from "mongoose";

export interface IDigitalTwinEvent extends Document {
  eventId: string;
  eventType:
    | "PUTAWAY_VERIFIED"
    | "DOCK_ARRIVED_VERIFIED"
    | "UNLOADING_VERIFIED"
    | "EXCEPTION_DETECTED";
  dtTaskId?: string;
  iwmsTaskId?: string;
  transactionId?: string;
  cameraId: string;
  timestamp: Date;
  confidence: number;
  actual?: {
    operator?: string;
    sku?: string;
    quantity?: number;
    source?: string;
    destination?: string;
    vehicleNumber?: string;
  };
  result: "MATCH" | "MISMATCH";
  created_at: Date;
}

const DigitalTwinEventSchema: Schema = new Schema({
  eventId: {
    type: String,
    required: true,
    unique: true,
    trim: true,
  },
  eventType: {
    type: String,
    enum: [
      "PUTAWAY_VERIFIED",
      "DOCK_ARRIVED_VERIFIED",
      "UNLOADING_VERIFIED",
      "EXCEPTION_DETECTED",
    ],
    required: true,
  },
  dtTaskId: { type: String, trim: true },
  iwmsTaskId: { type: String, trim: true },
  transactionId: { type: String, trim: true },
  cameraId: { type: String, required: true, trim: true },
  timestamp: { type: Date, default: Date.now },
  confidence: { type: Number, required: true, default: 0.95 },
  actual: {
    operator: { type: String, trim: true },
    sku: { type: String, trim: true },
    quantity: { type: Number },
    source: { type: String, trim: true },
    destination: { type: String, trim: true },
    vehicleNumber: { type: String, trim: true },
  },
  result: {
    type: String,
    enum: ["MATCH", "MISMATCH"],
    required: true,
  },
  created_at: { type: Date, default: Date.now },
});

const DigitalTwinEventModel: Model<IDigitalTwinEvent> =
  mongoose.models.digitaltwinevent ||
  mongoose.model<IDigitalTwinEvent>(
    "digitaltwinevent",
    DigitalTwinEventSchema
  );

export default DigitalTwinEventModel;
