import mongoose, { Schema, Document, Model } from "mongoose";

export interface ICameraMaster extends Document {
  cameraId: string;
  cameraName: string;
  warehouseId: string;
  zoneId: string;
  cameraType: "GATE" | "ANPR" | "DOCK" | "WAREHOUSE" | "PUTAWAY";
  streamUrl: string;
  ipAddress: string;
  location: {
    latitude?: number;
    longitude?: number;
    physicalPosition?: string;
  };
  coverageZones: string[];
  capabilities: Array<
    | "VEHICLE_DETECTION"
    | "ANPR"
    | "PERSON_DETECTION"
    | "PALLET_DETECTION"
    | "OBJECT_DETECTION"
    | "COUNTING"
    | "ZONE_DETECTION"
  >;
  status: "ACTIVE" | "OFFLINE" | "MAINTENANCE";
  created_at: Date;
  updated_at: Date;
}

const CameraMasterSchema: Schema = new Schema({
  cameraId: {
    type: String,
    required: true,
    unique: true,
    trim: true,
  },
  cameraName: {
    type: String,
    required: true,
    trim: true,
  },
  warehouseId: {
    type: String,
    required: true,
    trim: true,
    default: "WH-01",
  },
  zoneId: {
    type: String,
    required: true,
    trim: true,
    default: "INBOUND",
  },
  cameraType: {
    type: String,
    enum: ["GATE", "ANPR", "DOCK", "WAREHOUSE", "PUTAWAY"],
    required: true,
    default: "DOCK",
  },
  streamUrl: {
    type: String,
    trim: true,
    default: "",
  },
  ipAddress: {
    type: String,
    trim: true,
    default: "192.168.1.100",
  },
  location: {
    latitude: { type: Number, default: 0 },
    longitude: { type: Number, default: 0 },
    physicalPosition: { type: String, default: "Bay Overhead Mounting" },
  },
  coverageZones: [{ type: String, trim: true }],
  capabilities: [
    {
      type: String,
      enum: [
        "VEHICLE_DETECTION",
        "ANPR",
        "PERSON_DETECTION",
        "PALLET_DETECTION",
        "OBJECT_DETECTION",
        "COUNTING",
        "ZONE_DETECTION",
      ],
    },
  ],
  status: {
    type: String,
    enum: ["ACTIVE", "OFFLINE", "MAINTENANCE"],
    default: "ACTIVE",
  },
  created_at: { type: Date, default: Date.now },
  updated_at: { type: Date, default: Date.now },
});

const CameraMasterModel: Model<ICameraMaster> =
  mongoose.models.cameramaster ||
  mongoose.model<ICameraMaster>("cameramaster", CameraMasterSchema);

export default CameraMasterModel;
