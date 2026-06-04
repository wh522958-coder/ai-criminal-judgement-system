import { OpenAI } from "openai";
import { NextResponse } from "next/server";

export async function GET() {
  let envKey = (process.env.OPENROUTER_API_KEY || "").trim();
  
  // 过滤非 ASCII 字符
  envKey = envKey.replace(/[^\x00-\x7F]/g, "");

  console.log(`[Test Route] ENV Key prefix: ${envKey ? envKey.substring(0, 15) + "..." : "undefined"}`);
  console.log(`[Test Route] ENV Key length: ${envKey.length}`);
  
  const charCodes = Array.from(envKey.substring(0, 15)).map(c => c.charCodeAt(0)).join(",");
  console.log(`[Test Route] Key CharCodes: ${charCodes}`);

  if (!envKey || envKey === "sk-or-xxxx") {
    return NextResponse.json({ 
      error: "OPENROUTER_API_KEY 尚未配置或仍为占位符 sk-or-xxxx",
      status: 401 
    }, { status: 401 });
  }

  console.log("[Test Route] Sending real request to OpenRouter via fetch...");
  try {
    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${envKey}`,
        "HTTP-Referer": "http://localhost:3000",
        "X-Title": "AI Trial Game Debug",
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: "openai/gpt-4o-mini",
        messages: [{ role: "user", content: "hello" }],
      })
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(JSON.stringify(errorData));
    }

    const data = await response.json();
    console.log("[Test Route] Success!");
    return NextResponse.json(data);
  } catch (error: any) {
    console.error("[Test Route] Failed!");
    console.error("FULL ERROR:", JSON.stringify(error, null, 2));
    
    return NextResponse.json({
      error: error.message,
      status: error.status,
      details: error,
      envKeyPrefix: envKey.substring(0, 15)
    }, { status: error.status || 500 });
  }
}
