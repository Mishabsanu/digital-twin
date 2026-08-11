import { NextRequest, NextResponse } from "next/server";

/**
 * DT Proxy: POST /api/integration/iwms/update-unloading
 * Proxies DT picker verification updates to IWMS MongoDB.
 * Body: { id: string, status?, picker_assignments?, bin_allocations?, ... }
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { id, ...updateBody } = body;

    if (!id) {
      return NextResponse.json({ status: false, message: "Missing unloading id" }, { status: 400 });
    }

    const res = await fetch(
      `http://localhost:3000/api/V1/unloading/update-unloading-without-permission?id=${id}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updateBody),
        cache: "no-store",
      }
    );

    const data = await res.json();
    return NextResponse.json(data, { status: res.ok ? 200 : res.status });
  } catch (error: any) {
    console.error("DT Proxy Update Unloading Error:", error);
    return NextResponse.json(
      { status: false, message: error.message || "Failed to update IWMS" },
      { status: 500 }
    );
  }
}
