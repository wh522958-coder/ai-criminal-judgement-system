export function judgeEngine(
  keywords: string[],
  crime: number,
  contacts: string[],
  evidence: string[]
) {
  let message = "AI审判员正在分析伦敦莫利诊所的案件资料...";

  const hasSchedule = keywords.includes("预约名单");
  const hasIdentityDoubt = keywords.includes("身份存疑");
  const hasEmptyGun = keywords.includes("枪支无弹");
  const hasAmbrosiusDead = keywords.includes("安伯里奥兹") && crime < 95;

  if (crime >= 95) {
    if (!hasSchedule) {
      message = "赖利，目前的形势对你极其不利。除了醉酒的胡言乱语，你无法提供任何有效的不在场证明。建议你先从最基础的信息查起，比如当天的预约名单，挨个询问一下相关人员。";
    } else {
      message = "虽然拿到了名单，但你的嫌疑依然是最高的。名单上的每一个人，你都仔细询问过了吗？不要漏掉任何细节。";
    }
  } else if (crime >= 85) {
    if (hasIdentityDoubt) {
      message = "‘身份存疑’……这是一个有趣的切入点。如果那个‘亨利’不是亨利，那么真正的亨利去哪了？继续挖掘那段被酒精模糊的记忆。";
    } else {
      message = "调查有了初步进展，但还远远不够。你对案发当天的记忆依然支离破碎，试着再深入回忆一下，有没有什么被你忽略的细节。";
    }
  } else if (crime >= 75) {
    if (hasAmbrosiusDead) {
      message = "安伯里奥兹的死让案件变得扑朔迷离。建议你调查他与预约名单上其他人的关联。";
    } else if (hasEmptyGun) {
      message = "‘枪支无弹’是一个极其关键的脱罪证据。如果你没有装弹，那么致命的一枪是谁开的？";
    } else {
      message = "现场的疑点正在增加。继续寻找能串联这些碎片的关键。";
    }
  } else if (crime >= 60) {
    message = "调查已进入核心阶段。某些隐藏的关系网正在浮出水面。如果你能证明某些人之间存在利益冲突或隐秘关联，你的犯罪指数将大幅下降。";
  } else {
    message = "真相的拼图已基本完成。现在你需要的是最后的临门一脚，将所有的证据呈给法庭，洗清你的罪名。";
  }

  return {
    message: message.trim(),
  };
}
