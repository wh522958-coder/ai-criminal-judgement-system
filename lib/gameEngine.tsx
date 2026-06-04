import { fragments } from "@/data/fragments";

// 🧠 正确案件时间线（核心逻辑）
// 📍 标准时间顺序（不可更改）
export const CASE_TIMELINE = [
  "布伦特就诊完毕后枪杀亨利（10:30）",
  "布伦特伪造蜂鸣器信号，引导霍华德上楼（10:45）",
  "布伦特与霍华德将尸体移至会议室，销毁牙科档案",
  "布伦特假扮医生，为安伯里奥兹进行手术并投毒（11:15）",
  "安伯里奥兹离开，弗兰克目击“假牙医”送客并发现会议室尸体",
  "赖利醉酒闯入，与布伦特争执后被打晕（11:40）",
  "布伦特将亨利尸体拖回诊室，布置自杀假象并嫁祸赖利",
  "海伦闯入诊室发现尸体，赖利持空枪晕倒在旁（11:50）",
] as const;

export function drawFragment(unlockedKeywords: string[]) {
  // 采用“按顺序补全时间线关键词”的抽取方式
  const fragment =
    fragments.find(
      (f) => f.unlockKeyword && !unlockedKeywords.includes(f.unlockKeyword)
    ) || fragments[fragments.length - 1];

  return {
    fragment,
    unlockedKeyword:
      fragment.unlockKeyword && !unlockedKeywords.includes(fragment.unlockKeyword)
        ? fragment.unlockKeyword
        : null,
    unlockedContact: null as string | null,
    crimeChange: fragment.crimeChange ?? 0,
  };
}
