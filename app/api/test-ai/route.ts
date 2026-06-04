import { OpenAI } from "openai";
import { NextResponse } from "next/server";

export async function POST(req: Request) {
  const startTime = Date.now();
  console.log("开始请求 - ", new Date(startTime).toISOString());

  try {
    const { apiKey, baseUrl } = await req.json();

    if (!apiKey) {
      console.error("未提供 API Key");
      return NextResponse.json({ error: "API Key required" }, { status: 400 });
    }

    const openai = new OpenAI({ 
      apiKey: process.env.OPENROUTER_API_KEY || apiKey,
      baseURL: "https://openrouter.ai/api/v1",
      defaultHeaders: {
        "HTTP-Referer": "http://localhost:3000",
        "X-Title": "AI Trial Game Test",
      }
    });

    const response = await openai.chat.completions.create({
      model: "openai/gpt-4o-mini",
      messages: [{ role: "user", content: "请只回复数字2" }],
    });

    const endTime = Date.now();
    const duration = endTime - startTime;
    console.log("收到响应 - ", new Date(endTime).toISOString());
    console.log(`耗时: ${duration}ms`);

    const text = response.choices[0].message.content;
    return NextResponse.json({ 
      message: text,
      duration: `${duration}ms`,
      model: "gpt-4o-mini"
    });

  } catch (error: any) {
    const errorTime = Date.now();
    console.error("请求失败 - ", new Date(errorTime).toISOString());
    console.error("错误详情:", error);

    return NextResponse.json({
      error: error.message,
      duration: `${errorTime - startTime}ms`,
      stack: error.stack
    }, { status: 500 });
  }
}
