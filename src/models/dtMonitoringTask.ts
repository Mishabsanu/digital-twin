import mongoose, { Schema, Document, Model } from "mongoose";

export interface IDTMonitoringTask extends Document {
  dtTaskId: string;
  iwmsTaskId: string;
  transactionId: string;
  taskType: "PUTAWAY" | "RECEIVING" | "PICKING";
  expected: {
    operator?: string;
    sku: string;
    skuDescription?: string;
    quantity: number;
    uom?: string;
    sourceZone?: string;
    destinationBin: string;
  };
  actual?: {
    operator?: string;
    sku?: string;
    quantity?: number;
    uom?: string;
    sourceZone?: string;
    destinationBin?: string;
  };
  cameraIds: string[];
  status: "WAITING" | "IN_PROGRESS" | "VERIFIED" | "EXCEPTION";
  confidence?: number;
  created_at: Date;
  updated_at: Date;
}

const DTMonitoringTaskSchema: Schema = new Schema({
  dtTaskId: {
    type: String,
    required: true,
    unique: true,
    trim: true,
  },
  iwmsTaskId: {
    type: String,
    required: true,
    trim: true,
  },
  transactionId: {
    type: String,
    required: true,
    trim: true,
  },
  taskType: {
    type: String,
    enum: ["PUTAWAY", "RECEIVING", "PICKING"],
    default: "PUTAWAY",
  },
  expected: {
    operator: { type: String, trim: true },
    sku: { type: String, required: true, trim: true },
    skuDescription: { type: String, trim: true },
    quantity: { type: Number, required: true, default: 0 },
    uom: { type: String, default: "BOX" },
    sourceZone: { type: String, default: "STAGING-01" },
    destinationBin: { type: String, required: true, trim: true },
  },
  actual: {
    operator: { type: String, trim: true },
    sku: { type: String, trim: true },
    quantity: { type: Number, default: 0 },
    uom: { type: String, default: "BOX" },
    sourceZone: { type: String, trim: true },
    destinationBin: { type: String, trim: true },
  },
  cameraIds: [{ type: String, trim: true }],
  status: {
    type: String,
    enum: ["WAITING", "IN_PROGRESS", "VERIFIED", "EXCEPTION"],
    default: "WAITING",
  },
  confidence: { type: Number, default: 0 },
  created_at: { type: Date, default: Date.now },
  updated_at: { type: Date, default: Date.now },
});

const DTMonitoringTaskModel: Model<IDTMonitoringTask> =
  mongoose.models.dtmonitoringtask ||
  mongoose.model<IDTMonitoringTask>(
    "dtmonitoringtask",
    DTMonitoringTaskSchema
  );

export default DTMonitoringTaskModel;
