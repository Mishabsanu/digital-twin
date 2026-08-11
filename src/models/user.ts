import mongoose, { Schema, Document, Model } from "mongoose";

export interface IUser extends Document {
  employee_id: number;
  first_name: string;
  last_name: string;
  email_id: string;
  mobile_no: string;
  status: boolean;
  role_id: mongoose.Types.ObjectId;
  password?: string | null;
  profile_image?: string | null;
  created_at: Date;
  updated_at: Date;
}

const UserSchema: Schema = new Schema({
  employee_id: { type: Number, required: true, unique: true },
  first_name: { type: String, required: true, trim: true },
  last_name: { type: String, required: true, trim: true },
  email_id: { type: String, required: true, trim: true },
  mobile_no: { type: String, trim: true },
  status: { type: Boolean, default: true },
  role_id: { type: Schema.Types.ObjectId, ref: "roles" },
  password: { type: String, default: null, trim: true },
  profile_image: { type: String, default: null },
  created_at: { type: Date, default: Date.now },
  updated_at: { type: Date, default: Date.now },
});

const UserModel: Model<IUser> =
  mongoose.models.user || mongoose.model<IUser>("user", UserSchema);

export default UserModel;
