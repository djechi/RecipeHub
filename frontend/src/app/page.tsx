"use client";
import React, { useState, useEffect } from "react";
import LoginPage from "@/app/login/page"
import FeedPage from "@/app/feed/page"

function Page() {

  const [message, setMessage] = useState("Loading")

  useEffect(() => {
    fetch("http://localhost:8080/api/home")
      .then((response) => response.json())
      .then((data) => {
        console.log(data);
        setMessage(data.message);
      });
  }, []);

  return (
  <div>
    { message }
    <LoginPage/>
    <FeedPage/>
  </div>
  )
}

export default Page;
