import mongoose, { Schema, Document, Model } from "mongoose";

export interface IDTException extends Document {
  exceptionId: string;
  exceptionType:
    | "WRONG_DESTINATION_BIN"
    | "OPERATOR_MISMATCH"
    | "QUANTITY_DISCREPANCY"
    | "VEHICLE_UNAUTHORIZED";
  iwmsTaskId?: string;
  dtTaskId?: string;
  transactionId?: string;
  expected: {
    bin?: string;
    operator?: string;
    quantity?: number;
    vehicleNumber?: string;
  };
  actual: {
    bin?: string;
    operator?: string;
    quantity?: number;
    vehicleNumber?: string;
  };
  confidence: number;
  status: "OPEN" | "ACCEPTED" | "REJECTED" | "RESOLVED";
  resolvedBy?: string;
  resolvedAt?: Date;
  remarks?: string;
  created_at: Date;
  updated_at: Date;
}

const DTExceptionSchema: Schema = new Schema({
  exceptionId: {
    type: String,
    required: true,
    unique: true,
    trim: true,
  },
  exceptionType: {
    type: String,
    enum: [
      "WRONG_DESTINATION_BIN",
      "OPERATOR_MISMATCH",
      "QUANTITY_DISCREPANCY",
      "VEHICLE_UNAUTHORIZED",
    ],
    required: true,
  },
  iwmsTaskId: { type: String, trim: true },
  dtTaskId: { type: String, trim: true },
  transactionId: { type: String, trim: true },
  expected: {
    bin: { type: String, trim: true },
    operator: { type: String, trim: true },
    quantity: { type: Number },
    vehicleNumber: { type: String, trim: true },
  },
  actual: {
    bin: { type: String, trim: true },
    operator: { type: String, trim: true },
    quantity: { type: Number },
    vehicleNumber: { type: String, trim: true },
  },
  confidence: { type: Number, default: 0.94 },
  status: {
    type: String,
    enum: ["OPEN", "ACCEPTED", "REJECTED", "RESOLVED"],
    default: "OPEN",
  },
  resolvedBy: { type: String, trim: true },
  resolvedAt: { type: Date, default: null },
  remarks: { type: String, trim: true },
  created_at: { type: Date, default: Date.now },
  updated_at: { type: Date, default: Date.now },
});

const DTExceptionModel: Model<IDTException> =
  mongoose.models.dtexception ||
  mongoose.model<IDTException>("dtexception", DTExceptionSchema);

export default DTExceptionModel;
