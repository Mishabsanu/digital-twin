import mongoose, { Schema, Document, Model } from "mongoose";

export interface IActiveMonitoringSession extends Document {
  sessionId: string;
  source: string;
  transactionId: string;
  gatePassNumber?: string;
  lorryReceiptNumber?: string;
  vehicleNumber: string;
  vehicleType?: string;
  vehicleColor?: string;
  vehicleMake?: string;
  dockId: string;
  dockNumber?: string;
  supplierName?: string;
  driverEmail?: string;
  supervisorName?: string;
  poNumber?: string;
  invoiceNumber?: string;
  status:
    | "WAITING_FOR_ARRIVAL"
    | "ARRIVED_AT_GATE"
    | "DOCK_ASSIGNED"
    | "UNLOADING_IN_PROGRESS"
    | "COMPLETED"
    | "EXCEPTION";
  monitoring: {
    gateCamera: string[];
    dockCamera: string[];
  };
  verification?: {
    anprMatched: boolean;
    dockVerified: boolean;
    verifiedAt?: Date;
  };
  startedAt: Date;
  completedAt?: Date;
  created_at: Date;
  updated_at: Date;
}

const ActiveMonitoringSessionSchema: Schema = new Schema({
  sessionId: {
    type: String,
    required: true,
    unique: true,
    trim: true,
  },
  source: {
    type: String,
    default: "IWMS",
  },
  transactionId: {
    type: String,
    required: true,
    trim: true,
  },
  gatePassNumber: {
    type: String,
    trim: true,
  },
  lorryReceiptNumber: {
    type: String,
    trim: true,
  },
  vehicleNumber: {
    type: String,
    required: true,
    trim: true,
  },
  vehicleType: {
    type: String,
    default: "TRUCK",
  },
  vehicleColor: {
    type: String,
    default: "WHITE",
  },
  vehicleMake: {
    type: String,
    default: "TATA",
  },
  dockId: {
    type: String,
    required: true,
    trim: true,
  },
  dockNumber: {
    type: String,
    trim: true,
  },
  supplierName: {
    type: String,
    trim: true,
  },
  driverEmail: {
    type: String,
    trim: true,
  },
  supervisorName: {
    type: String,
    trim: true,
  },
  poNumber: {
    type: String,
    trim: true,
  },
  invoiceNumber: {
    type: String,
    trim: true,
  },
  status: {
    type: String,
    enum: [
      "WAITING_FOR_ARRIVAL",
      "ARRIVED_AT_GATE",
      "DOCK_ASSIGNED",
      "UNLOADING_IN_PROGRESS",
      "COMPLETED",
      "EXCEPTION",
    ],
    default: "WAITING_FOR_ARRIVAL",
  },
  monitoring: {
    gateCamera: [{ type: String, trim: true }],
    dockCamera: [{ type: String, trim: true }],
  },
  verification: {
    anprMatched: { type: Boolean, default: false },
    dockVerified: { type: Boolean, default: false },
    verifiedAt: { type: Date, default: null },
  },
  startedAt: { type: Date, default: Date.now },
  completedAt: { type: Date, default: null },
  created_at: { type: Date, default: Date.now },
  updated_at: { type: Date, default: Date.now },
});

const ActiveMonitoringSessionModel: Model<IActiveMonitoringSession> =
  mongoose.models.activemonitoringsession ||
  mongoose.model<IActiveMonitoringSession>(
    "activemonitoringsession",
    ActiveMonitoringSessionSchema
  );

export default ActiveMonitoringSessionModel;
