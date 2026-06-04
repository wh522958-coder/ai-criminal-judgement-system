"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { CASE_TIMELINE, drawFragment } from "@/lib/gameEngine"
import { news as newsPool, type NewsItem } from "@/data/news"
import { npcConfig } from "@/data/npcConfig"
import { keywords as keywordsConfig } from "@/data/keywords"
import { contactUnlocks } from "@/data/contactUnlocks"
import { caseFiles } from "@/data/caseFiles"
import { judgeEngine } from "@/ai/judgeEngine"

type LogItem = {
  text: string
  type: "normal" | "danger" | "safe" | "keyword" | "npc"
  gameHour?: number
}

type ContactType = "assistant" | "vip" | "guest" | "intruder"

type Contact = {
  id: string
  name: string
  role: string
  unlocked: boolean
  type: ContactType
  status?: "alive" | "dead"
}

type NewsEvent = {
  hour: number
  news: NewsItem
}

function escapeHtml(text: string) {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;")
}

export default function Page() {
  const [judgeMessage, setJudgeMessage] = useState("AI审判系统已启动。")

  // 模拟黑客帝国数据流特效数据
  const dataRain = useMemo(() => {
    return Array.from({ length: 25 }).map((_, i) => ({
      id: i,
      left: `${Math.random() * 100}%`,
      delay: `${Math.random() * 5}s`,
      duration: `${3 + Math.random() * 4}s`,
      opacity: 0.05 + Math.random() * 0.15
    }))
  }, [])
  const [hour, setHour] = useState(1)
  const [crime, setCrime] = useState(95)
  const [ap, setAp] = useState(5)
  const [chatInput, setChatInput] = useState("")
  const [chatHistory, setChatHistory] = useState<Record<string, string[]>>({})
  const [selectedNpc, setSelectedNpc] = useState<string | null>(null)
  const [isSending, setIsSending] = useState(false)

  const [log, setLog] = useState<LogItem[]>([])
  const [keywords, setKeywords] = useState<string[]>([])
  const [newsTimeline, setNewsTimeline] = useState<NewsEvent[]>([])
  const [unlockedNewsIds, setUnlockedNewsIds] = useState<string[]>([])
  const [unlockedCaseSections, setUnlockedCaseSections] = useState<string[]>([
    "player_basic", "player_suspect", "victim_basic", "list_main", "ambrosius_basic", "helen_basic", "helen_discover"
  ])
  const [unlockedFolders, setUnlockedFolders] = useState<string[]>([
    "playerProfile", "victimProfile", "keywords"
  ])

  const [folders, setFolders] = useState<Record<string, boolean>>({
    player: true,
    victim: true,
    schedule: true,
    news: true,
    keywords: true,
    amber: false,
    helen: false,
  })

  const [gameState, setGameState] = useState<
    "intro" | "playing" | "success" | "failure"
  >("intro")

  const [apiKey, setApiKey] = useState("")
  const [modelType, setModelType] = useState<"openai" | "gemini">("openai")
  const [customModel, setCustomModel] = useState("openrouter/auto")

  // 默认解锁：门童（比格斯） + 助手（格拉迪丝）
  const [contacts, setContacts] = useState<Contact[]>(() => {
    return Object.entries(npcConfig)
      .map(([id, npc]) => ({
        id,
        name: npc.name,
        role: npc.role,
        unlocked: id === "assistant" || id === "doorman",
        type: (id === "assistant" || id === "doorman") ? "assistant" : "guest",
        status: id === "ambrosius" ? "dead" : "alive"
      }))
  })

  const introText = `
2026年6月。

AI审判系统 v2.0 正式上线。

伦敦萨维尔街，莫利牙医诊所。

知名牙医亨利·莫利被发现死在诊室地板上。

你——赖利——亨利的诊所搭档，被发现时正醉醺醺地躺在尸体旁，手中握着一把手枪。

所有的证据都指向你：财务危机、激烈的争吵、以及那把属于你的枪。

但在这场权力的博弈中，真相被掩盖在了一张错综复杂的预约名单之下。

银行家、间谍、美国青年、歌星……

AI审判系统认定：

你的犯罪指数为95%。

请在12小时内，利用现有的关键词和NPC对话，拼凑出真实的时间线。

揭开那场关于“蜂鸣器”、“会议室”与“诊室布局”的真相。

否则，AI将执行最终裁决。
`.trim()

  const logRef = useRef<HTMLDivElement>(null)
  const chatRef = useRef<HTMLDivElement>(null)
  const chatInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    logRef.current?.scrollTo({ top: 0, behavior: "smooth" })
  }, [log])

  useEffect(() => {
    if (gameState === "playing" && unlockedNewsIds.length === 0) {
      unlockNews("news_1", "initial")
    }
  }, [gameState])

  useEffect(() => {
    chatRef.current?.scrollTo({
      top: chatRef.current.scrollHeight,
      behavior: "smooth",
    })
  }, [chatHistory, selectedNpc])

  useEffect(() => {
    const result = judgeEngine(keywords, crime, contacts.filter(c => c.unlocked).map(c => c.id), [])
    setJudgeMessage(result.message)
  }, [crime, keywords, contacts])

  const selectedNpcDisplay = useMemo(() => {
    if (!selectedNpc) return null
    const target = contacts.find((n) => n.id === selectedNpc)
    if (!target) return null
    return `${target.name} (${target.role})`
  }, [contacts, selectedNpc])

  function selectContact(id: string) {
    const target = contacts.find(c => c.id === id)
    if (id === "ambrosius" && target?.unlocked) {
      // 触发死亡发现逻辑
      if (target.status === "alive") {
        setContacts(prev => prev.map(c => c.id === "ambrosius" ? { ...c, status: "dead" } : c))
        addLog(`⚠️ 突发状况：当你尝试拨打安伯里奥兹的电话时，接听的是警方。他已于三日后死于家中。`, "danger")
        setJudgeMessage("安伯里奥兹竟然死了？外界开始怀疑这是亨利造成的医疗事故。赖利，这或许是你脱罪的关键。")
        
        // 自动播报新闻并减少犯罪指数
        unlockNews("news_13") 
      } else {
        addLog(`⚠️ 系统提示：安伯里奥兹已死亡，无法进行通讯。`, "danger")
      }
      
      // 核心修复：无论是否第一次点击，只要解锁了就确保文件夹和片段解锁，并强制展开
      unlockFolder("ambrosiusFile")
      unlockCaseSection("ambrosius_death")
      setFolders(prev => ({ ...prev, amber: true }))
    }
    
    setSelectedNpc(id)
  }

  function changeCrime(delta: number, reason: string) {
    if (delta === 0) return
    setCrime((prev) => prev + delta)
    const sign = delta > 0 ? "+" : ""
    addLog(`${reason}，犯罪指数 ${sign}${delta}%`, delta > 0 ? "danger" : "safe")
  }

  function addLog(text: string, type: LogItem["type"] = "normal") {
    setLog((prev) => [{ text, type, gameHour: hour }, ...prev])
  }

  function useAP(cost: number) {
    if (ap < cost) {
      addLog("⚠️ 行动点不足，请进入下个时段", "danger")
      return false
    }
    setAp((prev) => prev - cost)
    return true
  }

  function highlightKeywords(text: string) {
    let result = escapeHtml(text)
    keywords.forEach((keyword) => {
      if (!keyword) return
      result = result.replaceAll(
        keyword,
        `<span class="text-red-400 font-bold">${escapeHtml(keyword)}</span>`
      )
    })
    return result
  }

  function unlockKeyword(keyword: string) {
    if (keywords.includes(keyword)) return
    
    setKeywords((prev) => [...prev, keyword])
    changeCrime(-1, `🔑 解锁关键词：${keyword}`)
    
    // 关键词解锁新闻 (通过对话方式)
    const relatedNews = newsPool.find(n => n.unlockKeyword === keyword)
    if (relatedNews) {
      unlockNews(relatedNews.id, "dialogue")
    }

    // 关键词解锁档案片段
    Object.values(caseFiles).forEach(file => {
      file.sections.forEach(section => {
        if (section.unlockKeyword === keyword) {
          unlockCaseSection(section.id)
        }
      })
    })
  }

  function unlockNews(newsId: string, method?: "dialogue" | "fragment" | "initial") {
    if (unlockedNewsIds.includes(newsId)) return
    
    const newsItem = newsPool.find(n => n.id === newsId)
    if (newsItem) {
      // 如果指定了方法，必须匹配；如果没有指定，则通用解锁
      if (method && newsItem.unlockMethod !== method) return

      setUnlockedNewsIds(prev => [...prev, newsId])
      setNewsTimeline(prev => [...prev, { hour, news: newsItem }])
      changeCrime(newsItem.delta, `📰 新闻更新：${newsItem.text}`)
      
      // 解锁新闻文件夹
      if (!unlockedFolders.includes("news")) {
        unlockFolder("news")
      }
    }
  }

  function unlockCaseSection(sectionId: string) {
    if (unlockedCaseSections.includes(sectionId)) return
    
    setUnlockedCaseSections(prev => [...prev, sectionId])
    changeCrime(-1, `📁 档案内容已更新`)
  }

  function unlockFolder(folderId: string) {
    if (unlockedFolders.includes(folderId)) return
    setUnlockedFolders(prev => [...prev, folderId])
    changeCrime(-1, `📁 发现新档案：${caseFiles[folderId]?.title || folderId}`)
  }

  function unlockContactsByIds(ids: string[]) {
    setContacts((prev) =>
      prev.map((c) => (ids.includes(c.id) ? { ...c, unlocked: true } : c))
    )
    const names = ids
      .map((id) => contacts.find((c) => c.id === id)?.name)
      .filter(Boolean)
    if (names.length > 0) {
      addLog(`👤 解锁人物：${names.join("、")}`, "npc")
    }
  }

  function handleFragment() {
    if (!useAP(2)) return

    const result = drawFragment(keywords)
    addLog(`🧠 ${result.fragment.title}`, "normal")
    addLog(result.fragment.description, "normal")

    if (typeof result.crimeChange === "number" && result.crimeChange !== 0) {
      changeCrime(result.crimeChange, `🧠 断片回忆：${result.fragment.title}`)
    }

    // 断片回忆解锁关键词
    if (result.unlockedKeyword) {
      unlockKeyword(result.unlockedKeyword)
    }
  }

  function nextHour() {
    if (hour >= 12) {
      setGameState(crime < 90 ? "success" : "failure")
      return
    }
    
    setHour((prev) => prev + 1)
    setAp(5)
    addLog(`🕒 第${hour + 1}小时开始，行动点已恢复`, "normal")

    // 📰 每轮自动抽取新闻
    autoDrawNews()
  }

  function autoDrawNews() {
    const availableNews = newsPool.filter(n => 
      n.unlockMethod === "auto" && !unlockedNewsIds.includes(n.id)
    )
    if (availableNews.length === 0) return

    const totalWeight = availableNews.reduce((sum, n) => sum + (n.weight || 1), 0)
    let random = Math.random() * totalWeight
    
    for (const item of availableNews) {
      if (random < (item.weight || 1)) {
        unlockNews(item.id)
        break
      }
      random -= (item.weight || 1)
    }
  }

  function renderCaseFile(fileId: string) {
    const file = caseFiles[fileId]
    if (!file) return null

    if (!unlockedFolders.includes(fileId)) {
      return <div className="px-3 pb-3 text-gray-500 italic">尚未发现该档案</div>
    }

    return (
      <div className="px-3 pb-3 text-sm text-gray-300 leading-6 whitespace-pre-line">
        {file.sections.map((section) => {
          // 核心逻辑：如果是安伯里奥兹档案，一旦文件夹解锁，所有片段（死亡、死因）都直接解锁
          const isUnlocked =
            fileId === "ambrosiusFile" ||
            !section.unlockKeyword || 
            unlockedCaseSections.includes(section.id)
          return (
            <div key={section.id} className="mb-1">
              {isUnlocked ? section.text : "【数据隐藏：需解锁关键词 " + section.unlockKeyword + "】"}
            </div>
          )
        })}
      </div>
    )
  }

  function logColor(type: LogItem["type"]) {
    if (type === "danger") return "text-red-400"
    if (type === "safe") return "text-green-400"
    if (type === "keyword") return "text-yellow-300"
    if (type === "npc") return "text-cyan-300"
    return "text-gray-300"
  }

  useEffect(() => {
    // 初始审判员信息
    setJudgeMessage("AI审判系统已启动。赖利先生，作为亨利医生的合伙人，你现在的处境非常危险。建议你先从最基础的信息查起，比如当天的预约名单，挨个询问一下相关人员。另外，酒精可能模糊了你的记忆，试着深呼吸，回忆一下案发前后你到底做了什么，有没有什么被忽略的细节。")
  }, [])

  function resetGame() {
    setHour(1)
    setCrime(95)
    setAp(5)
    setChatInput("")
    setChatHistory({})
    setLog([])
    setKeywords([])
    setNewsTimeline([])
    setUnlockedNewsIds([])
    setUnlockedCaseSections(["player_basic", "player_suspect", "victim_basic", "list_main", "ambrosius_basic", "helen_basic", "helen_discover"])
    setUnlockedFolders(["playerProfile", "victimProfile", "keywords", "news"]) // 默认解锁新闻，体现三日后的背景
    setFolders({
      player: true,
      victim: true,
      schedule: false,
      news: true,
      keywords: true,
      amber: false,
      helen: false,
    })
    setSelectedNpc(null)
    setJudgeMessage("AI审判系统已重置。建议从门童那里打听一下预约名单的情况。")
    setContacts(Object.entries(npcConfig).map(([id, npc]) => ({
      id,
      name: npc.name,
      role: npc.role,
      unlocked: id === "assistant" || id === "doorman",
      type: (id === "assistant" || id === "doorman") ? "assistant" : "guest",
      status: "alive" // 初始均为存活，点击安伯里奥兹后改变
    })))
    setGameState("playing")
  }

  async function sendMessage() {
    if (!selectedNpc) {
      addLog("⚠️ 未选择NPC，请先在左侧选择联系人", "danger")
      return
    }
    const target = contacts.find(c => c.id === selectedNpc)
    
    if (target?.status === "dead") {
      addLog(`⚠️ ${target.name} 已死亡，无法通讯`, "danger")
      return
    }

    if (!chatInput.trim()) return
    if (!useAP(1)) return

    const input = chatInput.trim()
    const playerMsg = `赖利：${input}`

    const currentHistory = chatHistory[selectedNpc] ?? []
    const isFirstChat = currentHistory.length === 0
    const newHistory = [...currentHistory, playerMsg]

    setChatHistory((prev) => ({
      ...prev,
      [selectedNpc]: newHistory,
    }))
    setChatInput("")
    setIsSending(true)

    // 触发：第一次与海伦聊天解锁档案
    if (selectedNpc === "helen" && isFirstChat) {
      unlockFolder("helenProfile")
    }

    // 关键词解锁逻辑增强
    const lowerInput = input.toLowerCase()
    // 门童提到预约名单
    if (selectedNpc === "doorman" && (lowerInput.includes("预约") || lowerInput.includes("名单") || lowerInput.includes("谁来过"))) {
      // AI回复后解锁逻辑在下方处理
    }

    try {
      const controller = new AbortController()
      const timeoutId = setTimeout(() => controller.abort(), 30000) // 30秒超时

      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          npcId: selectedNpc,
          messages: newHistory.map((msg) => ({
            role: msg.startsWith("你：") ? "user" : "assistant",
            content: msg.replace(/^(你|.*)：/, ""),
          })),
          unlockedKeywords: keywords,
          unlockedCaseSections: unlockedCaseSections,
          crimeIndex: crime,
          unlockedNewsIds: unlockedNewsIds,
          apiKey: apiKey,
          modelType: modelType,
          model: customModel,
        }),
      })

      clearTimeout(timeoutId)
      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || `请求失败: ${response.status}`)
      }

      const data = await response.json()
      if (data.message) {
        const npcName = target?.name ?? "NPC"
        const npcReplyMsg = `${npcName}：${data.message}`

        setChatHistory((prev) => ({
          ...prev,
          [selectedNpc]: [...(prev[selectedNpc] || []), npcReplyMsg],
        }))

        // 检测关键词并解锁
        Object.keys(keywordsConfig).forEach((key) => {
          if (data.message.includes(key) || input.includes(key)) {
            unlockKeyword(key)

            // 特殊逻辑：门童提到预约名单，解锁文件夹
            if (selectedNpc === "doorman" && key === "预约名单") {
              unlockFolder("appointmentList")
            }

            // 联动解锁联系人
            const unlocks = contactUnlocks[selectedNpc as keyof typeof contactUnlocks]
            if (unlocks) {
              const unlockItem = unlocks.find((u) => u.keyword === key)
              if (unlockItem) {
                unlockContactsByIds(unlockItem.unlock)
              }
            }
          }
        })

        // 触发：与格拉迪丝（助手）聊天解锁亨利档案中关于助手的片段
        if (selectedNpc === "assistant" && (input.includes("恋情") || data.message.includes("恋情"))) {
          unlockCaseSection("victim_gladys")
        }

        // 触发：关键词“未预约的客人”解锁名单注记
        if (selectedNpc === "doorman" && (input.includes("未预约的客人") || data.message.includes("未预约的客人"))) {
          unlockCaseSection("list_frank")
        }
      } else if (data.error) {
        addLog(`⚠️ AI响应错误 (${customModel}): ${data.error}`, "danger")
        setAp(prev => prev + 1)
      }
    } catch (error: any) {
      console.error("Failed to send message:", error)
      let msg = "⚠️ 通讯失败，请检查网络连接或 API Key 是否正确"
      if (error.name === "AbortError") {
        msg = "⚠️ 通讯超时：AI 响应过慢，请稍后重试"
      }
      addLog(msg, "danger")
      setAp(prev => prev + 1)
    } finally {
      setIsSending(false)
      chatInputRef.current?.focus()
    }
  }

  if (gameState === "intro") {
    return (
      <div className="h-screen bg-[#050B14] text-green-400 flex flex-col items-center p-8 overflow-y-auto relative digital-grid py-16 scrollbar-hide">
        <div className="scanline-overlay" />
        <div className="noise" />
        <div className="crt-screen fixed inset-0 pointer-events-none z-[100] border-[20px] border-black/20" />
        
        {/* 数据流特效 */}
        {dataRain.map((drop) => (
          <div 
            key={drop.id}
            className="data-flow"
            style={{ 
              left: drop.left, 
              animationDelay: drop.delay, 
              animationDuration: drop.duration,
              // @ts-ignore
              "--base-opacity": drop.opacity
            }}
          />
        ))}
        
        <div className="tech-line top-10" />
        <div className="tech-line bottom-10" />
        
        <div className="max-w-3xl w-full whitespace-pre-line leading-8 mb-12 z-[60] font-mono tracking-wider breathing text-center">
          <div className="text-cyan-500 text-xs mb-6 tracking-[0.5em] uppercase font-bold glitch-text">Initializing Neural Link...</div>
          {introText}
        </div>
        
        <div className="tech-border p-8 bg-black/80 w-full max-w-lg z-[60] relative mb-16 shadow-[0_0_50px_rgba(0,0,0,1)]">
          <div className="panel-header mb-6">
            <span className="text-cyan-300">⚙️ SYSTEM_CONFIGURATION</span>
            <span className="text-[10px] text-cyan-500/50">V2.0.4_CORE</span>
          </div>
          
          <div className="mb-6">
            <label className="block text-[10px] text-cyan-500/70 mb-2 tracking-widest uppercase font-bold">Processor Unit</label>
            <div className="grid grid-cols-2 gap-3">
              <button 
                onClick={() => { setModelType("openai"); setCustomModel("openrouter/auto"); }}
                className={`btn-glitch py-2 rounded border text-[10px] tracking-widest uppercase font-bold transition-all ${modelType === "openai" && customModel === "openrouter/auto" ? "bg-cyan-900/50 border-cyan-400 text-white shadow-[0_0_10px_rgba(6,182,212,0.3)]" : "border-gray-800 text-gray-600"}`}
              >
                OR_AUTO [REC]
              </button>
              <button 
                onClick={() => { setModelType("openai"); setCustomModel("openai/gpt-4o-mini"); }}
                className={`btn-glitch py-2 rounded border text-[10px] tracking-widest uppercase font-bold transition-all ${modelType === "openai" && customModel === "openai/gpt-4o-mini" ? "bg-cyan-900/50 border-cyan-400 text-white shadow-[0_0_10px_rgba(6,182,212,0.3)]" : "border-gray-800 text-gray-600"}`}
              >
                GPT_4O_MINI
              </button>
              <button 
                onClick={() => { setModelType("openai"); setCustomModel("google/gemini-flash-1.5-8b"); }}
                className={`btn-glitch py-2 rounded border text-[10px] tracking-widest uppercase font-bold transition-all ${modelType === "openai" && customModel === "google/gemini-flash-1.5-8b" ? "bg-cyan-900/50 border-cyan-400 text-white shadow-[0_0_10px_rgba(6,182,212,0.3)]" : "border-gray-800 text-gray-600"}`}
              >
                GEMINI_FLASH
              </button>
              <button 
                onClick={() => { setModelType("openai"); setCustomModel("anthropic/claude-3-haiku"); }}
                className={`btn-glitch py-2 rounded border text-[10px] tracking-widest uppercase font-bold transition-all ${modelType === "openai" && customModel === "anthropic/claude-3-haiku" ? "bg-cyan-900/50 border-cyan-400 text-white shadow-[0_0_10px_rgba(6,182,212,0.3)]" : "border-gray-800 text-gray-600"}`}
              >
                CLAUDE_HAIKU
              </button>
            </div>
            
            <div className="mt-4">
              <label className="block text-[10px] text-gray-500 mb-1 font-mono">MANUAL_OVERRIDE_ID:</label>
              <input 
                type="text"
                value={customModel}
                onChange={(e) => setCustomModel(e.target.value)}
                placeholder="e.g. google/gemini-2.0-flash-001"
                className="w-full bg-black border border-cyan-900/50 p-2 rounded text-white text-[10px] font-mono focus:border-cyan-400 outline-none transition-all"
              />
            </div>
          </div>

          <div className="mb-8">
            <label className="block text-[10px] text-cyan-500/70 mb-2 tracking-widest uppercase font-bold">Access Token</label>
            <input 
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="ENTER_KEY_HERE..."
              className="w-full bg-black border border-cyan-900/50 p-3 rounded text-white text-sm font-mono focus:border-cyan-400 outline-none transition-all"
            />
            <p className="text-[10px] text-gray-600 mt-2 font-mono">
              [INFO] Tokens are stored in volatile memory only.
            </p>
          </div>

          <button 
            className={`btn-glitch w-full py-4 rounded font-black tracking-[0.3em] uppercase transition-all ${apiKey ? "bg-cyan-600 hover:bg-cyan-500 text-white shadow-[0_0_20px_rgba(6,182,212,0.4)]" : "bg-gray-900 text-gray-700 cursor-not-allowed border border-gray-800"}`}
            disabled={!apiKey}
            onClick={() => setGameState("playing")}
          >
            {apiKey ? "进入审判" : "需要 API KEY"}
          </button>
          <div className="tech-corner-tr" />
          <div className="tech-corner-bl" />
        </div>
      </div>
    )
  }

  if (gameState === "failure") {
    return (
      <div className="min-h-screen bg-black text-red-500 flex flex-col justify-center items-center p-8 relative digital-grid overflow-y-auto py-16">
        <div className="scanline-overlay opacity-50" />
        <div className="noise opacity-20" />
        <div className="crt-screen fixed inset-0 pointer-events-none z-[100] border-[20px] border-black/20" />
        
        {/* 数据流特效 */}
        {dataRain.map((drop) => (
          <div 
            key={drop.id}
            className="data-flow"
            style={{ 
              left: drop.left, 
              animationDelay: drop.delay, 
              animationDuration: drop.duration,
              // @ts-ignore
              "--base-opacity": drop.opacity
            }}
          />
        ))}
        <div className="text-6xl mb-8 font-black tracking-[0.5em] glitch-text alert-flash px-10 py-4 border-4 border-red-600 bg-black/60 text-center">TERMINATED</div>
        <div className="max-w-xl w-full text-center leading-8 font-mono text-xl space-y-4 bg-black/40 p-6 rounded border border-red-900/30 mb-8">
          <p className="text-red-400">GUILT_PROBABILITY: {crime}%</p>
          <p className="text-gray-400 text-sm italic">"AI has confirmed major criminal suspicion."</p>
          <p className="text-red-600 animate-pulse font-bold">ELECTRO-EXECUTION SEQUENCE INITIATED...</p>
          <p className="text-gray-700 text-[10px]">REASON: FAILING TO RECONSTRUCT TIMELINE</p>
        </div>
        <button className="btn-glitch px-10 py-4 bg-red-600 border-2 border-red-400 text-white rounded font-black tracking-widest uppercase hover:bg-red-500 transition-all shadow-[0_0_20px_rgba(239,68,68,0.5)]" onClick={resetGame}>
          重启系统
        </button>
      </div>
    )
  }

  if (gameState === "success") {
    return (
      <div className="min-h-screen bg-[#050B14] text-green-400 flex flex-col justify-center items-center p-8 relative digital-grid overflow-y-auto py-16">
        <div className="scanline-overlay opacity-30" />
        <div className="noise opacity-10" />
        <div className="crt-screen fixed inset-0 pointer-events-none z-[100] border-[20px] border-black/20" />
        
        {/* 数据流特效 */}
        {dataRain.map((drop) => (
          <div 
            key={drop.id}
            className="data-flow"
            style={{ 
              left: drop.left, 
              animationDelay: drop.delay, 
              animationDuration: drop.duration,
              // @ts-ignore
              "--base-opacity": drop.opacity
            }}
          />
        ))}
        <div className="text-6xl mb-8 font-black tracking-[0.5em] glitch-text px-10 py-4 border-4 border-green-600 text-center">EXONERATED</div>
        <div className="max-w-xl w-full text-center leading-8 font-mono text-xl space-y-4 mb-8">
          <p className="text-green-400">GUILT_PROBABILITY: {crime}%</p>
          <p className="text-gray-500 text-sm italic">"AI cannot confirm guilt beyond reasonable doubt."</p>
          <p className="text-green-600 animate-pulse">DEATH_SENTENCE_REVOKED</p>
          <p className="text-gray-700 text-[10px]">CASE_STATUS: PENDING_FURTHER_INVESTIGATION</p>
        </div>
        <button className="btn-glitch px-10 py-4 bg-green-900/40 border border-green-600 text-green-100 rounded font-bold tracking-widest uppercase hover:bg-green-600 hover:text-white transition-all" onClick={resetGame}>
          开启新调查
        </button>
      </div>
    )
  }

  return (
    <div className="h-screen flex flex-col bg-[#050B14] text-white relative overflow-hidden font-mono digital-grid">
      <div className="scanline-overlay" />
      <div className="noise" />
      <div className="crt-screen fixed inset-0 pointer-events-none z-[100] border-[20px] border-black/20" />
      
      {/* 数据流特效 */}
      {dataRain.map((drop) => (
        <div 
          key={drop.id}
          className="data-flow"
          style={{ 
            left: drop.left, 
            animationDelay: drop.delay, 
            animationDuration: drop.duration,
            // @ts-ignore
            "--base-opacity": drop.opacity
          }}
        />
      ))}

      <div className="p-4 pb-2 relative z-10">
        <div className="text-center relative py-2">
          <div className="tech-line top-1/2 -translate-y-1/2 opacity-20" />
          <h1 className="text-2xl tracking-[0.5em] text-cyan-300 font-black breathing uppercase italic glitch-text">
            AI Criminal Judgement System v2.0
          </h1>
        </div>

        <div className="mt-4 grid grid-cols-3 items-end px-4">
          <div className="flex flex-col items-start">
            <div className="text-[10px] text-cyan-500/70 mb-1 tracking-widest uppercase">Temporal Sync</div>
            <div className="text-xl text-cyan-200 font-mono">
              HOUR: <span className="text-white font-bold">{hour}/12</span>
            </div>
          </div>

          <div className="flex flex-col items-center">
            <div className="text-[10px] text-red-500/70 mb-1 tracking-widest uppercase font-bold">Probability of Guilt</div>
            <div className={`text-5xl font-black font-mono tracking-tighter ${crime >= 90 ? "text-red-500" : "text-green-400"}`}>
              {crime}%
            </div>
            <div className="w-48 h-1 bg-gray-900 mt-2 rounded-full overflow-hidden border border-cyan-900/30">
              <div 
                className={`h-full progress-bar-fill ${crime >= 90 ? "bg-red-600 shadow-[0_0_10px_#ef4444]" : ""}`}
                style={{ width: `${crime}%` }}
              />
            </div>
          </div>

          <div className="flex flex-col items-end">
            <div className="text-[10px] text-cyan-500/70 mb-1 tracking-widest uppercase">Action Potential</div>
            <div className="text-xl text-cyan-200 font-mono">
              AP: <span className="text-white font-bold">{ap}/5</span>
            </div>
          </div>
        </div>

        <div className="mt-4 tech-border p-3 bg-black/50 border-cyan-800/50 relative overflow-hidden group">
          <div className="absolute top-0 left-0 w-1 h-full bg-cyan-500/50" />
          <div className="flex items-start gap-3">
            <span className="text-cyan-500 font-bold mt-0.5">🤖</span>
            <div className="text-sm text-cyan-300 leading-relaxed italic">
              <span className="text-cyan-500 font-bold mr-2 not-italic">[SYSTEM_JUDGE]:</span>
              {judgeMessage}
            </div>
          </div>
          <div className="tech-corner-tr opacity-30" />
        </div>
      </div>

      <div className="grid grid-cols-3 gap-6 flex-1 min-h-0 px-6 pb-4">
        {/* 左侧：联系人 */}
        <div className="tech-border flex flex-col min-h-0 bg-[#0B1323]/90">
          <div className="panel-header">
            <span className="text-cyan-300">👤 联系人列表</span>
            <span className="text-[10px] text-cyan-500/50">v2.0.4-加密状态</span>
          </div>
          <div className="p-3 flex-1 flex flex-col min-h-0">
            <div className="text-[10px] text-gray-500 mb-3 tracking-wider flex items-center gap-2">
              <span className="w-1.5 h-1.5 bg-cyan-500 rounded-full animate-pulse" />
              选择审问目标 (消耗 1 AP)
            </div>

            <div className="flex-1 overflow-y-auto min-h-0 pr-1 space-y-2">
              {contacts.map((npc) => (
                <button
                  key={npc.id}
                  className={`w-full text-left p-3 rounded transition-all border group relative overflow-hidden ${
                    !npc.unlocked 
                      ? "opacity-30 cursor-not-allowed border-gray-800 bg-gray-900/50" 
                      : "border-cyan-900/50 bg-black/30 hover:bg-cyan-900/20 hover:border-cyan-400/50"
                  } ${selectedNpc === npc.id ? "bg-cyan-950/50 border-cyan-400 shadow-[0_0_15px_rgba(6,182,212,0.1)]" : ""}`}
                  disabled={!npc.unlocked}
                  onClick={() => selectContact(npc.id)}
                >
                  {selectedNpc === npc.id && (
                    <div className="absolute left-0 top-0 w-1 h-full bg-cyan-400" />
                  )}
                  <div className="flex justify-between items-center relative z-10">
                    <span className={`font-bold ${npc.unlocked ? "text-cyan-100" : "text-gray-500"}`}>
                      {npc.unlocked ? npc.name : "未知信号"}
                    </span>
                    {npc.unlocked && (
                      <span className={`text-[10px] px-1.5 py-0.5 rounded ${npc.status === 'dead' ? 'bg-red-900/50 text-red-400 border border-red-500/30' : 'bg-cyan-900/30 text-cyan-400 border border-cyan-500/20'}`}>
                        {npc.status === 'dead' ? '已死亡' : npc.role.toUpperCase()}
                      </span>
                    )}
                  </div>
                  {npc.unlocked && selectedNpc === npc.id && (
                    <div className="mt-1 text-[8px] text-cyan-500/60 font-mono tracking-tighter">
                      通讯连接稳定 // 噪音: 0.02%
                    </div>
                  )}
                </button>
              ))}
            </div>
          </div>
          <div className="tech-corner-bl opacity-20" />
        </div>

        {/* 中间：日志 + 聊天（固定比例，不互相挤压） */}
        <div className="tech-border flex flex-col min-h-0 bg-[#0B1323]/90">
          {/* 上半部分：日志 */}
          <div className="h-[40%] min-h-0 flex flex-col">
            <div className="panel-header">
              <span className="text-cyan-300">📜 INVESTIGATION_LOG</span>
              <span className="text-[10px] text-cyan-500/50">EVENT_STREAM</span>
            </div>
            <div ref={logRef} className="flex-1 overflow-y-auto min-h-0 p-3 font-mono">
              {log.length === 0 ? (
                <div className="text-gray-500 text-xs italic">等待数据输入...</div>
              ) : (
                log.map((item, i) => (
                  <div key={i} className={`mb-1 text-xs border-l-2 pl-2 ${logColor(item.type)} border-current/20`}>
                    <span className="opacity-50 mr-2">[{item.gameHour ? `第${item.gameHour}小时` : "系统"}]</span>
                    {item.text}
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="h-px bg-gradient-to-r from-transparent via-cyan-900 to-transparent" />

          {/* 下半部分：聊天 */}
          <div className="h-[60%] min-h-0 flex flex-col">
            <div className="panel-header">
              <div className="flex items-center gap-2">
                <span className="text-cyan-300">💬 COMMS_LINK</span>
                {selectedNpcDisplay && (
                  <span className="text-[10px] text-white bg-cyan-900/50 px-2 py-0.5 rounded border border-cyan-500/30 animate-pulse">
                    CONNECTED: {selectedNpcDisplay.toUpperCase()}
                  </span>
                )}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-3 bg-black/40 min-h-0 space-y-4" ref={chatRef}>
              {(!selectedNpc || (chatHistory[selectedNpc]?.length ?? 0) === 0) ? (
                <div className="h-full flex items-center justify-center text-gray-600 text-xs tracking-widest uppercase">
                  暂无活跃的通讯频道
                </div>
              ) : (
                chatHistory[selectedNpc].map((msg, i) => {
                  const isPlayer = msg.startsWith("你：")
                  return (
                    <div key={i} className={`flex ${isPlayer ? "justify-end" : "justify-start"}`}>
                      <div className={`max-w-[85%] p-3 rounded-lg border text-sm leading-relaxed ${
                        isPlayer 
                          ? "bg-cyan-950/40 border-cyan-500/30 text-cyan-50" 
                          : "bg-gray-900/60 border-gray-700/50 text-gray-200"
                      } relative group`}>
                        <div className={`absolute top-0 ${isPlayer ? "right-0" : "left-0"} w-4 h-1 bg-cyan-500/50`} />
                        <div dangerouslySetInnerHTML={{ __html: highlightKeywords(msg) }} />
                        <div className={`mt-1 text-[8px] opacity-30 font-mono ${isPlayer ? "text-right" : "text-left"}`}>
                          {isPlayer ? "发送自：用户终端" : "接收自：远程节点"}
                        </div>
                      </div>
                    </div>
                  )
                })
              )}
              {isSending && (
                <div className="flex justify-start">
                  <div className="bg-gray-900/60 border border-gray-700/50 p-3 rounded-lg flex items-center gap-2">
                    <div className="flex gap-1">
                      <div className="w-1.5 h-1.5 bg-cyan-500 rounded-full animate-bounce" style={{ animationDelay: '0s' }} />
                      <div className="w-1.5 h-1.5 bg-cyan-500 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }} />
                      <div className="w-1.5 h-1.5 bg-cyan-500 rounded-full animate-bounce" style={{ animationDelay: '0.4s' }} />
                    </div>
                    <span className="text-[10px] text-cyan-500/50 tracking-widest uppercase">正在解密回复...</span>
                  </div>
                </div>
              )}
            </div>

            <div className="p-3 bg-black/60 border-t border-cyan-900/30">
              <div className="flex gap-2">
                <div className="flex-1 relative group">
                  <input
                    ref={chatInputRef}
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") sendMessage()
                    }}
                    placeholder={selectedNpc ? "传输加密讯息..." : "请先选择联系人以建立通讯..."}
                    disabled={!selectedNpc || isSending}
                    className="w-full bg-black/80 border border-cyan-900/50 p-2.5 rounded text-sm focus:border-cyan-400 focus:outline-none transition-all placeholder:text-gray-700"
                  />
                  <div className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] text-cyan-900 group-focus-within:text-cyan-400 font-mono">
                    LN:01
                  </div>
                </div>

                <button 
                  onClick={sendMessage} 
                  disabled={isSending || !chatInput.trim() || !selectedNpc}
                  className={`btn-glitch px-6 rounded font-bold text-xs tracking-widest uppercase transition-all ${
                    isSending || !chatInput.trim() || !selectedNpc
                      ? "bg-gray-800 text-gray-600 cursor-not-allowed border border-gray-700" 
                      : "bg-cyan-900/50 text-cyan-400 border border-cyan-500/50 hover:bg-cyan-500 hover:text-white"
                  }`}
                >
                  {isSending ? "传输中" : "发送"}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* 右侧：新增4个模块 + 关键词 */}
        <div className="tech-border flex flex-col min-h-0 bg-[#0B1323]/90">
          <div className="panel-header">
            <span className="text-cyan-300">📁 案件档案库</span>
            <span className="text-[10px] text-cyan-500/50">本地数据库_V2.0</span>
          </div>

          <div className="flex-1 overflow-y-auto min-h-0 p-3 space-y-3">
            {/* 📁 玩家档案 */}
            <div className="border border-cyan-900/30 rounded overflow-hidden bg-black/20">
              <button
                className={`w-full px-3 py-2 text-left flex justify-between items-center transition-colors ${folders.player ? "bg-cyan-900/20" : "hover:bg-cyan-900/10"}`}
                onClick={() => setFolders((prev) => ({ ...prev, player: !prev.player }))}
              >
                <span className="text-sm font-bold text-cyan-200">📁 {caseFiles.playerProfile.title}</span>
                <span className="text-[10px] opacity-50">{folders.player ? "收起" : "展开"}</span>
              </button>
              {folders.player && <div className="border-t border-cyan-900/30">{renderCaseFile("playerProfile")}</div>}
            </div>

            {/* 📁 受害者档案 */}
            <div className="border border-cyan-900/30 rounded overflow-hidden bg-black/20">
              <button
                className={`w-full px-3 py-2 text-left flex justify-between items-center transition-colors ${folders.victim ? "bg-cyan-900/20" : "hover:bg-cyan-900/10"}`}
                onClick={() => setFolders((prev) => ({ ...prev, victim: !prev.victim }))}
              >
                <span className="text-sm font-bold text-cyan-200">📁 {caseFiles.victimProfile.title}</span>
                <span className="text-[10px] opacity-50">{folders.victim ? "收起" : "展开"}</span>
              </button>
              {folders.victim && <div className="border-t border-cyan-900/30">{renderCaseFile("victimProfile")}</div>}
            </div>

            {/* 📁 预约名单 */}
            <div className="border border-cyan-900/30 rounded overflow-hidden bg-black/20">
              <button
                className={`w-full px-3 py-2 text-left flex justify-between items-center transition-colors ${folders.schedule ? "bg-cyan-900/20" : "hover:bg-cyan-900/10"}`}
                onClick={() => setFolders((prev) => ({ ...prev, schedule: !prev.schedule }))}
              >
                <span className="text-sm font-bold text-cyan-200">
                  📁 {unlockedFolders.includes("appointmentList") ? caseFiles.appointmentList.title : "【加密档案：未解锁】"}
                </span>
                <span className="text-[10px] opacity-50">{folders.schedule ? "收起" : "展开"}</span>
              </button>
              {folders.schedule && <div className="border-t border-cyan-900/30">{renderCaseFile("appointmentList")}</div>}
            </div>

            {/* 📁 安布罗修斯调查 */}
            <div className="border border-cyan-900/30 rounded overflow-hidden bg-black/20">
              <button
                className={`w-full px-3 py-2 text-left flex justify-between items-center transition-colors ${folders.amber ? "bg-cyan-900/20" : "hover:bg-cyan-900/10"}`}
                onClick={() => setFolders((prev) => ({ ...prev, amber: !prev.amber }))}
              >
                <span className="text-sm font-bold text-cyan-200">
                  📁 {unlockedFolders.includes("ambrosiusFile") ? caseFiles.ambrosiusFile.title : "【加密档案：未解锁】"}
                </span>
                <span className="text-[10px] opacity-50">{folders.amber ? "收起" : "展开"}</span>
              </button>
              {folders.amber && <div className="border-t border-cyan-900/30">{renderCaseFile("ambrosiusFile")}</div>}
            </div>

            {/* 📁 歌星海伦档案 */}
            <div className="border border-cyan-900/30 rounded overflow-hidden bg-black/20">
              <button
                className={`w-full px-3 py-2 text-left flex justify-between items-center transition-colors ${folders.helen ? "bg-cyan-900/20" : "hover:bg-cyan-900/10"}`}
                onClick={() => setFolders((prev) => ({ ...prev, helen: !prev.helen }))}
              >
                <span className="text-sm font-bold text-cyan-200">
                  📁 {unlockedFolders.includes("helenProfile") ? caseFiles.helenProfile.title : "【加密档案：未解锁】"}
                </span>
                <span className="text-[10px] opacity-50">{folders.helen ? "收起" : "展开"}</span>
              </button>
              {folders.helen && <div className="border-t border-cyan-900/30">{renderCaseFile("helenProfile")}</div>}
            </div>

            {/* 📁 新闻时间线 */}
            {unlockedFolders.includes("news") && (
              <div className="border border-cyan-900/30 rounded overflow-hidden bg-black/20">
                <button
                  className={`w-full px-3 py-2 text-left flex justify-between items-center transition-colors ${folders.news ? "bg-cyan-900/20" : "hover:bg-cyan-900/10"}`}
                  onClick={() => setFolders((prev) => ({ ...prev, news: !prev.news }))}
                >
                  <span className="text-sm font-bold text-cyan-200">📁 新闻简报库</span>
                  <span className="text-[10px] opacity-50">{folders.news ? "收起" : "展开"}</span>
                </button>
                {folders.news && (
                  <div className="px-3 pb-3 pt-2 text-sm text-gray-300 space-y-3 border-t border-cyan-900/30">
                    <div className="space-y-2">
                      {newsTimeline.length === 0 ? (
                        <div className="text-gray-600 text-xs italic">暂无广播数据</div>
                      ) : (
                        newsTimeline.map((e, idx) => (
                          <div key={`${e.hour}-${idx}`} className="text-xs leading-5 p-2 bg-black/40 border-l border-cyan-500/30">
                            <div className="flex justify-between mb-1">
                              <span className="text-cyan-500 font-bold">时标: H{e.hour}</span>
                              <span className={e.news.delta < 0 ? "text-green-400" : "text-red-400"}>
                                {e.news.delta < 0 ? "稳定性提升" : "嫌疑度增加"}
                              </span>
                            </div>
                            {e.news.text}
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* 📁 关键词 */}
            <div className="border border-cyan-900/30 rounded overflow-hidden bg-black/20">
              <button
                className={`w-full px-3 py-2 text-left flex justify-between items-center transition-colors ${folders.keywords ? "bg-cyan-900/20" : "hover:bg-cyan-900/10"}`}
                onClick={() => setFolders((prev) => ({ ...prev, keywords: !prev.keywords }))}
              >
                <span className="text-sm font-bold text-cyan-200">📁 已解密关键词</span>
                <span className="text-[10px] opacity-50">{folders.keywords ? "收起" : "展开"}</span>
              </button>
              {folders.keywords && (
                <div className="px-3 pb-3 pt-2 border-t border-cyan-900/30">
                  {keywords.length === 0 ? (
                    <div className="text-gray-600 text-xs italic">暂无恢复数据</div>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {keywords.map((k, i) => (
                        <span key={i} className="px-2 py-1 bg-cyan-900/30 border border-cyan-500/20 text-yellow-300 text-[10px] rounded tracking-wider">
                          {k.toUpperCase()}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
          <div className="tech-corner-tr opacity-20" />
        </div>
      </div>

      {/* 底部操作区 */}
      <div className="px-6 pb-6 relative z-10">
        <div className="flex justify-center gap-6">
          <button
            className="btn-glitch group relative px-8 py-3 bg-indigo-900/40 border border-indigo-500/50 text-indigo-100 rounded text-sm font-bold tracking-[0.2em] hover:bg-indigo-500 hover:text-white transition-all overflow-hidden"
            onClick={handleFragment}
          >
            <div className="absolute inset-0 bg-indigo-400/10 translate-y-full group-hover:translate-y-0 transition-transform" />
            断片回忆 (-2AP)
          </button>

          <button
            className="btn-glitch group relative px-8 py-3 bg-red-900/40 border border-red-500/50 text-red-100 rounded text-sm font-bold tracking-[0.2em] hover:bg-red-500 hover:text-white transition-all overflow-hidden"
            onClick={nextHour}
          >
            <div className="absolute inset-0 bg-red-400/10 translate-y-full group-hover:translate-y-0 transition-transform" />
            推演时间 (0AP)
          </button>
        </div>

        <button
          className="absolute right-6 bottom-6 px-4 py-2 bg-gray-900/80 hover:bg-red-900/20 text-gray-500 hover:text-red-400 rounded border border-gray-800 hover:border-red-900/50 transition-all text-[10px] font-mono tracking-tighter"
          onClick={() => {
            if (confirm("确定要重新开始游戏吗？当前的调查进度将丢失。")) {
              resetGame()
              setGameState("intro")
            }
          }}
        >
          [!] 重启审判系统
        </button>
      </div>
    </div>
  )
}
