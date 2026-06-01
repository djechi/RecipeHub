"use client";
import { useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";

function AuthCallback() {
    const router = useRouter();
    const searchParams = useSearchParams();

    useEffect(() => {
        const token = searchParams.get("token");
        const user = searchParams.get("user");

        if (token && user) {
            localStorage.setItem("token" , token)
            localStorage.setItem("user" , user)
            router.push("/feed")
        } else {
            router.push("/login?error=google_failed");
        }
    }, [router, searchParams]);

    return(
        <div className="min-h-screen flex justify-center items-center">
            <p className="text-gray-500">Signing in..</p>
        </div>
    );
}

export default function Auth() {
    return (
        <Suspense fallback={
            <div className="min-h-screen flex justify-center items-center">
                <p className="text-gray-500">Signing in..</p>
            </div>
        }>
            <AuthCallback />
        </Suspense>
    );
}



