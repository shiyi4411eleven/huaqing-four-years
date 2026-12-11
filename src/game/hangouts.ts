import type { CharacterId, StatKey } from './types';

export interface HangoutChatChoice {
  id: string;
  label: string;
  reply: string;
  happy: boolean;
  affinity: number;
  trust: number;
  stat: StatKey;
  wealthDelta?: number;
  energyDelta?: number;
}

export interface HangoutChatDef {
  id: string;
  minStage: number; // 0:初识, 1:熟络, 2:知己/心动
  title: string;
  opening: string;
  choices: HangoutChatChoice[];
}

export interface HeroineHangoutPack {
  moodLines: string[];
  casualGift: {
    id: string;
    name: string;
    desc: string;
  };
  casualGiftReaction: string;
  favoriteGift: {
    id: string;
    name: string;
    desc: string;
  };
  giftReaction: string;
  confidanteEndingNote: string;
  chats: HangoutChatDef[];
}

/**
 * 5 位女主全手写中式校园日常互动剧本：
 * - 零 AI 心理注脚副标题，直接由对话本身承载分寸与性格；
 * - 全部 25 段偶遇均包含 3 个自然选项，且每段均含真实的负面/冷场/踩雷风险（位置交错，无套路剧透）；
 * - 请客、熬夜、陪聊与真实精力/财力联动。
 */
