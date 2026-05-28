"use client";
import { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";

export default function Auth(){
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



