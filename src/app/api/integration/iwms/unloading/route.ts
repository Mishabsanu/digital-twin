import { NextResponse } from "next/server";

export async function GET() {
  try {
    const res = await fetch("http://localhost:3000/api/V1/unloading/list-unloading-without-permission", {
      cache: "no-store",
    });

    if (!res.ok) {
      return NextResponse.json(
        { result: [], status: false, message: `IWMS Server HTTP Error ${res.status}` },
        { status: res.status }
      );
    }

    const data = await res.json();
    return NextResponse.json(data, { status: 200 });
  } catch (error: any) {
    console.error("Proxy Unloading Integration Error: ", error);
    return NextResponse.json(
      { result: [], status: false, message: error.message || "Failed to reach IWMS" },
      { status: 500 }
    );
  }
}

export async function POST() {
  return GET();
}
