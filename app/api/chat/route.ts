                                                                                                        import { OpenAI } from "openai";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { NextResponse } from "next/server";
import { buildPrompt } from "@/ai/buildPrompt";

export async function POST(req: Request) {
  const startTime = Date.now();
  console.log(`[Chat Request Start] ${new Date(startTime).toISOString()}`);
  
  try {
    const body = await req.json();
    const { npcId, messages, unlockedKeywords, unlockedCaseSections, crimeIndex, unlockedNewsIds, apiKey, modelType, model: requestedModel } = body;
    
    // 关键修复 1：优先使用 UI Key，并进行彻底的清洗
    const envKey = (process.env.OPENROUTER_API_KEY || "").trim();
    const clientKey = (apiKey || "").trim();
    let finalApiKey = clientKey || envKey;

    // 关键修复 2：过滤掉所有非 ASCII 字符（ByteString 要求字符编码 < 255）
    // 防止用户误粘贴了全角字符、中文标点或不可见字符
    const originalLength = finalApiKey.length;
    finalApiKey = finalApiKey.replace(/[^\x00-\x7F]/g, "");
    
    if (finalApiKey.length !== originalLength) {
      console.warn(`[DEBUG] Detected and removed ${originalLength - finalApiKey.length} non-ASCII characters from API Key.`);
    }

    console.log(`[DEBUG] Final Key Source: ${clientKey ? "Client UI" : "Server ENV"}`);
    console.log(`[DEBUG] Final Key Prefix: ${finalApiKey.substring(0, 15)}...`);
    
    // 如果有异常，打印前15个字符的编码用于诊断
    const charCodes = finalApiKey.substring(0, 15).split("").map((c: string) => c.charCodeAt(0)).join(",");
    console.log(`[DEBUG] Key CharCodes (first 15): ${charCodes}`);
    
    if (!finalApiKey || finalApiKey === "sk-or-xxxx") {
      console.error("[Auth] No valid API Key found (only placeholder or empty)");
      return NextResponse.json(
        { error: "请在引导页填入有效的 OpenRouter API Key，或者修改 .env.local 中的占位符。" },
        { status: 401 }
      );
    }

    const systemPrompt = buildPrompt(npcId, unlockedKeywords, crimeIndex, unlockedNewsIds, unlockedCaseSections);

    if (modelType === "gemini") {
      // Gemini logic remains for now, but using finalApiKey
      const genAI = new GoogleGenerativeAI(finalApiKey);
      const model = genAI.getGenerativeModel({ 
        model: "gemini-1.5-flash",
        systemInstruction: systemPrompt,
      }, { timeout: 25000 });

      const chat = model.startChat({
        history: messages.slice(0, -1).map((m: any) => ({
          role: m.role === "user" ? "user" : "model",
          parts: [{ text: m.content }],
        })),
      });

      const aiCallStartTime = Date.now();
      const result = await chat.sendMessage(messages[messages.length - 1].content);
      const response = await result.response;
      const text = response.text();
      const aiCallDuration = Date.now() - aiCallStartTime;
      
      console.log(`[Gemini Response] Duration: ${aiCallDuration}ms, Length: ${text.length}`);
      
      return NextResponse.json({
        message: text,
      });
    } else {
      // Use OpenRouter via fetch for maximum header control
      const aiCallStartTime = Date.now();
      const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${finalApiKey}`,
          "HTTP-Referer": "http://localhost:3000",
          "X-Title": "AI Trial Game v2.0",
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          model: requestedModel || "openai/gpt-4o-mini",
          messages: [
            { role: "system", content: systemPrompt },
            ...messages,
          ],
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(JSON.stringify(errorData));
      }

      const data = await response.json();
      const text = data.choices[0].message.content;
      const aiCallDuration = Date.now() - aiCallStartTime;
      console.log(`[OpenRouter Response] Duration: ${aiCallDuration}ms, Length: ${text?.length || 0}`);

      return NextResponse.json({
        message: text,
      });
    }
  } catch (error: any) {
    console.error("=== FULL ERROR OBJECT ===");
    console.error(JSON.stringify(error, null, 2));
    console.error("==========================");
    
    return NextResponse.json({
      error: error.message || "Failed to fetch AI response",
      details: error,
      stack: error.stack
    }, { status: error.status || 500 });
  }
}
