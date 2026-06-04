export type Fragment = {
  id: string;
  title: string;
  description: string;
  crimeChange: number;
  unlockKeyword?: string;
  weight: number;
};

export const fragments: Fragment[] = [
  {
    id: "frag_1",
    title: "扭曲的身影",
    description: "记忆中，当你醉醺醺地闯入诊室时，面前那个穿着白大褂的‘亨利’显得有些陌生。他看起来比往常要高一些，也更瘦削，动作中带着一种不属于亨利的冷峻感。",
    crimeChange: -5,
    unlockKeyword: "身份存疑",
    weight: 10,
  },
  {
    id: "frag_2",
    title: "无声的火花",
    description: "你记起自己确实扣动了扳机，枪口对准了那个‘亨利’，但耳边并没有传来预想中的巨响，只有金属撞击的空洞声。那把枪里根本没有子弹。",
    crimeChange: -5,
    unlockKeyword: "枪支无弹",
    weight: 10,
  },
  {
    id: "frag_3",
    title: "激烈的冲突",
    description: "碎片式的记忆涌现：你曾疯狂地咆哮着，冲向亨利要求解除合同，你们扭打在一起，桌上的器械散落一地。你对他的痛恨在酒精的催化下几乎失控。",
    crimeChange: 5,
    unlockKeyword: "打架",
    weight: 10,
  },
  {
    id: "frag_4",
    title: "合同的阴影",
    description: "你记起在酒馆喝闷酒时，脑子里全是那份该死的解约合同。亨利拒绝了你的所有提议，他想把你彻底踢出诊所，让你背负巨额债务。",
    crimeChange: 3,
    unlockKeyword: "解约",
    weight: 10,
  },
  {
    id: "frag_5",
    title: "后门的冷风",
    description: "记起进入诊室前，你似乎是从后门溜进去的。当时后门虚掩着，冷风灌了进来，你甚至听到了楼梯上传来急促的脚步声。",
    crimeChange: -2,
    unlockKeyword: "后门",
    weight: 8,
  },
  {
    id: "frag_6",
    title: "会议室的异样",
    description: "在会议室的角落发现了一些血迹，且地毯上有明显的拖拽痕迹，似乎有人曾将重物从诊室搬运至此。",
    crimeChange: -5,
    unlockKeyword: "会议室",
    weight: 5,
  },
  {
    id: "frag_7",
    title: "长流的水龙头",
    description: "案发后诊室的水龙头一直开着。这通常是亨利就诊时的习惯，但在他死后水龙头仍在流水，显然是有人在伪装他在场的假象。",
    crimeChange: -2,
    unlockKeyword: "水龙头",
    weight: 5,
  },
  {
    id: "frag_8",
    title: "蜂鸣器的时间差",
    description: "门童证词显示蜂鸣器响过两次，但布伦特离开的时间与第二次蜂鸣器响起的时间存在微妙的重合。布伦特利用门童接人的间隙制造了自己已离开的假象。",
    crimeChange: -3,
    unlockKeyword: "蜂鸣器",
    weight: 5,
  },
  {
    id: "frag_9",
    title: "地毯上的拖痕",
    description: "从会议室到你倒地位置的路径上，有单人搬运重物留下的不规则拖痕，说明凶手曾试图重新布置现场。",
    crimeChange: -3,
    unlockKeyword: "拖痕",
    weight: 5,
  },
];
