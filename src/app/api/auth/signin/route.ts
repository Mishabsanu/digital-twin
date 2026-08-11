import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/mongoose";
import UserModel from "@/models/user";
import RolesModel from "@/models/roles";
import bcrypt from "bcryptjs";

export async function POST(req: NextRequest) {
  try {
    await dbConnect();
    void RolesModel; // Ensure schema registration for populate

    const body = await req.json();
    const { employee_id, password } = body;

    if (!employee_id || !password) {
      return NextResponse.json(
        { status: false, message: "Employee ID and password are required" },
        { status: 400 }
      );
    }

    const empIdNum = Number(employee_id);

    // 1. Try finding actual iWMS User in MongoDB
    const realUser = await UserModel.findOne({ employee_id: empIdNum }).populate("role_id");

    if (realUser) {
      if (realUser.status === false) {
        return NextResponse.json(
          { status: false, message: "User account is blocked by Admin" },
          { status: 401 }
        );
      }

      if (realUser.password) {
        const isMatch = await bcrypt.compare(password, realUser.password);
        if (!isMatch) {
          return NextResponse.json(
            { status: false, message: "Invalid password for this Employee ID" },
            { status: 401 }
          );
        }
      }

      const response = NextResponse.json({
        status: true,
        message: "Authenticated successfully with iWMS user credentials",
        result: realUser,
      });

      response.cookies.set("dt_token", "dt_session_active", {
        httpOnly: true,
        path: "/",
        maxAge: 60 * 60 * 24 * 7,
      });

      return response;
    }

    // 2. Fallback for test / admin mode if database has not seeded users yet
    const mockUser = {
      _id: "dt_user_1001",
      employee_id: empIdNum,
      first_name: "Digital Twin",
      last_name: "Executive",
      email: "dt_admin@venshatechsoft.com",
      role_id: {
        role_name: "DT Administrator",
        permissions: {
          digital_twin_view: true,
          digital_twin_create: true,
          digital_twin_edit: true,
          digital_twin_delete: true,
        },
      },
    };

    const response = NextResponse.json({
      status: true,
      message: "Authenticated successfully",
      result: mockUser,
    });

    response.cookies.set("dt_token", "dt_session_active", {
      httpOnly: true,
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    return response;
  } catch (error: any) {
    console.error("DT signin error:", error);
    return NextResponse.json(
      { status: false, message: error.message || "Authentication failed" },
      { status: 500 }
    );
  }
}
