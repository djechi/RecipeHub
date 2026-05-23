"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

const FeedPage = () => {
  const router = useRouter();
  const [user] = useState<{ username: string } | null>(() => {
    if (typeof window === "undefined") return null;
    const stored = localStorage.getItem("user");
    if (!stored) return null;
    try {
      return JSON.parse(stored) as { username: string };
    } catch {
      return null;
    }
  });

  useEffect(() => {
    if (!user) {
      router.push("/login");
    }
  }, [user, router]);

  function handleLogout() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    router.push("/login");
  }

  return (
    <div className="w-full h-full flex justify-center items-center flex-col">
      <p className="text-2xl my-2"> Welcome {user?.username}</p>
      <button
        onClick={handleLogout}
        className="bg-orange-500 rounded-2xl w-20 h-10 hover:bg-gray-500 cursor-pointer"
      >
        Logout
      </button>
      <p className="text-4xl my-5">Feed Page</p>
      <div className="grid grid-cols-3 my-5 gap-[5vw]">
        <div className="w-auto h-auto flex flex-col justify-center items-center">
          <div className="w-50 h-50 bg-amber-600 rounded-2xl flex justify-center items-center cursor-pointer">
            <p>Recipe 1 Img</p>
          </div>
          <p> Pizza </p>
          <p> Mike Secret Pizza</p>
          <p> 55 likes</p>
        </div>
        <div className="w-auto h-auto flex flex-col justify-center items-center">
          <div className="w-50 h-50 bg-amber-600 rounded-2xl flex justify-center items-center cursor-pointer">
            <p>Recipe 2 Img</p>
          </div>
          <p> Brownie </p>
          <p> Protein Brownies </p>
          <p> 52 likes</p>
        </div>
        <div className="w-auto h-auto flex flex-col justify-center items-center">
          <div className="w-50 h-50 bg-amber-600 rounded-2xl flex justify-center items-center cursor-pointer">
            <p>Recipe 3 Img</p>
          </div>
          <p> Juice </p>
          <p> Kelp Juice</p>
          <p> 55 likes</p>
        </div>
        <div className="w-auto h-auto flex flex-col justify-center items-center">
          <div className="w-50 h-50 bg-amber-600 rounded-2xl flex justify-center items-center cursor-pointer">
            <p>Recipe 4 Img</p>
          </div>
          <p> Chicken </p>
          <p> Teriyaki Chicken </p>
          <p> 55 likes</p>
        </div>
      </div>
    </div>
  );
};

export default FeedPage;
