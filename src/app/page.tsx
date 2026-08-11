"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function RootPage() {
  const router = useRouter();

  useEffect(() => {
    const isAuth = sessionStorage.getItem("isAuthenticated");
    if (isAuth === "true") {
      router.push("/dashboard");
    } else {
      router.push("/login");
    }
  }, [router]);

  return (
    <div className="flex h-screen w-screen items-center justify-center bg-slate-50">
      <div className="flex flex-col items-center gap-4">
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-amber-200 border-t-[#f9d342]" />
        <p className="text-xs font-bold text-slate-600 animate-pulse uppercase tracking-wider">
          Loading Digital Twin Hub...
        </p>
      </div>
    </div>
  );
}
