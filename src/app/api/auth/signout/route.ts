import { NextResponse } from "next/server";

export async function POST() {
  const response = NextResponse.json({
    status: true,
    message: "Signed out successfully",
  });

  response.cookies.delete("dt_token");
  return response;
}