export const HEROINE_HANGOUTS: Record<string, HeroineHangoutPack> = {
  su: {
    moodLines: ['三楼靠窗给你占了座', '高数卷子刚刷完一套', '下楼买了两杯热豆浆'],
    casualGift: {
      id: 'casual_su',
      name: '桂花无糖热豆浆',
      desc: '三楼楼下便利店刚打好的温热无糖豆浆，刚好暖手',
    },
    casualGiftReaction:
      '……正好刚刷完一套卷子嗓子有点干，谢谢你顺路带上来。无糖的还挺合我口味。',
    favoriteGift: {
      id: 'gift_su',
      name: '银杏鎏金书签',
      desc: '极简黄铜叶脉，夹进专业课教材刚好露出一点金边',
    },
    giftReaction:
      '……你居然真记住了我上次随口说旧书签折了。别误会，我只是觉得它刚好能压住窗边吹翻的草稿纸——谢谢，我很喜欢。',
    confidanteEndingNote:
      '不管你以后走哪条路、身边是谁，华清图书馆三楼那段一起刷题的傍晚，我都会记一辈子。进了新圈子也别老熬夜喝冰美式，有什么难啃的问题随时发我，老同学永远接招。',
    chats: [
      {
        id: 'su_c1',
        minStage: 0,
        title: '图书馆三楼的插座位',
        opening:
          '你来得正好，旁边那个带插座的位子刚才差点被占走。别看我，我只是书包太沉顺手放了一下，没特意等你。',
        choices: [
          {
            id: 'a',
            label: '“懂了，那我顺手请你喝杯热美式当占座费？”',
            reply:
              '美式太苦，三楼楼下便利店的桂花热豆浆就行……咳，要无糖的。行了快坐下吧，这周的线代作业第三题坑挺多，我给你标了红线。',
            happy: true,
            affinity: 8,
            trust: 6,
            stat: 'academic',
            wealthDelta: -2,
          },
          {
            id: 'c',
            label: '“其实你不用这么紧绷，女生理科能跟上进度就不错了。”',
            reply:
              '……这句话挺失礼的，你知道吗？我按自己的节奏刷题，不需要谁替我降低标准。你自己先看书吧。',
            happy: false,
            affinity: -8,
            trust: -7,
            stat: 'academic',
          },
          {
            id: 'b',
            label: '“谢谢学委！今天争取不问你超过三个蠢问题。”',
            reply:
              '问多点也没事，总比考前一周通宵临时抱佛脚强。先把草稿纸拿出来，今天咱俩把这一章彻底过掉。',
            happy: true,
            affinity: 6,
            trust: 6,
            stat: 'academic',
          },
        ],
      },
      {
        id: 'su_c2',
        minStage: 0,
        title: '二食堂的隐藏菜单',
        opening:
          '刚从微积分习题课出来，脑子快冒烟了。听说二食堂二楼新开的番茄肥牛锅还不错，你要不要顺路一起？一个人点双人份有点浪费。',
        choices: [
          {
            id: 'a',
            label: '“走！我还知道阿姨多给丸子的暗号，叫声姐就行。”',
            reply:
              '噗……难怪上次见你碗里比别人多两颗虾滑。走吧走吧，再晚点排到楼梯口了，今天这顿我请，算你前两天帮我扛实验器材的谢礼。',
            happy: true,
            affinity: 8,
            trust: 5,
            stat: 'charm',
            energyDelta: 4,
          },
          {
            id: 'b',
            label: '“正好我也饿了，吃完咱再去操场消个食？”',
            reply:
              '嗯，傍晚风挺舒服的，走两圈正好醒醒脑子。你别走那么快，我先把笔记本塞进包里。',
            happy: true,
            affinity: 7,
            trust: 6,
            stat: 'charm',
            wealthDelta: -2,
            energyDelta: 3,
          },
          {
            id: 'c',
            label: '“一锅得三十多吧？食堂这么贵，我去一楼吃碗素面得了。”',
            reply:
              '……行，那你自己吃吧。我本来也没打算让你买单，打扰了。',
            happy: false,
            affinity: -6,
            trust: -5,
            stat: 'wealth',
          },
        ],
      },
      {
        id: 'su_c3',
        minStage: 1,
        title: '闭馆前的最后十分钟',
        opening:
          '闭馆音乐都响了两遍了，外面怎么突然下这么大雨……我包里只带了一把折叠伞，伞面不大，凑合着走回宿舍楼，你左边肩膀肯定得淋湿。',
        choices: [
          {
            id: 'c',
            label: '“伞这么小挤一块俩人都得湿，我先冒雨跑回 404 了，你慢走！”',
            reply:
              '……跑这么快干嘛。算了，看来是我多此一举问这一句。',
            happy: false,
            affinity: -7,
            trust: -6,
            stat: 'energy',
            energyDelta: -4,
          },
          {
            id: 'a',
            label: '“我来撑伞，男生淋半边胳膊没事，你书包别进水。”',
            reply:
              '你往里靠一点啊，这么大风你半边身子全湿了明天感冒怎么办……算了，伞柄给我扶着，咱俩走慢点，刚好把刚才那道推导说完。',
            happy: true,
            affinity: 9,
            trust: 8,
            stat: 'charm',
          },
          {
            id: 'b',
            label: '“等我两分钟，我去楼下小卖部再买一把！”',
            reply:
              '别跑了，这雨下这么急你冲出去鞋全湿了。就撑这一把吧，走屋檐下面……其实也没那么挤。',
            happy: true,
            affinity: 7,
            trust: 8,
            stat: 'network',
            wealthDelta: -2,
          },
        ],
      },
      {
        id: 'su_c4',
        minStage: 1,
        title: '学委罕见的泄气时刻',
        opening:
          '刚才导师把我改了三周的模型打回来了，说思路太保守。其实我没大家想得那么稳……有时候挺怕自己拼了命也只能拿个中规中矩的结果。',
        choices: [
          {
            id: 'a',
            label: '“你已经比99%的人狠了，今晚别看数据，我请你去吃碗热双皮奶。”',
            reply:
              '……这话要是别人说我肯定觉得敷衍，但从你嘴里说出来莫名松了口气。行，破例翘一次晚自习，西门那家双皮奶还开着吗？',
            happy: true,
            affinity: 10,
            trust: 10,
            stat: 'charm',
            wealthDelta: -3,
          },
          {
            id: 'b',
            label: '“模型发我一份，咱俩换个业务视角一起挑刺！”',
            reply:
              '就知道找你吐槽最管用。来，你先看第三页的假设条件，我觉得你上次讲商业逻辑时的切入点刚好能套进来。',
            happy: true,
            affinity: 8,
            trust: 10,
            stat: 'academic',
            energyDelta: -3,
          },
          {
            id: 'c',
            label: '“导师打回来说明确实做得不够好，别玻璃心了，重做呗。”',
            reply:
              '……我知道哪里有问题，不用你用这种居高临下的口气提醒我。我还有事，先回自习室了。',
            happy: false,
            affinity: -9,
            trust: -8,
            stat: 'academic',
          },
        ],
      },
      {
        id: 'su_c5',
        minStage: 2,
        title: '只写给你看的批注',
        opening:
          '诺，这本整理好的专业课笔记借你复印。……等等，最后一页先别翻！没什么，就是画了两片银杏叶，顺便写了一句希望你一切顺利的话。',
        choices: [
          {
            id: 'a',
            label: '“那可不行，最后一页我要当传家宝拍照存下来。”',
            reply:
              '你这人怎么脸皮越来越厚了……算了，本来就是写给你看的。大四不管最后去哪座城市，我都挺想一直跟你做同桌的。',
            happy: true,
            affinity: 12,
            trust: 10,
            stat: 'charm',
          },
          {
            id: 'c',
            label: '“哈哈，学委居然也会写这种鸡汤寄语，真少见啊。”',
            reply:
              '……不是鸡汤。算了，笔记你复印完放我桌角就行，我先走了。',
            happy: false,
            affinity: -8,
            trust: -7,
            stat: 'charm',
          },
          {
            id: 'b',
            label: '“我也在扉页回写了一句，换你以后慢慢看。”',
            reply:
              '……真写了？那我现在就想看。其实从大一你在图书馆帮我捡起那支笔开始，我就觉得华清这四年，有你在旁边安心多了。',
            happy: true,
            affinity: 11,
            trust: 11,
            stat: 'academic',
          },
        ],
      },
    ],
  },

  lin: {
    moodLines: ['刚给大橘喂完猫条！', '胶片洗出来超绝', '早八差点睡过头QAQ'],
    casualGift: {
      id: 'casual_lin',
      name: '冰拿铁与校猫猫条',
      desc: '顺路在老街咖啡铺带的一杯少冰拿铁，顺便塞了两根猫条',
    },
    casualGiftReaction:
      '哇谢谢！你怎么连“胖总”的份都顺手带了呀——那杯冰拿铁我也正好缺续命水！',
    favoriteGift: {
      id: 'gift_lin',
      name: '猫爪胶卷收纳盒',
      desc: '奶杏色铁盒，刚好能装下四卷 135 胶片和几张拍立得',
    },
    giftReaction:
      '哇啊啊你怎么知道我包里胶卷老滚得到处都是！这个猫爪扣子也太可爱了吧！站着别动别动，我要拿新胶卷给你拍一张当谢礼——笑一个嘛！',
    confidanteEndingNote:
      '毕业啦！以后不管你牵着谁的手、去哪个大城市打拼，都要记得按时吃饭别熬秃头呀！我画室永远给你留着免费的冰拿铁和专属模特席位，一辈子的好哥们兼摄影搭子，拉钩！',
    chats: [
      {
        id: 'lin_c1',
        minStage: 0,
        title: '校猫“胖总”的御用摄影师',
        opening:
          '嘘——轻点轻点！你看草坪上那只橘猫，它终于肯把肚皮翻过来晒太阳了！快帮我递一根包侧袋里的猫条，我要抓拍它伸懒腰的瞬间！',
        choices: [
          {
            id: 'a',
            label: '蹲下来帮她撕开猫条，顺手挡住刺眼的逆光',
            reply:
              '咔嚓！绝了绝了，这张光影直接封神！你居然还会找补光角度啊，以后摄影部外拍我直接点名抓你当御用助理，报酬是校门口鸡蛋仔管够！',
            happy: true,
            affinity: 8,
            trust: 6,
            stat: 'charm',
          },
          {
            id: 'c',
            label: '“天天拍猫画画有啥用，毕业找工作又不能当饭吃。”',
            reply:
              '……你真的一点都不懂为什么有人喜欢记录这些东西呢。算了，我自己拍吧，不耽误你去搞大事业了。',
            happy: false,
            affinity: -8,
            trust: -7,
            stat: 'career',
          },
          {
            id: 'b',
            label: '“这只橘猫比你脸都圆了，你俩站一起挺像亲戚。”',
            reply:
              '喂！！谁跟它像亲戚啦，我只是脸颊有点婴儿肥好不好！罚你现在站在树下让我拍十张黑历史，不许闭眼！',
            happy: true,
            affinity: 7,
            trust: 5,
            stat: 'charm',
          },
        ],
      },
      {
        id: 'lin_c2',
        minStage: 0,
        title: '早八逃亡记',
        opening:
          '救命！我闹钟明明定了五个，结果全在梦里被我按掉了！刚才踩着滑板冲进教学楼差点撞上教导主任，你书包里有没有多余的纸巾借我擦擦刘海？',
        choices: [
          {
            id: 'c',
            label: '“你这自律性也太差了，大一就这样，以后肯定要挂科。”',
            reply:
              '……我就借张纸巾而已，你怎么跟我爸妈念经一样啊？不用了，我自己去洗手间冲冷水！',
            happy: false,
            affinity: -7,
            trust: -6,
            stat: 'academic',
          },
          {
            id: 'a',
            label: '递上纸巾顺便塞给她一盒温牛奶：“先垫垫肚子。”',
            reply:
              '呜呜你是天使吧！还是草莓味的！我发誓从明天起绝对十二点前睡觉——好吧至少一点前！中午下课我请你吃三食堂的瓦罐汤！',
            happy: true,
            affinity: 9,
            trust: 7,
            stat: 'charm',
            wealthDelta: -2,
          },
          {
            id: 'b',
            label: '“刘海没乱，就是左边双马尾蝴蝶结歪了。”',
            reply:
              '诶真的假的？！怪不得刚才一路上路人都在看我，社死了社死了！快帮我看看现在摆正了没，不许偷笑！',
            happy: true,
            affinity: 7,
            trust: 6,
            stat: 'charm',
          },
        ],
      },
      {
        id: 'lin_c3',
        minStage: 1,
        title: '暗房冲印的秘密底片',
        opening:
          '呐，上个月在银杏老街拍的那卷胶片终于洗出来啦！有两张我挑了好久——你看这张，风吹起银杏叶的时候你刚好回头笑，是不是超像电影海报？',
        choices: [
          {
            id: 'a',
            label: '“因为拍照的人眼光好呀，这张能送我吗？”',
            reply:
              '哼哼，就知道你会要，所以我特意多加印了一张！背面我还用金笔写了日期，你要是敢弄丢，我就再也不给你拍帅照啦！',
            happy: true,
            affinity: 9,
            trust: 8,
            stat: 'charm',
          },
          {
            id: 'b',
            label: '“那下一卷胶片换我拿相机，专门拍你。”',
            reply:
              '诶……拍、拍我呀？我平时总躲在镜头后面，被你对着拍会紧张笑僵的啦！不过……如果是你的话，好像可以试试看！',
            happy: true,
            affinity: 10,
            trust: 7,
            stat: 'charm',
            wealthDelta: -2,
          },
          {
            id: 'c',
            label: '“画质好糊啊，噪点这么多，手机随便一拍不比这清楚？”',
            reply:
              '……胶片本来就不是拼像素清楚的呀。算了，你看不惯我收起来就是了。',
            happy: false,
            affinity: -7,
            trust: -6,
            stat: 'charm',
          },
        ],
      },
      {
        id: 'lin_c4',
        minStage: 1,
        title: '不被甲方压价的骨气',
        opening:
          '气死我了！刚才有个外包甲方让我画六张精稿插画，报价居然还不够我买两盒颜料，还说“大学生拿来攒作品集就不错了”！我是不是太好说话了？',
        choices: [
          {
            id: 'a',
            label: '“直接拉黑！我帮你起草一份标准报价单和版权条款。”',
            reply:
              '天呐你写得也太专业了吧，字字句句都在帮我撑腰！有你在旁边出主意，我感觉自己瞬间长高了十厘米，再也不怕奇葩甲方啦！',
            happy: true,
            affinity: 10,
            trust: 10,
            stat: 'career',
            energyDelta: -3,
          },
          {
            id: 'c',
            label: '“学生嘛本来就没议价权，有单接就不错了，凑合画完算了。”',
            reply:
              '……连你也觉得我的画只值两盒颜料钱吗？行吧，是我太天真了，我自己处理。',
            happy: false,
            affinity: -9,
            trust: -8,
            stat: 'wealth',
          },
          {
            id: 'b',
            label: '“别气了，把稿子发社交平台和校园墙，好画不愁赏识！”',
            reply:
              '对哦！上次发校园银杏明信片就好多同学问链接，我今晚就整理成合集发出去！待会儿你记得帮我抢沙发点赞呀！',
            happy: true,
            affinity: 8,
            trust: 8,
            stat: 'network',
          },
        ],
      },
      {
        id: 'lin_c5',
        minStage: 2,
        title: '老街画室的小小愿望',
        opening:
          '我偷偷画了一张小画室的设计草图：门口摆两盆绣球花，窗台留给橘猫睡觉，墙上挂满我们四年拍的胶片。你说……毕业后我真的能做到吗？',
        choices: [
          {
            id: 'c',
            label: '“开实体店房租水电那么贵，别想太美了，大概率撑不过半年。”',
            reply:
              '……我知道现实很难，我就想听你哪怕顺口鼓励我一句而已。不聊了，我先回画室收东西。',
            happy: false,
            affinity: -9,
            trust: -8,
            stat: 'wealth',
          },
          {
            id: 'a',
            label: '“绝对能，开业那天我给你包最大的花篮，还要当头号常客。”',
            reply:
              '嘻嘻，拉钩不许反悔！其实以前我总觉得留在华清城追梦好难，但只要想到回头就能看见你，就觉得什么困难都能一点点画过去！',
            happy: true,
            affinity: 12,
            trust: 11,
            stat: 'charm',
          },
          {
            id: 'b',
            label: '“算我一个股东怎么样？我管账和运营，你只管画画。”',
            reply:
              '哇！那我岂不是白捡了一个金牌合伙人？！……笨蛋，你这样说我会真的把你写进以后每一年的计划表里的哦！',
            happy: true,
            affinity: 11,
            trust: 11,
            stat: 'career',
          },
        ],
      },
    ],
  },

  gu: {
    moodLines: ['在审创协新商业计划书', '西门冰美式续命中', '刚结束券商线上复盘'],
    casualGift: {
      id: 'casual_gu',
      name: '深烘黑咖挂耳包',
      desc: '无糖无奶的单一产地深烘咖啡，刚好适合熬夜改模型的深夜',
    },
    casualGiftReaction:
      '嗯，选豆子眼光还算利落，至少没买那种齁甜的速溶。多谢，放桌角吧。',
    favoriteGift: {
      id: 'gift_gu',
      name: '深绿黄铜钢笔',
      desc: '沉手顺滑，在路演台下批注财报时气质拉满',
    },
    giftReaction:
      '眼光长进不少啊，知道我不爱那些花里胡哨的礼盒。这支笔配重很顺手——收下了。以后在商业赛里要是敢掉链子，我就拿你送的笔给你画大红叉。',
    confidanteEndingNote:
      '能把一个从大一就让我刮目相看的人一路看着走到毕业，这笔“眼光投资”回报率极高。不管未来我们在哪条赛道、各自牵着谁的手，我的微信和资源池永远对你置顶，顶尖的知己可遇不可求。',
    chats: [
      {
        id: 'gu_c1',
        minStage: 0,
        title: '创协路演厅的红笔批注',
        opening:
          '你交上来的这份商业测算我看完了。好消息是逻辑比大半个研一的学长都清楚；坏消息是获客成本算得太乐观——坐吧，给你十分钟替自己辩护。',
        choices: [
          {
            id: 'a',
            label: '直接摊开调研表拆解校园裂变成本：“学姐，我有实测数据。”',
            reply:
              '呵，还真不是拍脑袋写出来的。行，这份执行力我买单。下周二的创协核心闭门会，给你留个前排位子，别迟到。',
            happy: true,
            affinity: 8,
            trust: 7,
            stat: 'career',
          },
          {
            id: 'c',
            label: '“学姐别太较真，咱们先把生态闭环和格局拉满就行了！”',
            reply:
              '……如果你把这叫商业逻辑，那我们的对话到此为止。空话留给外行听，别浪费我时间。',
            happy: false,
            affinity: -8,
            trust: -9,
            stat: 'career',
          },
          {
            id: 'b',
            label: '“果然瞒不过学姐，我请杯冰美式换你指点两条破局思路？”',
            reply:
              '嘴挺会说，不过我只喝深度烘焙不加糖。坐过来点，我把渠道折损率那栏圈给你看，下次答辩评委必问这个。',
            happy: true,
            affinity: 7,
            trust: 6,
            stat: 'network',
            wealthDelta: -2,
          },
        ],
      },
      {
        id: 'gu_c2',
        minStage: 0,
        title: '傍晚落地窗边的短暂休战',
        opening:
          '连着开了三个小时模拟投资会，眼睛有点酸。难得碰上没人打扰的日落——站那儿干嘛，过来陪学姐看五分钟风景，算你带薪摸鱼。',
        choices: [
          {
            id: 'c',
            label: '“看风景多浪费时间，不如把下周的尽调表提前对了？”',
            reply:
              '……我让你歇五分钟不是为了听你背排期。算了，你回去继续加班吧，我自己待会儿。',
            happy: false,
            affinity: -6,
            trust: -5,
            stat: 'career',
            energyDelta: -3,
          },
          {
            id: 'a',
            label: '递上顺路买的温热乌龙茶：“少喝点冰美式，胃会抗议。”',
            reply:
              '……你胆子倒是不小，全院还没几个学弟敢管我喝什么。不过温的确实比冰的舒服，谢了，今天准你少写五百字复盘。',
            happy: true,
            affinity: 9,
            trust: 7,
            stat: 'charm',
            wealthDelta: -2,
          },
          {
            id: 'b',
            label: '“学姐摘掉眼镜的时候，其实一点都不凶。”',
            reply:
              '少拿这种话试探学姐，对我不管用……咳，只是光线有点刺眼。再贫嘴，下周的竞品报告翻倍。',
            happy: true,
            affinity: 8,
            trust: 6,
            stat: 'charm',
          },
        ],
      },
      {
        id: 'gu_c3',
        minStage: 1,
        title: '深夜修改到第八版的 PPT',
        opening:
          '都十一点半了，创协楼层灯就剩咱俩这间亮着。别硬撑了，把电脑合上——我叫了夜宵送到北门，下去吹吹风，顺便聊聊你大三真正的打算。',
        choices: [
          {
            id: 'a',
            label: '“我想自己做出能落地赚钱的产品，不想只停在PPT里。”',
            reply:
              '我等的就是你这句话。校园比赛赢再多奖都是过家家，能真刀真枪跑通现金流才算本事。行，需要金融资源和天使人脉时，直接报我名字。',
            happy: true,
            affinity: 10,
            trust: 10,
            stat: 'career',
          },
          {
            id: 'b',
            label: '“先跟紧学姐脚步，等实力够了，换我请你去顶楼餐厅。”',
            reply:
              '这话我记在备忘录里了，别到时候赖账。走吧，外卖小哥快到了，今晚的宵夜算学姐投资你的启动资金。',
            happy: true,
            affinity: 9,
            trust: 8,
            stat: 'network',
          },
          {
            id: 'c',
            label: '“没啥大打算，毕业找份清闲混日子的活就行，卷不动了。”',
            reply:
              '……人各有志吧。不过以后创协的攻坚项目我就不硬拉你熬夜了，早点回去睡吧。',
            happy: false,
            affinity: -7,
            trust: -8,
            stat: 'energy',
            energyDelta: 4,
          },
        ],
      },
      {
        id: 'gu_c4',
        minStage: 1,
        title: '强者的疲惫只给你看',
        opening:
          '券商终面过了，家里人第一句问的却是“怎么不是核心投行部”。有时候觉得挺没意思的，好像只有永远赢，才配被夸一句不错。',
        choices: [
          {
            id: 'a',
            label: '“你已经厉害到让半个华清仰望了，在我这儿不用装无坚不摧。”',
            reply:
              '……奇怪，平时最烦别人安慰我，唯独你说出来让我真想靠一会儿。别告诉别人我刚才叹气了，就当咱俩之间的秘密。',
            happy: true,
            affinity: 11,
            trust: 11,
            stat: 'charm',
          },
          {
            id: 'c',
            label: '“你家境这么好还有啥好焦虑的，普通人求都求不来呢。”',
            reply:
              '……原来在你眼里，我熬过的夜全只是“家境好”三个字。行，是我不该跟你提这些。',
            happy: false,
            affinity: -10,
            trust: -10,
            stat: 'charm',
          },
          {
            id: 'b',
            label: '“走，翘掉明早的研讨会，去西郊兜风吃顿热腾腾的早茶。”',
            reply:
              '竟然敢怂恿创协会长翘会？……不过听起来确实很诱人。成交，明天八点校门口见，你负责选店，我负责买单。',
            happy: true,
            affinity: 10,
            trust: 9,
            stat: 'charm',
          },
        ],
      },
      {
        id: 'gu_c5',
        minStage: 2,
        title: '不再是学姐与学弟',
        opening:
          '刚才在答辩台下看你把评委问得哑口无言，我突然发现，你早就不只是当年那个抱着计划书来找我的大一新生了。现在，你已经站在和我平齐的位置上了。',
        choices: [
          {
            id: 'c',
            label: '“那以后创协的人脉和融资渠道，学姐记得多匀我点呗？”',
            reply:
              '……谈合作公事公办，随时发邮件到我助理邮箱就行。今晚还有会，失陪了。',
            happy: false,
            affinity: -9,
            trust: -9,
            stat: 'network',
          },
          {
            id: 'a',
            label: '“那现在，我是不是有资格约顾知微吃一顿不谈工作的晚饭？”',
            reply:
              '连“学姐”都不叫了？……嗯，听着倒也不坏。今晚七点，不带电脑不看报表，只聊我们自己。',
            happy: true,
            affinity: 12,
            trust: 11,
            stat: 'charm',
            wealthDelta: -4,
          },
          {
            id: 'b',
            label: '“从头到尾，我努力追赶就是为了能堂堂正正站在你身边。”',
            reply:
              '你这人，打直球的时候比做商业路演还狠。……好吧，我承认，全华清能让我真正卸下防备的人，确实只有你一个。',
            happy: true,
            affinity: 12,
            trust: 12,
            stat: 'career',
          },
        ],
      },
    ],
  },

  jiang: {
    moodLines: ['刚换完新琴弦手好酸', '排练完去西门撸串！', '新歌副歌卡壳中…'],
    casualGift: {
      id: 'casual_jiang',
      name: '润喉蜂蜜柚子茶',
      desc: '排练室楼下现冲的温热柚子茶，护嗓又解乏',
    },
    casualGiftReaction:
      '哟，挺细心嘛兄弟！刚唱完两遍副歌嗓子正冒烟呢，这杯我直接干了，谢啦！',
    favoriteGift: {
      id: 'gift_jiang',
      name: '月牙纹定制拨片',
      desc: '防滑磨砂暗红材质，边缘刻着一道细银月牙',
    },
    giftReaction:
      '哇靠，这手感也太顶了吧！磨砂纹刚好防汗，你哪儿淘来的宝藏？行，今晚排练我就拿它扫弦——以后我每场演出第一排，都给你留个 VIP 站位！',
    confidanteEndingNote:
      '哥们，毕业快乐！以后不管你牵着谁去看海、或者自己闯出多大名堂，别忘了你可是听过我破音黑历史的头号老粉。以后巡演门票终身免费，随时来后台找我碰杯！',
    chats: [
      {
        id: 'jiang_c1',
        minStage: 0,
        title: '排练室门外的偷听者',
        opening:
          '抓到了！在走廊扒门缝听半天了吧？进来坐，正好鼓手去买冰阔落了。实话实说，刚才那段副歌和弦是不是有点太炸了？',
        choices: [
          {
            id: 'a',
            label: '“不炸，最后那句收尾突然降调特别戳人，我鸡皮疙瘩都起来了。”',
            reply:
              '行家啊！队里那帮大老粗还嫌那句太安静想删掉，我就知道肯定有人能听懂！来来来坐音箱旁边，我把整首弹完给你听！',
            happy: true,
            affinity: 9,
            trust: 6,
            stat: 'charm',
          },
          {
            id: 'c',
            label: '“折腾原创乐队太费劲了，真要火不如直接签公司听老板安排。”',
            reply:
              '呵，你要是觉得玩音乐跟流水线贴牌一样，咱俩确实聊不到一块儿去。我回去调音了，慢走不送。',
            happy: false,
            affinity: -8,
            trust: -7,
            stat: 'wealth',
          },
          {
            id: 'b',
            label: '“我其实是被你的红黑挑染帅进来的，顺便蹭听演唱会。”',
            reply:
              '哈哈哈哈会说话！门票费就免了，待会儿排练完陪我去西门吃烤冷面，加双蛋加香肠那种，不准放鸽子！',
            happy: true,
            affinity: 8,
            trust: 5,
            stat: 'charm',
          },
        ],
      },
      {
        id: 'jiang_c2',
        minStage: 0,
        title: '西门夜宵摊的烤冷面',
        opening:
          '每次唱完两小时嗓子都快冒烟，果然还是西门这家烤冷面最解乏！咦，你怎么不吃香菜？早说啊，我把我碗里没沾酱的脆骨夹给你！',
        choices: [
          {
            id: 'c',
            label: '“路边摊油烟这么重，唱完歌还吃这个，你嗓子不要啦？”',
            reply:
              '行行行，大少爷讲究，那我自己啃完回宿舍，不拉你遭罪了。',
            happy: false,
            affinity: -7,
            trust: -5,
            stat: 'charm',
          },
          {
            id: 'a',
            label: '“你在台上酷得像女王，台下抢烤冷面怎么这么接地气。”',
            reply:
              '咋地，摇滚主唱不用吃碳水啊？也就跟你出来我才懒得端着架子——干杯，这杯冰酸梅汤敬咱们今天没被宿管阿姨锁门外！',
            happy: true,
            affinity: 8,
            trust: 7,
            stat: 'charm',
            wealthDelta: -2,
          },
          {
            id: 'b',
            label: '递过去一盒润喉糖：“刚唱完别喝太冰的，明天还要早课。”',
            reply:
              '……你小子怎么这么细心啊，搞得我都有点不好意思了。行吧，听你的，酸梅汤放温再喝——润喉糖我全没收了！',
            happy: true,
            affinity: 9,
            trust: 8,
            stat: 'charm',
            wealthDelta: -2,
          },
        ],
      },
      {
        id: 'jiang_c3',
        minStage: 1,
        title: '舞台灯光熄灭后的寂静',
        opening:
          '其实我特别怕演出散场那十分钟。台上几百人喊我名字的时候热得发烫，可一走回后台，耳朵嗡嗡响，突然觉得特别空。……你别走那么快，再陪我坐会儿行吗？',
        choices: [
          {
            id: 'a',
            label: '安安静静坐到她旁边：“不急，你想坐到几点我都陪你。”',
            reply:
              '……谢了。跟你待在一起挺神奇的，不用扯着嗓子搞笑，也不怕冷场。等我缓过这阵儿，咱们沿湖慢慢溜达回宿舍。',
            happy: true,
            affinity: 10,
            trust: 10,
            stat: 'charm',
            energyDelta: -3,
          },
          {
            id: 'b',
            label: '“因为你把最好的情绪全给观众了，剩下的情绪留给我接住。”',
            reply:
              '喂……大半夜突然说这么犯规的话，我眼眶真要红了啊！不许看我，把你外套借我披一下，晚风有点凉。',
            happy: true,
            affinity: 11,
            trust: 9,
            stat: 'charm',
          },
          {
            id: 'c',
            label: '“演完就早点散呗，待会儿宿舍门禁要锁了，明天我还有早课呢。”',
            reply:
              '……行，你快回去吧，别耽误早课。我自己收拾完琴箱就走。',
            happy: false,
            affinity: -8,
            trust: -8,
            stat: 'energy',
            energyDelta: 3,
          },
        ],
      },
      {
        id: 'jiang_c4',
        minStage: 1,
        title: '写给你的 Demo 试听',
        opening:
          '耳机分你一只！这是我熬了两夜刚录完的木吉他 Demo，还没发给乐队其他人听。……别盯着我看，闭上眼睛听完再打分！',
        choices: [
          {
            id: 'a',
            label: '“旋律比以前温柔了好多，一听就是最近心情很好。”',
            reply:
              '笨蛋，那还不是因为最近总有人陪我压马路、帮我扛音箱嘛……行了，这首歌算你提前预约版权，以后发专辑鸣谢栏写你大名！',
            happy: true,
            affinity: 10,
            trust: 9,
            stat: 'charm',
          },
          {
            id: 'c',
            label: '“嗯……副歌听着有点像前阵子挺火的那首口水歌，怕撞车吧？”',
            reply:
              '……那是完全不一样的八度进行，合着你根本没认真听？行，耳机还我吧。',
            happy: false,
            affinity: -9,
            trust: -8,
            stat: 'charm',
          },
          {
            id: 'b',
            label: '“超好听！要不要我帮你剪一支校园晚霞 MV 发网上？”',
            reply:
              '真的假的？！那我明天就化个超炸的妆去操场拍！咱俩强强联手，说不定毕业前真能火出华清圈！',
            happy: true,
            affinity: 9,
            trust: 9,
            stat: 'network',
          },
        ],
      },
      {
        id: 'jiang_c5',
        minStage: 2,
        title: '星夜草坪前的约定',
        opening:
          '我平时嘴上最爱放狠话，但有一件事我憋挺久了——这几年看我唱歌的人越来越多，可我每次扫完最后一段弦，下意识找的永远都是你在不在台下。',
        choices: [
          {
            id: 'c',
            label: '“哈哈，那我以后可算你头号铁粉了，巡演别忘了给兄弟打折啊！”',
            reply:
              '……行，“兄弟”是吧？票钱免了，以后咱俩当一辈子铁哥们。走吧，风凉了。',
            happy: false,
            affinity: -7,
            trust: -5,
            stat: 'network',
          },
          {
            id: 'a',
            label: '“放心，不管多大的舞台，台下第一排永远有我。”',
            reply:
              '那你可得说到做到！要是哪天敢缺席，我就拎着电吉他杀到你公司楼下点名！……咳，其实我想说，有你在我心里踏实极了。',
            happy: true,
            affinity: 12,
            trust: 11,
            stat: 'charm',
          },
          {
            id: 'b',
            label: '“不止台下，台后和以后的人生我都想一直陪着你。”',
            reply:
              '……救命，我一个唱摇滚的怎么被你一句话整不会了！脸好烫，快走快走，今晚的星星太亮了，再聊下去我真要彻底投降了！',
            happy: true,
            affinity: 12,
            trust: 11,
            stat: 'charm',
          },
        ],
      },
    ],
  },

  xia: {
    moodLines: ['刚把老板的需求砍掉一半！', '露台吹风喝冰美式中', '下班一起去吃火锅吗'],
    casualGift: {
      id: 'casual_xia',
      name: '冰镇无糖可乐',
      desc: '写完压测脚本后来一口冒白气的冰可乐，瞬间回血',
    },
    casualGiftReaction:
      '嘶——透心凉！算你上道，知道咱加班狗最缺的不是鸡汤，是这一口二氧化碳。',
    favoriteGift: {
      id: 'gift_xia',
      name: '柠檬黄弹力发圈',
      desc: '高马尾专属，运动和加班赶地铁都不会松垮',
    },
    giftReaction:
      '哈哈太懂我了！我上次那根发圈刚在地铁站崩断！看好了，三秒扎个最飒的高马尾——怎么样，精神吧？晚上加班完我请你喝超大杯手打柠檬茶！',
    confidanteEndingNote:
      '战友，毕业快乐！这辈子能在最拼的年纪碰上你这么合拍的同期，简直是开挂级别的运气。以后不管你牵着谁的手、在哪座城市大杀四方，随时喊我出来撸串复盘，一辈子的铁杆知己！',
    chats: [
      {
        id: 'xia_c1',
        minStage: 0,
        title: '大厂工位的摸鱼暗号',
        opening:
          '喂喂，别装作看文档了，我都看见你屏幕切回微信了！下午三点部门大评审，我刚把核心数据表核了两遍，咱俩先对一下口径，别被总监问住！',
        choices: [
          {
            id: 'a',
            label: '“已就位！我把竞品留存拆解发你了，待会咱俩打配合。”',
            reply:
              '漂亮！跟你搭档最爽的就是完全不用废话，一点就透！评审要是顺利过关，今晚园区楼下那家潮汕牛肉火锅必须安排上！',
            happy: true,
            affinity: 8,
            trust: 7,
            stat: 'career',
          },
          {
            id: 'c',
            label: '“大厂都这样，实习生给主管背点小锅忍忍，稳住转正最重要。”',
            reply:
              '……行，那你慢慢忍着当老实人吧。我夏柠宁可不转正，也不伺候甩锅的草包。回见。',
            happy: false,
            affinity: -8,
            trust: -9,
            stat: 'career',
          },
          {
            id: 'b',
            label: '推过去一罐冰可乐：“先补充点糖分，评审交给我顶前半场。”',
            reply:
              '哇，无糖青柠味，直接续命！行，前半场你火力全开，后半场我拿数据收尾，今天咱俩把转正答辩的风头全抢了！',
            happy: true,
            affinity: 8,
            trust: 7,
            stat: 'career',
            wealthDelta: -2,
          },
        ],
      },
      {
        id: 'xia_c2',
        minStage: 0,
        title: '晚高峰地铁的吐槽大会',
        opening:
          '终于下班啦！刚才挤地铁差点把我的高马尾夹在门外，笑死我了。不过说真的，隔壁组今天那个方案改来改去又改回第一版，你当时憋笑是不是快憋出内伤了？',
        choices: [
          {
            id: 'c',
            label: '“别在地铁上乱议论隔壁组了，万一被同事听见影响不好。”',
            reply:
              '……行吧，华清学霸果然滴水不漏。我戴耳机听歌了，到站叫我一声。',
            happy: false,
            affinity: -6,
            trust: -6,
            stat: 'career',
          },
          {
            id: 'a',
            label: '“何止内伤，我一看你挑眉我差点当场笑出声！”',
            reply:
              '哈哈哈哈原来你也看见了！幸好有你在同一个项目组，不然每天对着一堆黑话和排期表真要无聊死。前面那站下来走两步吧，晚风超舒服！',
            happy: true,
            affinity: 9,
            trust: 7,
            stat: 'charm',
          },
          {
            id: 'b',
            label: '“那我顺便把第一版的备份归档好了，省得明天返工。”',
            reply:
              '绝了，不愧是华清高材生，你这防坑意识领先普通实习生三个版本！明天工位小零食我全包了，向大佬低头！',
            happy: true,
            affinity: 8,
            trust: 8,
            stat: 'career',
          },
        ],
      },
      {
        id: 'xia_c3',
        minStage: 1,
        title: '天台露台的橘色晚霞',
        opening:
          '快抬头看！今天科技园上空的晚霞是蜜桃橘色的！平时每天低头赶需求、刷简历，都快忘了自己还是个二十一岁的大学生。你毕业后最想过什么样的生活？',
        choices: [
          {
            id: 'a',
            label: '“把事业做成自己骄傲的样子，下班还有能一起看晚霞的人。”',
            reply:
              '我也一样！既要能凭本事拿高薪不看人脸色，也要有随时能分享一顿夜宵的好拍档。……诶，说起来，咱俩三观怎么连标点符号都对得上？',
            happy: true,
            affinity: 10,
            trust: 9,
            stat: 'charm',
          },
          {
            id: 'b',
            label: '“先把同城双 SP 拿下，再去海边把没休的暑假全补回来！”',
            reply:
              '这个提议我举双手赞成！到时候我要买张直飞海边的机票，连手机工作群都屏蔽三天——说好了，到时候必须结伴！',
            happy: true,
            affinity: 9,
            trust: 9,
            stat: 'career',
          },
          {
            id: 'c',
            label: '“反正 SP 只有一个名额，先顾好自己能不能留下来再谈诗和远方吧。”',
            reply:
              '……嗯，提醒得挺及时。既然是竞争对手，那我也回去多跑两轮压测了。',
            happy: false,
            affinity: -8,
            trust: -9,
            stat: 'career',
          },
        ],
      },
      {
        id: 'xia_c4',
        minStage: 1,
        title: '凌晨上线前的并肩死磕',
        opening:
          '刚才灰度数据突然抖了一下，我手心全是汗，差点以为通宵要白费了。还好你一眼看出是埋点口径错位——说实话，关键时刻有你在旁边，我真的一点都不慌。',
        choices: [
          {
            id: 'a',
            label: '朝她伸出拳头碰了一下：“最佳拍档哪有翻车的道理？”',
            reply:
              '咚！这一拳接住了！等会儿全量发布完天都快亮了，咱们去楼下吃一碗热腾腾的牛肉面，今天你是全场 MVP！',
            happy: true,
            affinity: 10,
            trust: 11,
            stat: 'career',
          },
          {
            id: 'c',
            label: '“下次你提测前多核两遍埋点文档，今天差点连累咱俩一起背事故。”',
            reply:
              '……行，锅算我的。写复盘文档的时候我会把责任全揽自己头上，不会连累你的。',
            happy: false,
            affinity: -9,
            trust: -8,
            stat: 'career',
          },
          {
            id: 'b',
            label: '“你抗压能力本来就超强，我只是帮你扶了一把方向盘。”',
            reply:
              '少谦虚了，平时夸我的人多，但真正懂我难处、又能在泥潭里一把拉住我的可没几个。……谢谢你，真的特别庆幸大三遇见了你。',
            happy: true,
            affinity: 10,
            trust: 10,
            stat: 'network',
          },
        ],
      },
      {
        id: 'xia_c5',
        minStage: 2,
        title: '不止是最佳实习战友',
        opening:
          '其实我早就想说了，我这个人向来藏不住话——一开始我以为咱们只是最合拍的实习搭子，可现在只要一天没跟你分享好玩的事，我就觉得哪儿少了点什么。',
        choices: [
          {
            id: 'c',
            label: '“哈哈，那都是同组加班加出来的革命友谊，换个组就习惯啦！”',
            reply:
              '……哦，革命友谊啊。行，算我多嘴了，回工位写周报去吧。',
            happy: false,
            affinity: -8,
            trust: -7,
            stat: 'career',
          },
          {
            id: 'a',
            label: '“巧了，我每天最期待的也不是下班，是下班后跟你一起走。”',
            reply:
              '哈哈哈哈我就知道你小子也藏着心思！行，那以后不管转正去哪栋写字楼，每天下班的晚霞和周末的早午饭，我都正式把你预定了！',
            happy: true,
            affinity: 12,
            trust: 11,
            stat: 'charm',
          },
          {
            id: 'b',
            label: '“战友升级成一辈子的拍档，这个版本迭代你批不批？”',
            reply:
              '哈哈哈这需求我直接高优 P0 秒批，不走评审直接全量上线！……笨蛋，被你逗得脸都热了，快去买冰柠檬水给我降降温！',
            happy: true,
            affinity: 12,
            trust: 12,
            stat: 'career',
            wealthDelta: -2,
          },
        ],
      },
    ],
  },
};

export function getHangoutPack(charId: CharacterId): HeroineHangoutPack {
  return HEROINE_HANGOUTS[charId] ?? HEROINE_HANGOUTS.su;
}
