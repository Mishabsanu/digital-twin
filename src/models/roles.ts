import mongoose, { Schema, Document, Model } from "mongoose";

export interface IRole extends Document {
  role_name: string;
  permissions: Record<string, boolean>;
  status: boolean;
  created_at: Date;
  updated_at: Date;
}

const RoleSchema: Schema = new Schema({
  role_name: { type: String, required: true, trim: true },
  permissions: { type: Schema.Types.Mixed, default: {} },
  status: { type: Boolean, default: true },
  created_at: { type: Date, default: Date.now },
  updated_at: { type: Date, default: Date.now },
});

const RolesModel: Model<IRole> =
  (mongoose.models["roles"] as Model<IRole>) ||
  mongoose.model<IRole>("roles", RoleSchema, "roles");

export default RolesModel;
