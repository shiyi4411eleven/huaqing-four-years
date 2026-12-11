import { CHARACTER_REGISTRY } from './characters';
import type { PhoneMessage, PhoneMoment, SagaState } from './types';

/**
 * 校园微聊与朋友圈（每学期均配备消息与动态，每条提供 3 个无剧透自然选项，包含真实负面效果可能）
 */
export function buildPhoneFeedForSemester(
  semester: number,
  state: SagaState,
): { moments: PhoneMoment[]; messages: PhoneMessage[] } {
  const moments: PhoneMoment[] = [];
  const messages: PhoneMessage[] = [];

  if (semester === 1) {
    moments.push({
      id: 'mom_1_lin',
      semester: 1,
      authorId: 'lin',
      location: '华清银杏老街',
      content: '今天拍到一只超级胖的学霸大橘，趴在教学楼台阶上晒太阳！希望大三前真的能靠画画养活自己呀。',
      handled: false,
      options: [
        {
          id: 'm1_l1',
          label: '一定能！回头我当你的第一个付费读者',
          replyPreview: '林鹿鸣：嘿嘿说定了哦，给你留签名版！',
          effects: { affinity: { lin: 6 }, trust: { lin: 5 } },
        },
        {
          id: 'm1_l2',
          label: '点赞，顺便问她胶片在哪冲扫便宜',
          replyPreview: '林鹿鸣：发你店铺定位啦，报我名字打九折！',
          effects: { affinity: { lin: 4 }, stats: { charm: 2 } },
        },
        {
          id: 'm1_l3',
          label: '实话讲，画画很难变现，不如早点准备转金融',
          replyPreview: '林鹿鸣：……谢谢建议，但我还是想再试一试。（她沉默着删掉了这条回复提醒）',
          effects: { affinity: { lin: -6 }, trust: { lin: -5 } },
        },
      ],
    });
    messages.push({
      id: 'msg_1_su',
      semester: 1,
      fromId: 'su',
      preview: '明天高数期中模拟，我多印了一份重点公式，要不要带给你？',
      handled: false,
      options: [
        {
          id: 'ms1_s1',
          label: '太救命了！明天三楼靠窗位我提前帮你买热豆浆',
          replyText: '苏晚晴：嗯，别买太甜的，谢谢。',
          effects: { stats: { academic: 5, wealth: -2 }, affinity: { su: 7 }, trust: { su: 6 } },
        },
        {
          id: 'ms1_s2',
          label: '谢啦学委，我刚好自己也理了一份，明天互对！',
          replyText: '苏晚晴：好，正好看看你的解题思路。',
          effects: { stats: { academic: 6 }, affinity: { su: 5 }, trust: { su: 7 } },
        },
        {
          id: 'ms1_s3',
          label: '不用啦，高数随便考考就能过，今晚我打算通宵打游戏',
          replyText: '苏晚晴：那你早点休息吧，不打扰了。',
          effects: { stats: { academic: -3, energy: 4 }, affinity: { su: -5 }, trust: { su: -4 } },
        },
      ],
    });
  } else if (semester === 2) {
    moments.push({
      id: 'mom_2_gu',
      semester: 2,
      authorId: 'gu',
      location: '华清创协路演厅',
      content: '最烦两种人：自己不干活还抢功的，以及光喊口号拿不出数据的。创协招新复试，只看真本事。',
      handled: false,
      options: [
        {
          id: 'm2_g1',
          label: '点赞：说得太对了，等我带着数据方案去见学姐',
          replyPreview: '顾知微：拭目以待。',
          effects: { unlockChar: 'gu', affinity: { gu: 7 }, stats: { career: 4 } },
        },
        {
          id: 'm2_g2',
          label: '评论：学姐是不是遇到不靠谱的队友了？注意别熬太晚',
          replyPreview: '顾知微：小事而已，管好你自己的复试材料。',
          effects: { unlockChar: 'gu', affinity: { gu: 4 }, stats: { charm: 2 } },
        },
        {
          id: 'm2_g3',
          label: '留言调侃：社团活动而已，学姐没必要要求这么严吧',
          replyPreview: '顾知微没有回复，直接把这条评论折叠了。',
          effects: { unlockChar: 'gu', affinity: { gu: -6 }, trust: { gu: -6 } },
        },
      ],
    });
    messages.push({
      id: 'msg_2_su',
      semester: 2,
      fromId: 'su',
      preview: '课题组那个陈思远已经两周没交代码了……我心里有点发慌。',
      handled: false,
      options: [
        {
          id: 'ms2_s1',
          label: '立刻把代码传学校私有Git留时间戳，千万别全放公共U盘！',
          replyText: '苏晚晴：听你的，我今晚就把所有历史版本都备份好！',
          effects: { affinity: { su: 8 }, trust: { su: 10 }, setFlags: ['su_git_prepared'] },
        },
        {
          id: 'ms2_s2',
          label: '安慰她别多想，实在不行跟导师反映一下',
          replyText: '苏晚晴：嗯……希望是我多虑了。',
          effects: { affinity: { su: 4 } },
        },
        {
          id: 'ms2_s3',
          label: '小组作业不都这样吗，能顺顺利利交上去拿分就行啦',
          replyText: '苏晚晴：……你不明白这笔奖学金对我多重要。算了，打扰了。',
          effects: { affinity: { su: -7 }, trust: { su: -8 } },
        },
      ],
    });
  } else if (semester === 3) {
    moments.push({
      id: 'mom_3_jiang',
      semester: 3,
      authorId: 'jiang',
      location: '华清南苑剧场后台',
      content: '迎新晚会彩排完嗓子快冒烟了，不过刚刚有个音乐厂牌老板说要签我发专辑！梦想是不是要成真了？',
      handled: false,
      options: [
        {
          id: 'm3_j1',
          label: '先恭喜，但千万别急着签长约！违约金条款一定要找懂行的人看',
          replyPreview: '江映月：哈哈你怎么跟老干部似的，行，签之前发你瞅瞅！',
          effects: { unlockChar: 'jiang', affinity: { jiang: 8 }, trust: { jiang: 9 } },
        },
        {
          id: 'm3_j2',
          label: '热烈祝贺！等发了首专记得给我留张亲签黑胶',
          replyPreview: '江映月：必须的！到时候第一排给你留座！',
          effects: { unlockChar: 'jiang', affinity: { jiang: 5 }, stats: { charm: 2 } },
        },
        {
          id: 'm3_j3',
          label: '泼盆冷水：小厂牌十个有九个是坑，别做白日梦了',
          replyPreview: '江映月：……会说话就多说点，不会说可以闭麦。',
          effects: { unlockChar: 'jiang', affinity: { jiang: -6 }, trust: { jiang: -5 } },
        },
      ],
    });
    messages.push({
      id: 'msg_3_gu',
      semester: 3,
      fromId: 'gu',
      preview: '周末创协有个闭门路演复盘会，缺一个负责数据核验的人，你来不来？',
      handled: false,
      options: [
        {
          id: 'ms3_g1',
          label: '没问题，把底表发我，今晚先帮你过一遍口径',
          replyText: '顾知微：干脆利落。底表发你邮箱了，明早九点见。',
          effects: { unlockChar: 'gu', stats: { career: 5, energy: -4 }, affinity: { gu: 7 }, trust: { gu: 8 } },
        },
        {
          id: 'ms3_g2',
          label: '周末刚好安排了别的事，不过我可以帮你远程看一下核心页',
          replyText: '顾知微：也行，你挑最关键的三张表批注发我就好。',
          effects: { unlockChar: 'gu', stats: { career: 2 }, affinity: { gu: 3 }, trust: { gu: 4 } },
        },
        {
          id: 'ms3_g3',
          label: '满口答应下来，结果临时贪玩睡过了头忘了发回邮件',
          replyText: '顾知微：如果做不到，下次直接拒绝比放鸽子体面。',
          effects: { unlockChar: 'gu', affinity: { gu: -7 }, trust: { gu: -9 }, stats: { energy: 5 } },
        },
      ],
    });
  } else if (semester === 4) {
    moments.push({
      id: 'mom_4_su',
      semester: 4,
      authorId: 'su',
      location: '华清图书馆三楼',
      content: '四月的风把窗台上的草稿纸吹得满地都是。忙完这一轮建模，好想去老街喝一杯温热豆浆。',
      handled: false,
      options: [
        {
          id: 'm4_s1',
          label: '评论：正好顺路，晚上闭馆后我请客',
          replyPreview: '苏晚晴：嗯，那我不客气了，还是无糖的。',
          effects: { affinity: { su: 6 }, trust: { su: 5 }, stats: { wealth: -2 } },
        },
        {
          id: 'm4_s2',
          label: '点个赞，留言夸她这版图表配色比上学期好看多了',
          replyPreview: '苏晚晴：谢谢，终于把冗余线条删干净了。',
          effects: { affinity: { su: 4 }, stats: { charm: 2 } },
        },
        {
          id: 'm4_s3',
          label: '随口吐槽：天都热了谁还喝热豆浆啊，卷王真讲究',
          replyPreview: '苏晚晴没再回复，默默把这条动态设成了仅自己可见。',
          effects: { affinity: { su: -5 }, trust: { su: -4 } },
        },
      ],
    });
    messages.push({
      id: 'msg_4_lin',
      semester: 4,
      fromId: 'lin',
      preview: '完蛋了，周总监说我不签三千块买断合同就要在校园墙挂我抄袭……',
      handled: false,
      options: [
        {
          id: 'ms4_l1',
          label: '别怕！一个字都别签，把原始手稿和图层日期全保存好，我来想办法',
          replyText: '林鹿鸣：呜呜好，我都听你的，我现在就整理！',
          effects: { affinity: { lin: 8 }, trust: { lin: 9 } },
        },
        {
          id: 'ms4_l2',
          label: '先别慌，把你们所有微信聊天记录全录屏留证据，别回周总监的激怒消息',
          replyText: '林鹿鸣：嗯嗯！我刚已经全部截屏存进电脑啦！',
          effects: { affinity: { lin: 6 }, trust: { lin: 8 }, stats: { career: 2 } },
        },
        {
          id: 'ms4_l3',
          label: '要不花钱消灾算了？大学生跟公司斗太浪费时间了',
          replyText: '林鹿鸣：……可那些猫是我从大一画到现在的啊。算了，我自己想办法吧。',
          effects: { affinity: { lin: -8 }, trust: { lin: -9 } },
        },
      ],
    });
  } else if (semester === 5) {
    if (state.internUnlocked) {
      messages.push({
        id: 'msg_5_xia',
        semester: 5,
        fromId: 'xia',
        preview: '华清的，明天周会王主管要看压测数据，别掉链子啊——唯一SP名额我可不会让给你。',
        handled: false,
        options: [
          {
            id: 'ms5_x1',
            label: '放马过来！谁输谁请天台冰可乐',
            replyText: '夏柠：切，准备好掏钱吧！',
            effects: { affinity: { xia: 9 }, trust: { xia: 8 }, stats: { career: 4 } },
          },
          {
            id: 'ms5_x2',
            label: '我刚顺手跑了一版对比基线，发你一份咱俩把口径对齐？',
            replyText: '夏柠：嚯，格局挺大啊华清的！那我也把接口监控共享给你。',
            effects: { affinity: { xia: 7 }, trust: { xia: 10 }, stats: { career: 5 } },
          },
          {
            id: 'ms5_x3',
            label: '阴阳一句：你先顾好自己的报表吧，别老盯着我进度',
            replyText: '夏柠：行啊，那明天周会各凭本事，别指望我替你兜底。',
            effects: { affinity: { xia: -7 }, trust: { xia: -8 } },
          },
        ],
      });
    } else {
      messages.push({
        id: 'msg_5_lin',
        semester: 5,
        fromId: 'lin',
        preview: '大三啦！老街新开了家胶片冲印咖啡铺，周末要不要去试试新口味？',
        handled: false,
        options: [
          {
            id: 'ms5_l1',
            label: '走起，刚好最近熬得太狠，去透透气',
            replyText: '林鹿鸣：太好啦！我提前占好窗边能晒太阳的位置！',
            effects: { affinity: { lin: 6 }, stats: { energy: 6, wealth: -3 } },
          },
          {
            id: 'ms5_l2',
            label: '这周得赶简历，下回一定补上这顿咖啡',
            replyText: '林鹿鸣：知道你最近忙秋招预备，加油呀！',
            effects: { affinity: { lin: 2 }, stats: { career: 3 } },
          },
          {
            id: 'ms5_l3',
            label: '直接冷淡回两个字“没空”，把对话框划走了',
            replyText: '林鹿鸣：好哦，那不打扰你啦。',
            effects: { affinity: { lin: -6 }, trust: { lin: -5 } },
          },
        ],
      });
    }
    moments.push({
      id: 'mom_5_gu',
      semester: 5,
      authorId: 'gu',
      location: '北京国贸写字楼',
      content: '大三了，身边的同龄人开始明显分流。有人在焦虑里内耗，有人已经拿到了第一张真正的入场券。',
      handled: false,
      options: [
        {
          id: 'm5_g1',
          label: '点赞留言：山顶见，我也正在加速赶路',
          replyPreview: '顾知微：不错，保持这个速度。',
          effects: { affinity: { gu: 6 }, stats: { career: 3 } },
        },
        {
          id: 'm5_g2',
          label: '私信问她大三秋招和投行面试有哪些避坑点',
          replyPreview: '顾知微直接甩过来一份整理好的高频面试提纲：“别外传。”',
          effects: { affinity: { gu: 5 }, trust: { gu: 6 }, stats: { career: 4 } },
        },
        {
          id: 'm5_g3',
          label: '评论反讽：别制造焦虑了，普通人躺着也挺香',
          replyPreview: '顾知微：道不同不相为谋。',
          effects: { affinity: { gu: -6 }, trust: { gu: -6 } },
        },
      ],
    });
  } else if (semester === 6) {
    moments.push({
      id: 'mom_6_jiang',
      semester: 6,
      authorId: 'jiang',
      location: '雨夜南苑剧场',
      content: '原来所谓的“伯乐”，不过是想拿一纸十年合约把我锁死在黑屋子里。三十万，我上哪凑去……',
      handled: false,
      options: [
        {
          id: 'm6_j1',
          label: '别一个人扛！老赵自己根本没履行宣发义务，法律上站不住脚，等我过来',
          replyPreview: '江映月：……你别淋雨，我在南苑剧场排练室。',
          effects: { affinity: { jiang: 10 }, trust: { jiang: 10 } },
        },
        {
          id: 'm6_j2',
          label: '先别在社交平台说细节，把合同原件和聊天记录打包发我找法学院师兄看',
          replyPreview: '江映月：好，我删掉重发，文件马上打包传你。',
          effects: { affinity: { jiang: 8 }, trust: { jiang: 9 }, stats: { network: 3 } },
        },
        {
          id: 'm6_j3',
          label: '留言说风凉话：当初签字前怎么不看清违约金啊',
          replyPreview: '江映月直接把动态删了，一整个晚上再也没回过消息。',
          effects: { affinity: { jiang: -9 }, trust: { jiang: -10 } },
        },
      ],
    });
    messages.push({
      id: 'msg_6_su',
      semester: 6,
      fromId: 'su',
      preview: '星澜夏夜音乐季那晚广场听说有零点烟火，你大三下忙完的话，有安排了吗？',
      handled: false,
      options: [
        {
          id: 'ms6_s1',
          label: '还没定死，但星澜剧场广场那一晚一定给你留位置',
          replyText: '苏晚晴：嗯，那到时候广场东侧银杏树下见。',
          effects: { affinity: { su: 7 }, trust: { su: 6 } },
        },
        {
          id: 'ms6_s2',
          label: '最近两边事情挺多，但我会尽量赶在零点前过去',
          replyText: '苏晚晴：好，你先把紧要的事忙完，别勉强。',
          effects: { affinity: { su: 4 }, trust: { su: 5 } },
        },
        {
          id: 'ms6_s3',
          label: '冷冷回一句“烟火夜人太多没意思，不如在宿舍睡觉”',
          replyText: '苏晚晴：知道了，那早点休息。',
          effects: { affinity: { su: -6 }, trust: { su: -5 } },
        },
      ],
    });
  } else if (semester >= 7) {
    const friend =
      CHARACTER_REGISTRY.find(
        (c) => state.characters[c.id].windowStatus === 'saved' && !state.characters[c.id].alienated,
      ) ?? CHARACTER_REGISTRY[0];
    messages.push({
      id: `msg_${semester}_${friend.id}`,
      semester,
      fromId: friend.id,
      preview:
        semester === 7
          ? '大四最后一战了，不管前面有多少流言蜚语，需要帮忙随时摇我！'
          : '学士服已经领回来了，毕业照那天记得留一张咱俩的单独合影呀。',
      handled: false,
      options: [
        {
          id: `ms_${semester}_reply_1`,
          label: semester === 7 ? '有你这句话就够了，星澜剧场毕业夜见！' : '必须的，星澜剧场前不见不散！',
          replyText: `${friend.name}：一言为定，我们顶峰相见。`,
          effects: { affinity: { [friend.id]: 6 }, trust: { [friend.id]: 6 }, stats: { energy: 8 } },
        },
        {
          id: `ms_${semester}_reply_2`,
          label: semester === 7 ? '刚把最后一份简历改完，顺便请你吃顿铜锅庆祝？' : '到时候我带胶片机，把 404 和星澜剧场一起拍进去！',
          replyText: `${friend.name}：好呀，这顿你可别跟我抢着买单。`,
          effects: { affinity: { [friend.id]: 5 }, stats: { charm: 3, wealth: -3 } },
        },
        {
          id: `ms_${semester}_reply_3`,
          label: '敷衍回了个表情包，说最近忙得顾不上见面',
          replyText: `${friend.name}：……好，那你先忙吧，毕业顺利。`,
          effects: { affinity: { [friend.id]: -5 }, trust: { [friend.id]: -5 } },
        },
      ],
    });
    moments.push({
      id: `mom_${semester}_lin`,
      semester,
      authorId: 'lin',
      location: '华清星澜剧场广场',
      content:
        semester === 7
          ? '突然发现四年前拍的第一张校猫照片已经泛黄了，大四的风吹起来居然有点舍不得。'
          : '六月的太阳把学士帽照得发亮！谢谢华清四年里所有没有放弃过自己的我们。',
      handled: false,
      options: [
        {
          id: `m${semester}_l1`,
          label: '点赞留言：四年过得太快了，毕业前一定要再逛一次老街',
          replyPreview: '林鹿鸣：好呀好呀，胖总现在可肥了，正等着你去撸呢！',
          effects: { affinity: { lin: 5 }, stats: { energy: 5 } },
        },
        {
          id: `m${semester}_l2`,
          label: '转发配文：祝华清所有朋友前程似锦，常联系！',
          replyPreview: '朋友圈底下很快盖起了二十多条老同学的祝福评论。',
          effects: { stats: { network: 5, charm: 3 } },
        },
        {
          id: `m${semester}_l3`,
          label: '留了一句扫兴的“毕业即失业，哪有心思煽情”',
          replyPreview: '评论区一下子冷了下来，林鹿鸣过了一会儿悄悄回了句“会好起来的呀”。',
          effects: { affinity: { lin: -5 }, stats: { charm: -3 } },
        },
      ],
    });
  }

  return { moments, messages };
}

