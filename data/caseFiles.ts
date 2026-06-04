export type CaseFileSection = {
  id: string;
  text: string;
  unlockKeyword?: string;
};

export type CaseFile = {
  title: string;
  sections: CaseFileSection[];
};

export const caseFiles: Record<string, CaseFile> = {
  playerProfile: {
    title: "赖利先生（玩家）档案",
    sections: [
      {
        id: "player_basic",
        text: "亨利的诊所搭档。案发当晚处于醉酒状态，曾与亨利发生激烈争执。",
      },
      {
        id: "player_suspect",
        text: "被发现时手持枪支晕倒在亨利尸体旁。因严重的财务危机和解约矛盾被列为头号嫌疑人。",
      },
      {
        id: "player_gun_status",
        text: "深度回忆显示：你手中的那把手枪当时其实是空膛的，并未装填子弹。",
        unlockKeyword: "枪支无弹",
      },
    ],
  },
  victimProfile: {
    title: "亨利·莫利先生档案",
    sections: [
      {
        id: "victim_basic",
        text: "知名牙医，诊所老板。死于近距离枪击，尸体最初被发现于诊室地板。",
      },
      {
        id: "victim_forensic",
        text: "法医分析显示，死后尸体曾被大范围移动（从会议室移回诊室）。",
        unlockKeyword: "拖痕",
      },
      {
        id: "victim_gladys",
        text: "生前曾多次劝说助手格拉迪丝放弃与弗兰克的恋情。",
        unlockKeyword: "恋情",
      },
    ],
  },
  appointmentList: {
    title: "当日预约名单",
    sections: [
      {
        id: "list_main",
        text: "1. 阿利斯太尔·布伦特（银行家） - 10:00\n2. 霍华德·赖克斯（美国青年） - 10:45\n3. 安伯里奥兹先生（希腊商人） - 11:15\n4. 海伦·蒙特雷索（歌星） - 11:45",
      },
      {
        id: "list_frank",
        text: "*注：弗兰克·卡特不在预约名单内，但曾被目击在11点50分左右进入诊所。",
        unlockKeyword: "未预约的客人",
      },
    ],
  },
  ambrosiusFile: {
    title: "安伯里奥兹调查报告",
    sections: [
      {
        id: "ambrosius_basic",
        text: "从印度归来的希腊商人，真实身份疑似为多面间谍。案发当日在诊所接受了“亨利”的牙齿修补手术。",
      },
      {
        id: "ambrosius_death",
        text: "死亡确认：安伯里奥兹被发现死于他在摄政公园附近的公寓内。\n死亡时间：预计为案发（诊所就诊）后的第三日晚间。由于补牙填充物内的药剂缓慢挥发，导致其在三天后毒发身亡。",
      },
      {
        id: "ambrosius_cause",
        text: "死亡原因：急性中毒。法医在受害者补牙的填充物中发现了过量的普鲁卡因和肾上腺素残留。这种剂量在密封状态下会缓慢挥发，并在数日后导致致命的中毒反应。",
      },
    ],
  },
  helenProfile: {
    title: "海伦·蒙特雷索档案",
    sections: [
      {
        id: "helen_basic",
        text: "著名歌星，诊所VIP客户。曾狂热追求亨利，但始终未得到回应，双方存在公开的私人恩怨。",
      },
      {
        id: "helen_discover",
        text: "11点50分闯入诊室，成为第一现场发现者。",
      },
    ],
  },
};
