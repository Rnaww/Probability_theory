export interface Reply {
  label: string;
  text: string;
  fact?: string;
  choices?: string[];
  lab?: boolean;
}
interface Topic {
  question: string;
  test: RegExp;
  fact: string;
  yes: boolean;
  lab?: boolean;
}
export const topics: Topic[] = [
  {
    question: '封条被打开过吗？',
    test: /调包|换.*信|拆.*信|封条|封口|改.*预测|换.*预测|换牌/,
    fact: '封存后信封始终在调查员手里，封条完整；现场也没有换牌。',
    yes: false,
  },
  {
    question: '他碰过现场的牌吗？',
    test: /摸|碰|接触|牌背|记号|偷看|透视|窥视/,
    fact: '林先生一直在隔离线外。他没有接触现场的牌，也看不见机内。',
    yes: false,
  },
  {
    question: '他参加过以前的演示吗？',
    test: /参加|到场|去过|来过|在场|观众|签到|见过.*机器/,
    fact: '上周公开演示的签到簿上有林先生的名字。',
    yes: true,
  },
  {
    question: '他拿过旧演示的记录吗？',
    test: /记录|旧单|底稿|抄|打印|留存|曾经.*牌序|[以之]前.*(牌序|顺序|结果)|见过.*(牌序|顺序)|记住|彩排.*(相同|一样)/,
    fact: '上周演示结束后，每位观众都可领取完整出牌清单。林先生领取的那份与预测逐位吻合。',
    yes: true,
  },
  {
    question: '机器每一轮都一样吗？',
    test: /每(一)?[次轮局]|一直.*(一样|相同)|连续|固定牌序|写死|循环|周期/,
    fact: '连续运行的第二轮与信中的清单不同。',
    yes: false,
    lab: true,
  },
  {
    question: '正式演示前机器重启过吗？',
    test: /重启|重开|开机|断电|关机|重置|启动日志/,
    fact: '电源日志显示，上周演示和本次演示所记录的都是冷启动后的第一轮。',
    yes: true,
    lab: true,
  },
  {
    question: '两场演示的起始牌序相同吗？',
    test: /起始牌|初始牌|进牌|装牌|原始牌|排序|牌.*(起点|归位)|牌.*(初始|最初).*顺序|开局.*牌/,
    fact: '启动时分拣槽会将牌按固定顺序归位。两次演示的进牌清单一致。',
    yes: true,
    lab: true,
  },
  {
    question: '程序从相同状态开始吗？',
    test: /程序|参数|状态|种子|伪随机|软件|算法|随机数|设置|随机源|起始数字|起步时的数字/,
    fact: '两份启动日志里的程序版本及初值相同。本轮洗牌的全部选择都由程序从这个初值生成。',
    yes: true,
    lab: true,
  },
  {
    question: '机器真的洗了牌吗？',
    test: /洗过|洗了|洗牌|机器.*工作|没洗|发牌过程/,
    fact: '录像中可以逐张核对，出牌顺序确实改变了。',
    yes: true,
  },
  {
    question: '有人暗中告诉他答案吗？',
    test: /同伙|暗号|串通|内应|贿赂|通风报信/,
    fact: '调查排除了同伙和现场传讯。',
    yes: false,
  },
  {
    question: '预测是碰巧猜中的吗？',
    test: /巧合|运气|碰巧|瞎猜|猜中|蒙的|预知|超能力/,
    fact: '林先生有依据地写下预测。',
    yes: false,
  },
];
const confirm = (q: string) => q.replace(/[吗么呢嘛？?。\s]/g, '');
export const hints = [
  '如果信封一直没人碰，写信的人在封口前就可能掌握什么？',
  '找出两场演示共同的起点。你可以查人，也可以查电源日志。',
  '试着对比连续运行和完整重启，再分别改变进牌顺序与程序初值。',
];
export function interrogate(raw: string): Reply {
  const q = raw.trim();
  const exact = topics.find((t) => confirm(q) === confirm(t.question));
  const found = exact ? [exact] : topics.filter((t) => t.test.test(q));
  if (!exact && /见过.*牌|看过.*牌/.test(q) && !/(牌序|顺序|偷看|记录)/.test(q))
    return {
      label: '需要澄清',
      text: '你想查他接触过现场的牌，还是以前见过相同顺序？',
      choices: [topics[1].question, topics[3].question],
    };
  if (/作弊|作假|动手脚/.test(q) && !found.length)
    return {
      label: '需要澄清',
      text: '你怀疑的是哪种手段？',
      choices: [topics[0].question, topics[1].question, topics[9].question],
    };
  if (/谁写|谁.*预测|亲笔/.test(q))
    return {
      label: '笔迹鉴定',
      text: '林先生在封存前亲自写下预测。',
      fact: '林先生在封存前亲自写下预测。',
    };
  if (/什么时候|何时|提前|事先/.test(q) && /写|封|预测/.test(q))
    return {
      label: '封存记录',
      text: '装牌前，调查员已签收并保管密封信。',
      fact: '装牌前，调查员已签收并保管密封信。',
    };
  if (/同一副|同一套牌|这副牌.*上周/.test(q))
    return {
      label: '物证清单',
      text: '两场使用相同规格的标准 52 张牌；案卷未记载纸牌是否来自同一盒。',
    };
  if (found.length > 1)
    return {
      label: '需要澄清',
      text: '这里涉及几个判断。你想先核实哪一件？',
      choices: found.map((t) => t.question),
    };
  if (found.length === 1) {
    const t = found[0];
    // An arbitrary sentence containing a topic need not assert the canonical proposition.
    if (!exact && /没|无|并非|不是|未曾|不会|不曾/.test(q))
      return { label: '事实核对', text: t.fact, fact: t.fact, lab: t.lab };
    if (!exact && /吗|么|是不是|有没有|是否|对不对/.test(q) && !/为什么|怎么|还是|或者/.test(q))
      return { label: '事实核对', text: t.fact, fact: t.fact, lab: t.lab };
    if (!exact)
      return {
        label: '核对问意',
        text: '这句话可能有不同的理解。请选择要核查的事实，或重新表述。',
        choices: [t.question],
      };
    return { label: t.yes ? '是' : '否', text: t.fact, fact: t.fact, lab: t.lab };
  }
  if (/生日|天气|衣服|星座|性别|发型/.test(q))
    return { label: '无关', text: '这项细节不影响信中牌序，与本案无关。' };
  if (/年龄|几岁|哪年|住址|几点吃|家人/.test(q))
    return { label: '未记载', text: '案卷没有记载这项信息。' };
  return {
    label: '需要澄清',
    text: '我还没理解这个问题。可以换一种说法，或从下面一个方向追问。',
    choices: [topics[0].question, topics[2].question, topics[8].question],
  };
}
// Partial explanations get focused feedback; a complete paraphrase can proceed directly.
export function assess(text: string) {
  const record =
    /(旧|以前|上次|之前|上周|上回|过去|演示|彩排|先前).{0,12}(记录|清单|牌序|结果|顺序|牌单)|抄.{0,8}(记录|牌单)/.test(
      text,
    );
  const cards =
    /(相同|固定|一样|同一|还原|恢复|重置|同样).{0,9}(牌序|顺序|进牌)|(?:进牌|初始牌序|起始牌序|牌的顺序).{0,8}(相同|固定|一样|归位|一致)/.test(
      text,
    );
  const program =
    /(相同|固定|同一|同样|一样|恢复|重置).{0,8}(程序起点|初值|种子|起始数字|程序状态|程序初始状态)|(?:重跑|重新跑|重新执行|重新走|再跑).{0,5}(?:同一段|同一套|同样的|一模一样的)(?:程序|流程|步骤)|(?:种子|初值|起始数字|程序状态|程序起点).{0,8}(相同|固定|一样|一致|复原)/.test(
      text,
    );
  const complete =
    record &&
    cards &&
    program &&
    !/(不是|并非|不一样|不同|不相同|没有|未曾|没拿|瞎猜|作弊)/.test(text);
  return {
    complete,
    feedback: !record
      ? '这份预测最初来自哪里？'
      : !cards
        ? '机器前后两次拿到的输入有什么关系？'
        : !program
          ? '即使拿到相同的牌，机器如何重走同一段洗牌过程？'
          : '请用下方三项因果判断确认你的意思。',
  };
}
