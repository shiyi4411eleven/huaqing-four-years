import type { SagaState, SceneCard } from './types';

/**
 * 校园 6 大地标第 2/3 次回访专属变体场景（彻底消除同学年重复进同一地点同图同结果）
 * - 深度融合 v19 新增 8 张手绘 2D 实景（阳台上床下桌外景、旧书库、雨夜绿灯桌、胶片暗房、橘猫露台、玻璃白板、黑胶角、机房机柜）
 * - 真实挂钩精力与生活费经济（含生活费门槛选项、兼职赚外快途径与免费回血选项）
 * - 全程零 AI 心理注解、零性别代词混淆、100% 梧桐/星澜/南苑原创设定
 */
export function buildLocationRepeatVariant(
  locId: string,
  state: SagaState,
  visits: number,
): SceneCard | null {
  const variant = (visits - 1) % 3;
  if (variant === 0) return null;

  const sem = state.semester;
  const pName = state.playerName;

  // 1. 梧桐 0 号楼 404（严禁女生立绘，仅周子昂/男主）
  if (locId === 'dorm') {
    if (variant === 1) {
      return {
        id: `loc_dorm_v1_${sem}_${visits}`,
        tag: '梧桐 0 号楼 404',
        title: '落日阳台与两罐橘子汽水',
        location: '梧桐 0 号楼 404 阳台',
        sceneKey: 'dormBalconyDusk',
        speakerId: 'zhou',
        mood: 'happy',
        beats: [
          {
            speakerName: '周子昂',
            speakerId: 'zhou',
            mood: 'happy',
            sceneKey: 'dormBalconyDusk',
            cgKey: 'zhouBalconySoda',
            sfxTag: '晚风阳台',
            text: `晚霞把整片梧桐树顶染成橘红色。周子昂拉开一罐冰汽水递给你：“${pName}，刚有个毕业学长在群里发紧急前端外包，给钱挺爽快，就是今晚得熬夜赶——接不接？”`,
          },
        ],
        story: '阳台栏杆上还摆着半罐冒冷气的橘子汽水，今晚打算怎么安排？',
        options: [
          {
            id: `dorm_v1_freelance_${sem}`,
            label: '接下学长的紧急外包单，连夜把页面交付换一笔外快',
            isSolo: true,
            effects: {
              stats: { wealth: 12, career: 6, energy: -13 },
              setFlags: ['side_income_started'],
            },
            resolve: () => ({
              title: '凌晨一点的转账提醒',
              speakerId: 'mc',
              mood: 'happy',
              sceneKey: 'dormDeskCoding',
              cgKey: 'dormSideHustle',
              story: '调试完最后一个自适应细节发给学长，不到十分钟手机就响了收款提示。虽然肩膀发酸，但看着宽裕起来的余额，心里格外踏实。',
            }),
          },
          {
            id: `dorm_v1_quiz_${sem}`,
            label: '拉周子昂靠在阳台栏杆边，对着专业课重点互相抽背',
            isSolo: true,
            effects: { stats: { academic: 10, energy: -7 } },
            resolve: () => ({
              title: '暮色里的互相抽查',
              speakerId: 'zhou',
              mood: 'normal',
              sceneKey: 'dormBalconyDusk',
              cgKey: 'zhouBalconySoda',
              story: '晚风吹得讲义沙沙作响，周子昂连着挑出你两个容易混淆的定理前提。一轮互考下来，期末最头疼的章节居然顺了不少。',
            }),
          },
          {
            id: `dorm_v1_rest_${sem}`,
            label: '关掉群消息，吹完晚风洗个热水澡早早睡觉',
            isSolo: true,
            effects: { stats: { energy: 24, charm: 2 } },
            resolve: () => ({
              title: '难得十一点前熄灯',
              speakerId: 'mc',
              mood: 'happy',
              sceneKey: 'dormBalconyDusk',
              story: '外头操场广播声渐渐远去，你没刷手机也没熬夜，一觉睡到天亮，连着几天的疲惫全散干净了。',
            }),
          },
        ],
      };
    }

    return {
      id: `loc_dorm_v2_${sem}_${visits}`,
      tag: '梧桐 0 号楼 404',
      title: '清晨六点的宿舍过道',
      location: '梧桐 0 号楼 404 宿舍',
      sceneKey: 'dormSunrise',
      speakerId: 'zhou',
      mood: 'normal',
      beats: [
        {
          speakerName: '周子昂',
          speakerId: 'zhou',
          mood: 'normal',
          sceneKey: 'dormSunrise',
          cgKey: 'zhouMorningCorridor',
          sfxTag: '早起时光',
          text: `晨光斜斜照进 404 窗台。周子昂揉着眼睛坐起来：“${pName}，你今天醒得这么早？隔壁楼几个卷王刚拎着书包出门呢。”`,
        },
      ],
      story: '难得赶在早八人潮前醒来，今早准备做什么？',
      options: [
        {
          id: `dorm_v2_morning_study_${sem}`,
          label: '趁食堂刚出锅喝碗热豆腐脑，去教学楼抢第一排听早课',
          isSolo: true,
          effects: { stats: { academic: 11, energy: -6, wealth: -2 } },
          resolve: () => ({
            title: '第一排的清晰板书',
            speakerId: 'mc',
            mood: 'happy',
            sceneKey: 'teachingMorning',
            cgKey: 'mcSoloLibraryDesk',
            story: '教授在黑板上随口补充的两道衍生题刚好被你一字不漏记了下来，早起的清爽让一整天节奏都稳了许多。',
          }),
        },
        {
          id: `dorm_v2_treat_dorm_${sem}`,
          label: '请 404 全寝去食堂吃顿丰盛早茶，顺便打听各院竞赛与保研风声',
          require: (st) => st.stats.wealth >= 10,
          lockHint: '手头生活费吃紧，这顿请客有点勉强',
          effects: { stats: { network: 11, charm: 4, wealth: -8, energy: 4 } },
          resolve: () => ({
            title: '食堂长桌的情报局',
            speakerId: 'zhou',
            mood: 'happy',
            sceneKey: 'canteenWarm',
            cgKey: 'mcCanteenDormCrew',
            story: '热腾腾的小笼包刚上桌，平时闷头写代码的两个室友也打开了话匣子，把各自院里导师招人和竞赛组队的内幕全抖了出来。',
          }),
        },
        {
          id: `dorm_v2_sleepin_${sem}`,
          label: '拉严遮光帘爬回上铺补个回笼觉，把攒的困意睡干净',
          isSolo: true,
          effects: { stats: { energy: 26 } },
          resolve: () => ({
            title: '睡到自然醒的奢侈',
            speakerId: 'mc',
            mood: 'happy',
            sceneKey: 'dormSunrise',
            cgKey: 'zhouMorningCorridor',
            story: '阳光暖烘烘晒在被角上，你踏踏实实补足了睡眠，再起身时头脑比灌两杯冰美式还清醒。',
          }),
        },
      ],
    };
  }

  // 2. 华清图书馆 · 苏晚晴线
  if (locId === 'library') {
    const su = state.characters.su;
    if (su.windowStatus === 'missed') {
      return {
        id: `loc_lib_missed_v${variant}_${sem}_${visits}`,
        tag: '华清图书馆',
        title: variant === 1 ? '四楼旧书库的安静午后' : '雨夜绿灯与闭馆广播',
        location: variant === 1 ? '华清图书馆四楼书库' : '华清图书馆自习区',
        sceneKey: variant === 1 ? 'libStacksQuiet' : 'libRainNightDesk',
        cgKey: variant === 1 ? 'mcSoloLibraryDesk' : 'mcSoloCampusRain',
        speakerId: 'mc',
        mood: 'normal',
        beats: [
          {
            speakerName: '旁白',
            speakerId: 'mc',
            mood: 'normal',
            sceneKey: variant === 1 ? 'libStacksQuiet' : 'libRainNightDesk',
            cgKey: variant === 1 ? 'mcSoloLibraryDesk' : 'mcSoloCampusRain',
            text:
              variant === 1
                ? '午后的光线斜斜穿过四楼旧书架，灰尘在光柱里慢慢浮动。这里很少有人来，只听得见自己翻动旧期刊的沙沙声。'
                : '窗外下起细雨，桌面上的绿罩台灯亮着安静的光。闭馆前最后两小时，自习区只零星坐着几个还在推导的同学。',
          },
        ],
        story: '难得不被打扰的安静空间，今晚专注做点什么？',
        options: [
          {
            id: `lib_missed_deep_${variant}_${sem}`,
            label: variant === 1 ? '在旧书库翻完三本英文原版参考书，补齐薄弱章节' : '撑到闭馆音乐响起，把这套高难度模拟卷全部刷通',
            isSolo: true,
            effects: { stats: { academic: 12, energy: -10 } },
            resolve: () => ({
              title: variant === 1 ? '发黄书页里的灵感' : '雨声里的最后一行推导',
              speakerId: 'mc',
              mood: 'happy',
              sceneKey: variant === 1 ? 'libStacksQuiet' : 'libRainNightDesk',
              cgKey: variant === 1 ? 'mcSoloLibraryDesk' : 'dormLatenightStudy',
              story:
                variant === 1
                  ? '你在角落旧书里翻到一份极清晰的证明思路，一口气理顺了卡壳一周的专业课难点。'
                  : '合上笔帽时正好响起闭馆钢琴曲，整套卷子的核心思路已经牢牢刻进了脑子里。',
            }),
          },
          {
            id: `lib_missed_parttime_${variant}_${sem}`,
            label: '帮图书馆勤工助学岗顶两小时排架班，顺手赚笔零花',
            isSolo: true,
            effects: { stats: { wealth: 8, academic: 3, energy: -7 } },
            resolve: () => ({
              title: '排架归位后的工时条',
              speakerId: 'mc',
              mood: 'normal',
              sceneKey: variant === 1 ? 'libStacksQuiet' : 'libCorridor',
              cgKey: 'mcSoloLibraryDesk',
              story: '推着还书车把两百多本专业书归位，既活动了僵硬的肩膀，月底饭卡也多了一笔踏实进账。',
            }),
          },
        ],
      };
    }

    if (variant === 1) {
      return {
        id: `loc_lib_v1_${sem}_${visits}`,
        tag: '华清图书馆 · 苏晚晴',
        title: '四楼旧书库的午后尘光',
        location: '华清图书馆四楼旧书库',
        sceneKey: 'libStacksQuiet',
        speakerId: 'su',
        mood: 'normal',
        beats: [
          {
            speakerName: '苏晚晴',
            speakerId: 'su',
            mood: 'normal',
            sceneKey: 'libStacksQuiet',
            cgKey: 'suStacksAfternoon',
            sfxTag: '四楼书库',
            text: `你在顶层旧刊架拐角撞见正踮脚找书的苏晚晴。她看见你略微一愣，随即递过手里抄着索书号的便签：“${pName}，你来得正好，最上层那本旧统计年鉴我够不太着。”`,
          },
        ],
        story: '阳光从高窗斜洒在木书架间，四周安静得只能听见两人的呼吸声。',
        options: [
          {
            id: `lib_v1_books_${sem}`,
            label: '帮苏晚晴把整套旧年鉴搬下来，顺便一起核对原始样本口径',
            effects: {
              stats: { academic: 10, energy: -8 },
              affinity: { su: 9 },
              trust: { su: 10 },
            },
            resolve: () => ({
              title: '高书架下的合作',
              speakerId: 'su',
              mood: 'happy',
              sceneKey: 'libStacksQuiet',
              cgKey: 'suStacksAfternoon',
              story: '你们坐在书库尽头的木凳上翻完两册泛黄年鉴，竟然真找出了教材里漏印的修正系数。她合上笔记轻轻扬起嘴角：“多亏你今天上来了。”',
            }),
          },
          {
            id: `lib_v1_coffee_${sem}`,
            label: '下楼买两杯热美式带上来，陪她把晦涩文献慢慢啃完',
            require: (st) => st.stats.wealth >= 8,
            lockHint: '手头生活费不太够买咖啡',
            effects: {
              stats: { academic: 6, charm: 4, energy: 4, wealth: -6 },
              affinity: { su: 8 },
              trust: { su: 7 },
            },
            resolve: () => ({
              title: '苦咖啡与蓝墨批注',
              speakerId: 'su',
              mood: 'happy',
              sceneKey: 'libStacksQuiet',
              story: '苏晚晴接过纸杯暖了暖指尖，把最难的一段英文引理翻译成大白话讲给你听。一下午过得既提神又舒服。',
            }),
          },
          {
            id: `lib_v1_shortcut_${sem}`,
            label: '劝她别翻老古董年鉴了，直接套网上现成模板交作业省事',
            effects: {
              stats: { academic: 2, energy: -2 },
              affinity: { su: -6 },
              trust: { su: -7 },
            },
            resolve: () => ({
              title: '各自回座',
              speakerId: 'su',
              mood: 'worried',
              sceneKey: 'libStacksQuiet',
              story: '苏晚晴神色微微一冷，自己踩上矮梯把书抽了出来：“套模板出的数经不起答辩追问。你先忙你的吧，我自己查就行。”',
            }),
          },
        ],
      };
    }

    return {
      id: `loc_lib_v2_${sem}_${visits}`,
      tag: '华清图书馆 · 苏晚晴',
      title: '雨夜绿灯与闭馆前一小时',
      location: '华清图书馆夜自习区',
      sceneKey: 'libRainNightDesk',
      speakerId: 'su',
      mood: 'normal',
      beats: [
        {
          speakerName: '苏晚晴',
          speakerId: 'su',
          mood: 'normal',
          sceneKey: 'libRainNightDesk',
          cgKey: 'suRainLampDebug',
          sfxTag: '雨夜台灯',
          text: `窗外雨点敲得玻璃沙沙响，绿罩台灯把半张桌面照得安静透亮。苏晚晴盯着屏幕上连环报错的仿真脚本揉了揉太阳穴：“${pName}，这组收敛怎么一直震荡啊……”`,
        },
      ],
      story: '离闭馆还有一小时，雨势丝毫没有要停的意思。',
      options: [
        {
          id: `lib_v2_debug_${sem}`,
          label: '凑到台灯下帮她逐行查脚本，把边界溢出问题修通再走',
          effects: {
            stats: { academic: 9, career: 5, energy: -11 },
            affinity: { su: 9 },
            trust: { su: 11 },
          },
          resolve: () => ({
            title: '闭馆前跑通的绿字结果',
            speakerId: 'su',
            mood: 'happy',
            sceneKey: 'libRainNightDesk',
            cgKey: 'libSuStudy',
            story: '你在第 47 行揪出了一个极隐蔽的步长参数错误。曲线瞬间收敛成一条漂亮直线时，苏晚晴眼底闪过一丝少见的雀跃：“你查代码比我还细心。”',
          }),
        },
        {
          id: `lib_v2_umbrella_${sem}`,
          label: '提醒她别硬熬了，闭馆时共用一把伞顺路送她回宿舍楼下',
          effects: {
            stats: { charm: 5, energy: 4 },
            affinity: { su: 10 },
            trust: { su: 8 },
          },
          resolve: () => ({
            title: '雨夜伞下的慢步',
            speakerId: 'su',
            mood: 'happy',
            sceneKey: 'libCorridor',
            story: '一把黑伞在梧桐影里慢慢往前挪，你悄悄把伞面往她那边偏了半分。走到女生宿舍楼檐下时，她轻声说了句：“回去记得喝点热的。”',
          }),
        },
        {
          id: `lib_v2_early_${sem}`,
          label: '趁雨还没下大先收书回宿舍，保住明天早课的精力',
          isSolo: true,
          effects: { stats: { energy: 14, academic: 3 } },
          resolve: () => ({
            title: '赶在暴雨前回到 404',
            speakerId: 'mc',
            mood: 'normal',
            sceneKey: 'libRainNightDesk',
            story: '你和苏晚晴打过招呼便先行收书离开，刚迈进梧桐宿舍大厅，外头倾盆大雨刚好砸了下来。',
          }),
        },
      ],
    };
  }

  // 3. 红砖老街 · 林鹿鸣线
  if (locId === 'art') {
    const lin = state.characters.lin;
    if (lin.windowStatus === 'missed') {
      return {
        id: `loc_art_missed_v${variant}_${sem}_${visits}`,
        tag: '红砖老街',
        title: variant === 1 ? '红砖巷口的老冲印铺' : '二楼露台与打盹的橘猫',
        location: variant === 1 ? '红砖老街冲印铺' : '老街二楼露台',
        sceneKey: variant === 1 ? 'artDarkroomFilm' : 'artCatTerrace',
        cgKey: variant === 1 ? 'mcSoloCampusRain' : 'mcSoloLibraryDesk',
        speakerId: 'mc',
        mood: 'normal',
        beats: [
          {
            speakerName: '旁白',
            speakerId: 'mc',
            mood: 'normal',
            sceneKey: variant === 1 ? 'artDarkroomFilm' : 'artCatTerrace',
            cgKey: variant === 1 ? 'mcSoloCampusRain' : 'mcSoloLibraryDesk',
            text:
              variant === 1
                ? '红砖巷深处的胶片冲印铺还挂着暖暗红灯，玻璃柜里摆着一排老相机，却没有那个叽叽喳喳举着取景框的身影。'
                : '二楼露台阳光正好，胖橘猫趴在木桌角晒得肚皮滚圆。微风吹过盆栽，整条老街都慢了下来。',
          },
        ],
        story: '一个人的老街午后，你想怎么度过？',
        options: [
          {
            id: `art_missed_relax_${variant}_${sem}`,
            label: variant === 1 ? '在暗房外翻完一册老华清校园摄影集，静静放空半天' : '点杯冰美式在露台挠猫晒太阳，把疲惫彻底散掉',
            effects: { stats: { energy: 18, charm: 5, wealth: -4 } },
            resolve: () => ({
              title: variant === 1 ? '泛黄相纸里的旧时光' : '露台午后的暖阳',
              speakerId: 'mc',
              mood: 'normal',
              sceneKey: variant === 1 ? 'artDarkroomFilm' : 'artCatTerrace',
              story: '远离了教学楼的紧张节奏，你在老街慢慢找回了松弛感。',
            }),
          },
          {
            id: `art_missed_gig_${variant}_${sem}`,
            label: '帮咖啡铺老板整理线上团购页面，赚一笔零花钱',
            effects: { stats: { wealth: 9, career: 4, energy: -7 } },
            resolve: () => ({
              title: '老街商铺的小合作',
              speakerId: 'mc',
              mood: 'happy',
              sceneKey: 'artCatTerrace',
              story: '老板见你把菜单和照片排得清清爽爽，爽快结了工钱还多送了一袋现烘咖啡豆。',
            }),
          },
        ],
      };
    }

    if (variant === 1) {
      return {
        id: `loc_art_v1_${sem}_${visits}`,
        tag: '红砖老街 · 林鹿鸣',
        title: '暗房红灯下的黑白底片',
        location: '红砖老街胶片暗房',
        sceneKey: 'artDarkroomFilm',
        speakerId: 'lin',
        mood: 'happy',
        beats: [
          {
            speakerName: '林鹿鸣',
            speakerId: 'lin',
            mood: 'happy',
            sceneKey: 'artDarkroomFilm',
            cgKey: 'linDarkroomRed',
            sfxTag: '胶片暗房',
            text: `推开厚重的遮光门帘，微弱的暖红安全灯照着一排晾干中的黑白底片。林鹿鸣戴着护目镜朝你眨眨眼：“${pName}别开手机屏幕哦！这卷校猫冬日底片马上就要显影啦！”`,
          },
        ],
        story: '显影液微微晃动，相纸上正慢慢浮出猫耳朵的轮廓。',
        options: [
          {
            id: `art_v1_develop_${sem}`,
            label: '分摊这卷底片的药水与冲扫费，亲手帮她把校猫相片洗出来',
            require: (st) => st.stats.wealth >= 9,
            lockHint: '生活费吃紧，冲扫这卷底片有点勉强',
            effects: {
              stats: { charm: 6, wealth: -7, energy: -5 },
              affinity: { lin: 11 },
              trust: { lin: 10 },
            },
            resolve: () => ({
              title: '红灯里慢慢浮现的笑容',
              speakerId: 'lin',
              mood: 'happy',
              sceneKey: 'artDarkroomFilm',
              cgKey: 'linDarkroomRed',
              story: '相纸定影洗净那一刻，胖橘扑落叶的瞬间清晰得像会动一样。林鹿鸣挑出最清晰的一张写上日期塞进你兜里：“暗房合伙人专属！”',
            }),
          },
          {
            id: `art_v1_archive_${sem}`,
            label: '帮她把老底片按拍摄日期扫描归档，顺手发校内集市攒人气',
            effects: {
              stats: { career: 6, network: 5, energy: -7 },
              affinity: { lin: 8 },
              trust: { lin: 9 },
            },
            resolve: () => ({
              title: '整齐标号的作品集',
              speakerId: 'lin',
              mood: 'happy',
              sceneKey: 'artDarkroomFilm',
              story: '原本乱糟糟塞在饼干盒里的底片全有了清晰时间戳和编号。林鹿鸣抱着笔记本转了个圈：“以后再也不怕找不着原稿啦！”',
            }),
          },
          {
            id: `art_v1_mock_${sem}`,
            label: '嫌暗房药水味太呛，说“手机滤镜三秒搞定何必折腾胶片”',
            effects: {
              stats: { energy: 2 },
              affinity: { lin: -7 },
              trust: { lin: -6 },
            },
            resolve: () => ({
              title: '匆匆挂起的夹子',
              speakerId: 'lin',
              mood: 'worried',
              sceneKey: 'artDarkroomFilm',
              story: '林鹿鸣手里的镊子顿了顿，把相纸默默夹回晾绳上：“……不一样的嘛，算了，你不喜欢闻药水味就先出去透透气吧。”',
            }),
          },
        ],
      };
    }

    return {
      id: `loc_art_v2_${sem}_${visits}`,
      tag: '红砖老街 · 林鹿鸣',
      title: '二楼露台与打盹的橘猫',
      location: '老街二楼露台咖啡馆',
      sceneKey: 'artCatTerrace',
      speakerId: 'lin',
      mood: 'happy',
      beats: [
        {
          speakerName: '林鹿鸣',
          speakerId: 'lin',
          mood: 'happy',
          sceneKey: 'artCatTerrace',
          cgKey: 'linCatTerrace',
          sfxTag: '二楼露台',
          text: `二楼露台晒满金灿灿的午后阳光，大橘猫盘在木桌边呼呼大睡。林鹿鸣支着画板冲你笑：“${pName}快来！老板刚才说如果有人帮忙把店里的手绘甜品单重画一遍，不仅免单还给发工钱呢！”`,
        },
      ],
      story: '暖风穿过爬山虎吹上露台，这一整个下午都很惬意。',
      options: [
        {
          id: `art_v2_menu_${sem}`,
          label: '和林鹿鸣接下咖啡铺的手绘菜单单子，她画插图你排版赚一笔零花',
          effects: {
            stats: { wealth: 10, charm: 4, energy: -8 },
            affinity: { lin: 8 },
            trust: { lin: 8 },
          },
          resolve: () => ({
            title: '露台上的第一笔双人稿费',
            speakerId: 'lin',
            mood: 'happy',
            sceneKey: 'artCatTerrace',
            cgKey: 'linCatTerrace',
            story: '画完最后一只捧着咖啡杯的校猫，老板直接把两张崭新纸币和两杯桂花拿铁端了上来。林鹿鸣高高兴兴和你对半平分：“咱们俩搭配起来简直无敌！”',
          }),
        },
        {
          id: `art_v2_treat_${sem}`,
          label: '干脆请你俩吃一顿手作司康配热可可，什么工作都不接只晒太阳',
          require: (st) => st.stats.wealth >= 9,
          lockHint: '生活费吃紧，请这顿下午茶有点勉强',
          effects: {
            stats: { energy: 16, charm: 6, wealth: -7 },
            affinity: { lin: 10 },
            trust: { lin: 8 },
          },
          resolve: () => ({
            title: '奶油香气与慢时光',
            speakerId: 'lin',
            mood: 'happy',
            sceneKey: 'artCatTerrace',
            cgKey: 'linCat',
            story: '你们分着刚烤好的司康，看着楼下慢悠悠走过的行人和呼呼大睡的大橘猫，紧绷了一周的神经终于彻底松弛下来。',
          }),
        },
        {
          id: `art_v2_nap_${sem}`,
          label: '坐在木椅上安静撸猫听风，免费蹭着露台阳光歇口气',
          effects: { stats: { energy: 18 }, affinity: { lin: 5 } },
          resolve: () => ({
            title: '风铃声里的午后小憩',
            speakerId: 'lin',
            mood: 'happy',
            sceneKey: 'artCatTerrace',
            story: '林鹿鸣顺手把你靠在椅背打盹、袖口被橘猫压住的样子画进了速写本里，笑得眼睛弯成月牙。',
          }),
        },
      ],
    };
  }

  // 4. 创协路演厅 · 顾知微线
  if (locId === 'venture') {
    const gu = state.characters.gu;
    if (gu.windowStatus === 'missed') {
      return {
        id: `loc_ven_missed_v${variant}_${sem}_${visits}`,
        tag: '创协路演厅',
        title: variant === 1 ? '暮色里的玻璃白板' : '路演厅后台的静谧十分钟',
        location: variant === 1 ? '创协玻璃讨论室' : '创协路演厅后台',
        sceneKey: variant === 1 ? 'ventureWhiteboard' : 'ventureBackstage',
        cgKey: variant === 1 ? 'mcSoloLibraryDesk' : 'ms7FinalPanel',
        speakerId: 'mc',
        mood: 'normal',
        beats: [
          {
            speakerName: '旁白',
            speakerId: 'mc',
            mood: 'normal',
            sceneKey: variant === 1 ? 'ventureWhiteboard' : 'ventureBackstage',
            cgKey: variant === 1 ? 'mcSoloLibraryDesk' : 'ms7FinalPanel',
            text:
              variant === 1
                ? '暮色落在空无一人的玻璃白板上，上回讨论留下的商业曲线已经擦得干干净净。'
                : '路演后台的提词屏亮着微光，你整理着手里打印好的商业计划书，决定全凭自己走完这一程。',
          },
        ],
        story: '安静下来的空间正好适合打磨自己的硬底牌。',
        options: [
          {
            id: `ven_missed_plan_${variant}_${sem}`,
            label: '独自在白板上重算一遍项目单位经济模型',
            isSolo: true,
            effects: { stats: { career: 11, academic: 4, energy: -10 } },
            resolve: () => ({
              title: '白板前的清醒推演',
              speakerId: 'mc',
              mood: 'happy',
              sceneKey: variant === 1 ? 'ventureWhiteboard' : 'ventureBackstage',
              story: '把每个获客成本和复购节点拆到小数点后两位后，你的商业案逻辑变得无懈可击。',
            }),
          },
          {
            id: `ven_missed_sponsor_${variant}_${sem}`,
            label: '帮创协承接校企宣讲会的场务统筹，赚笔项目津贴',
            isSolo: true,
            effects: { stats: { wealth: 10, network: 6, energy: -8 } },
            resolve: () => ({
              title: '干脆利落的场务对接',
              speakerId: 'mc',
              mood: 'normal',
              sceneKey: 'ventureBackstage',
              story: '宣讲会顺顺当当落幕，合作企业负责人在散场时主动递了名片，劳务津贴也当天到账。',
            }),
          },
        ],
      };
    }

    if (variant === 1) {
      return {
        id: `loc_ven_v1_${sem}_${visits}`,
        tag: '创协讨论室 · 顾知微',
        title: '玻璃白板前的财务拆解',
        location: '华清创协玻璃讨论室',
        sceneKey: 'ventureWhiteboard',
        speakerId: 'gu',
        mood: 'normal',
        beats: [
          {
            speakerName: '顾知微',
            speakerId: 'gu',
            mood: 'normal',
            sceneKey: 'ventureWhiteboard',
            cgKey: 'guWhiteboardModel',
            sfxTag: '暮色白板',
            text: `玻璃白板上写满了密密麻麻的漏斗数据。顾知微把一支黑色白板笔抛给你：“${pName}，这份下季度的渠道留存模型我觉得太乐观。别客气，上来把你觉得虚高的数字全划掉。”`,
          },
        ],
        story: '夕阳余晖照在玻璃白板上，她正抱着手臂等你的真实判断。',
        options: [
          {
            id: `ven_v1_calc_${sem}`,
            label: '走上白板当场重算获客与回本周期，拿硬逻辑接住她的追问',
            effects: {
              unlockChar: 'gu',
              stats: { career: 11, academic: 4, energy: -11 },
              affinity: { gu: 10 },
              trust: { gu: 12 },
            },
            resolve: () => ({
              title: '白板前的旗鼓相当',
              speakerId: 'gu',
              mood: 'happy',
              sceneKey: 'ventureWhiteboard',
              cgKey: 'guWhiteboardModel',
              story: '你连着砍掉三处水分假设，把亏损拐点精确标在了第四个月。顾知微难得轻笑出声：“不错，总算遇到个敢直接朝我模型下刀子的人。”',
            }),
          },
          {
            id: `ven_v1_alumni_${sem}`,
            label: '提出请校友基金师兄吃顿便饭，换一份一线的真实行业尽调',
            require: (st) => st.stats.wealth >= 12,
            lockHint: '手头生活费不太够请这顿校友局',
            effects: {
              unlockChar: 'gu',
              stats: { network: 11, career: 6, wealth: -10, energy: -6 },
              affinity: { gu: 9 },
              trust: { gu: 10 },
            },
            resolve: () => ({
              title: '餐桌边拿到的真情报',
              speakerId: 'gu',
              mood: 'happy',
              sceneKey: 'coffeeShopWindow',
              cgKey: 'careerAlumniCoffee',
              story: '一顿饭省下了你们两周瞎摸索的弯路，师兄临走还把最新竞品底稿发给了顾知微。她看你的眼神多了几分赏识：“花钱买关键信息，你比同龄人通透。”',
            }),
          },
          {
            id: `ven_v1_copy_${sem}`,
            label: '照抄网上搜来的旧报告增速填满空白，敷衍过关',
            effects: {
              stats: { career: -2, energy: -3 },
              affinity: { gu: -8 },
              trust: { gu: -9 },
            },
            resolve: () => ({
              title: '被划掉的一整行',
              speakerId: 'gu',
              mood: 'worried',
              sceneKey: 'ventureWhiteboard',
              story: '顾知微只瞥了一眼就拿板擦抹掉了你写下的数字：“三年前的过时报告也敢往模型里填？糊弄谁呢。”',
            }),
          },
        ],
      };
    }

    return {
      id: `loc_ven_v2_${sem}_${visits}`,
      tag: '创协路演厅 · 顾知微',
      title: '模拟路演后台的十分钟',
      location: '华清创协路演厅后台',
      sceneKey: 'ventureBackstage',
      speakerId: 'gu',
      mood: 'normal',
      beats: [
        {
          speakerName: '顾知微',
          speakerId: 'gu',
          mood: 'normal',
          sceneKey: 'ventureBackstage',
          cgKey: 'guBackstagePitch',
          sfxTag: '路演后台',
          text: `距离模拟赛开场只剩十分钟，原本负责答辩的新生学弟紧张得手心全是汗。顾知微偏头看你：“${pName}，台上评委今天嘴挺毒的，要么你替他顶 Q&A，要么去后场盯着赞助物料？”`,
        },
      ],
      story: '后台对讲机正滋滋作响，前场已经开始报幕。',
      options: [
        {
          id: `ven_v2_qa_${sem}`,
          label: '接过翻页笔替学弟顶上 Q&A 环节，正面接招评委的连环追问',
          effects: {
            unlockChar: 'gu',
            stats: { career: 10, network: 8, charm: 5, energy: -10 },
            affinity: { gu: 9 },
            trust: { gu: 11 },
          },
          resolve: () => ({
            title: '十分钟稳住全场',
            speakerId: 'gu',
            mood: 'happy',
            sceneKey: 'ventureBackstage',
            cgKey: 'venGuTerrace',
            story: '三个刁钻提问被你用详实数据一一化解，下台时连评委席都主动鼓了掌。顾知微递来一瓶矿泉水：“临场不怯场，这点很像我。”',
          }),
        },
        {
          id: `ven_v2_ops_${sem}`,
          label: '留在后场理顺赞助发票与流程核销，顺便拿一笔创协项目津贴',
          effects: {
            unlockChar: 'gu',
            stats: { wealth: 9, career: 5, energy: -7 },
            affinity: { gu: 5 },
            trust: { gu: 6 },
          },
          resolve: () => ({
            title: '滴水不漏的后勤账本',
            speakerId: 'gu',
            mood: 'normal',
            sceneKey: 'ventureBackstage',
            story: '所有赞助权益和报销凭证一目了然，省去了创协财务一整晚的返工，月底津贴稳稳入账。',
          }),
        },
        {
          id: `ven_v2_skip_${sem}`,
          label: '觉得模拟赛太耗神，趁乱先溜回操场吹吹风',
          effects: { stats: { energy: 14 }, affinity: { gu: -6 }, trust: { gu: -6 } },
          resolve: () => ({
            title: '缺席的复盘',
            speakerId: 'gu',
            mood: 'worried',
            sceneKey: 'ventureBackstage',
            story: '晚上你收到顾知微短短一条消息：“临时掉链子的人，以后重要项目我不会再叫你。”',
          }),
        },
      ],
    };
  }

  // 5. 南苑剧场 · 江映月线
  if (locId === 'live') {
    const jiang = state.characters.jiang;
    if (jiang.windowStatus === 'missed') {
      return {
        id: `loc_live_missed_v${variant}_${sem}_${visits}`,
        tag: '南苑剧场',
        title: variant === 1 ? '无人的后台黑胶角' : '傍晚的琴行旧巷',
        location: variant === 1 ? '南苑剧场后台' : '琴行巷口',
        sceneKey: variant === 1 ? 'liveVinylCorner' : 'musicShopAlley',
        cgKey: 'mcSoloCampusRain',
        speakerId: 'mc',
        mood: 'normal',
        beats: [
          {
            speakerName: '旁白',
            speakerId: 'mc',
            mood: 'normal',
            sceneKey: variant === 1 ? 'liveVinylCorner' : 'musicShopAlley',
            cgKey: 'mcSoloCampusRain',
            text:
              variant === 1
                ? '后台角落的唱机正转着一张老唱片，木吉他斜靠在绒面沙发旁，已经换了新一届乐队成员来用。'
                : '夕阳照在琴行橱窗上，吉他弦在玻璃后泛着细碎微光。',
          },
        ],
        story: '音乐声让人暂时忘掉绩点与账单。',
        options: [
          {
            id: `live_missed_listen_${variant}_${sem}`,
            label: '坐下来听完一整面黑胶唱片，好好放空自己',
            effects: { stats: { energy: 18, charm: 5, wealth: -3 } },
            resolve: () => ({
              title: '唱针滑过尾声',
              speakerId: 'mc',
              mood: 'normal',
              sceneKey: variant === 1 ? 'liveVinylCorner' : 'musicShopAlley',
              story: '低沉温暖的模拟音色把心里那点焦躁抚平了许多。',
            }),
          },
          {
            id: `live_missed_tech_${variant}_${sem}`,
            label: '帮琴行老板整理晚间演出器材并调试线材，赚笔兼职费',
            effects: { stats: { wealth: 10, network: 4, energy: -8 } },
            resolve: () => ({
              title: '收工后的兼职报酬',
              speakerId: 'mc',
              mood: 'happy',
              sceneKey: 'musicShopAlley',
              story: '你动作麻利地把十几条音频线归整妥当，老板爽快结了工钱还说以后有活继续叫你。',
            }),
          },
        ],
      };
    }

    if (variant === 1) {
      return {
        id: `loc_live_v1_${sem}_${visits}`,
        tag: '南苑剧场后台 · 江映月',
        title: '后台黑胶角与未完成的木吉他',
        location: '南苑剧场后台黑胶角',
        sceneKey: 'liveVinylCorner',
        speakerId: 'jiang',
        mood: 'happy',
        beats: [
          {
            speakerName: '江映月',
            speakerId: 'jiang',
            mood: 'happy',
            sceneKey: 'liveVinylCorner',
            cgKey: 'jiangVinylCorner',
            sfxTag: '黑胶角落',
            text: `暖黄落地灯下，江映月盘腿坐在地毯上翻着一箱旧唱片，抬头冲你扬了扬手里的纸封：“${pName}，快看！琴行老周刚进了一张绝版独立摇滚黑胶，可惜我这周伙食费差点见底，正眼馋呢！”`,
          },
        ],
        story: '黑胶唱机正沙沙转着底噪，墙上贴满往届乐队的演出门票。',
        options: [
          {
            id: `live_v1_vinyl_${sem}`,
            label: '替她拿下这张绝版黑胶，两个人窝在音箱边听完一整面 A 盘',
            require: (st) => st.stats.wealth >= 10,
            lockHint: '这张绝版黑胶有点贵，手头生活费不太够',
            effects: {
              unlockChar: 'jiang',
              stats: { charm: 7, energy: 12, wealth: -8 },
              affinity: { jiang: 11 },
              trust: { jiang: 9 },
            },
            resolve: () => ({
              title: '唱针落下的滚烫午后',
              speakerId: 'jiang',
              mood: 'happy',
              sceneKey: 'liveVinylCorner',
              cgKey: 'jiangVinylCorner',
              story: '前奏吉他响起来那瞬间，江映月兴奋得直接拍了你一下：“懂行！这盘算咱俩合股，以后放我排练室随时来听！”',
            }),
          },
          {
            id: `live_v1_clip_${sem}`,
            label: '帮乐队剪一条昨晚排练的节奏短片发校内平台，替她攒演出人气',
            effects: {
              unlockChar: 'jiang',
              stats: { network: 9, career: 5, energy: -8 },
              affinity: { jiang: 9 },
              trust: { jiang: 10 },
            },
            resolve: () => ({
              title: '转发破百的排练切片',
              speakerId: 'jiang',
              mood: 'happy',
              sceneKey: 'liveVinylCorner',
              cgKey: 'liveJiangRehearsal',
              story: '你卡着鼓点剪出的三十秒副歌当晚就在华清墙刷了屏，江映月抱着手机笑个不停：“你这审美，以后我发专的宣发非你不可！”',
            }),
          },
          {
            id: `live_v1_diss_${sem}`,
            label: '随口吐槽这曲风太小众，不如翻唱几首短视频热门神曲来得快',
            effects: {
              stats: { energy: 2 },
              affinity: { jiang: -8 },
              trust: { jiang: -7 },
            },
            resolve: () => ({
              title: '戛然而止的唱机',
              speakerId: 'jiang',
              mood: 'worried',
              sceneKey: 'liveVinylCorner',
              story: '江映月伸手抬起唱针，语气明显淡了下去：“要为了凑流量唱口水歌，我何必在排练室泡三年。行吧，你先忙。”',
            }),
          },
        ],
      };
    }

    return {
      id: `loc_live_v2_${sem}_${visits}`,
      tag: '琴行巷口 · 江映月',
      title: '换琴弦的傍晚与旧效果器',
      location: '校外琴行巷口',
      sceneKey: 'musicShopAlley',
      speakerId: 'jiang',
      mood: 'happy',
      beats: [
        {
          speakerName: '江映月',
          speakerId: 'jiang',
          mood: 'happy',
          sceneKey: 'musicShopAlley',
          cgKey: 'jiangMusicAlley',
          sfxTag: '琴行巷口',
          text: `傍晚的红砖小巷亮起串灯，江映月背着琴包从琴行探出头：“${pName}！老板这儿堆了两台接触不良的老效果器修不好，你要是能帮忙焊通，工钱全归你，还顺手送我两套琴弦！”`,
        },
      ],
      story: '琴行里飘着松香与木头味，街灯刚亮起来。',
      options: [
        {
          id: `live_v2_repair_${sem}`,
          label: '拿过电烙铁帮老板修好两台效果器，赚笔外快顺便替她省下弦钱',
          effects: {
            unlockChar: 'jiang',
            stats: { wealth: 10, network: 5, energy: -8 },
            affinity: { jiang: 9 },
            trust: { jiang: 9 },
          },
          resolve: () => ({
            title: '重新亮起的效果器绿灯',
            speakerId: 'jiang',
            mood: 'happy',
            sceneKey: 'musicShopAlley',
            story: '拨弦瞬间清脆的过载声炸响小店，老板连夸你手稳并爽快结账。江映月晃着白拿的两套琴弦冲你竖大拇指：“工科脑子真好用！”',
          }),
        },
        {
          id: `live_v2_chat_${sem}`,
          label: '陪她在琴行挨个试完三把木吉他，听她讲第一次登台唱破音的糗事',
          effects: {
            unlockChar: 'jiang',
            stats: { energy: 14, charm: 6 },
            affinity: { jiang: 9 },
            trust: { jiang: 7 },
          },
          resolve: () => ({
            title: '巷口路灯下的大笑',
            speakerId: 'jiang',
            mood: 'happy',
            sceneKey: 'musicShopAlley',
            cgKey: 'jiangMusicAlley',
            story: '平时酷得像带刺玫瑰的主唱，讲起大一忘词硬哼完副歌的往事居然笑红了耳尖。吹着晚风走回校园，心情轻快得很。',
          }),
        },
        {
          id: `live_v2_leave_${sem}`,
          label: '站在巷口喊累，把挑琴弦的事丢给她先回宿舍歇着',
          effects: { stats: { energy: 16 }, affinity: { jiang: -5 } },
          resolve: () => ({
            title: '摆摆手各自散场',
            speakerId: 'jiang',
            mood: 'normal',
            sceneKey: 'musicShopAlley',
            story: '江映月耸了耸肩：“行吧，那你早点回 404 躺着去。”说完转身进了琴行，门口风铃晃了两下很快静下来。',
          }),
        },
      ],
    };
  }

  // 6. 大厂高楼（夏柠线）或 华清科研实训中心
  const xia = state.characters.xia;
  if (state.internUnlocked && xia.unlocked && !xia.alienated && xia.windowStatus !== 'missed') {
    if (variant === 1) {
      return {
        id: `loc_career_xia_v1_${sem}_${visits}`,
        tag: '大厂工区 · 夏柠',
        title: '深夜十一点的玻璃会议室',
        location: '科技大厂深夜工区',
        sceneKey: 'officeNightOvertime',
        speakerId: 'xia',
        mood: 'normal',
        beats: [
          {
            speakerName: '夏柠',
            speakerId: 'xia',
            mood: 'normal',
            sceneKey: 'officeNightOvertime',
            cgKey: 'xiaMidnightOffice',
            sfxTag: '深夜工区',
            text: `工区大半盏灯都已经熄了，夏柠盯着压测面板咬着吸管回头看你：“${pName}，王主管刚在群里说直接跳过灰度演练，我心里总发毛——你是陪我跑完最后一遍回滚测试，还是先溜？”`,
          },
        ],
        story: '整层楼只剩两块显示器泛着微蓝的光，窗外车灯像一条长河。',
        options: [
          {
            id: `car_xia_v1_drill_${sem}`,
            label: '留下和夏柠跑完最后一轮灰度回滚演练，把线上隐患彻底掐死',
            effects: {
              stats: { career: 12, academic: 4, energy: -12 },
              affinity: { xia: 10 },
              trust: { xia: 12 },
            },
            resolve: () => ({
              title: '零报错的发布清单',
              speakerId: 'xia',
              mood: 'happy',
              sceneKey: 'officeNightOvertime',
              cgKey: 'xiaMidnightOffice',
              story: '演练果真揪出一处高并发锁竞争！夏柠伸了个大懒腰冲你击掌：“多亏没听那老油条糊弄，明天上线稳了。”',
            }),
          },
          {
            id: `car_xia_v1_supper_${sem}`,
            label: '自掏腰包点两份热烧烤和冰柠茶叫到工位，硬把加班夜吃出庆功气势',
            require: (st) => st.stats.wealth >= 10,
            lockHint: '生活费见底，点不起这顿加班夜宵',
            effects: {
              stats: { energy: 8, charm: 5, wealth: -8 },
              affinity: { xia: 10 },
              trust: { xia: 9 },
            },
            resolve: () => ({
              title: '会议室里的孜然香气',
              speakerId: 'xia',
              mood: 'happy',
              sceneKey: 'officeNightOvertime',
              story: '夏柠一边撸串一边把核心架构图讲得眉飞色舞，笑骂你“华清的原来这么懂拿捏胃”。两人吃饱喝足顺手把任务收了尾。',
            }),
          },
          {
            id: `car_xia_v1_skip_${sem}`,
            label: '觉得出事故概率太低，劝她别小题大做早点打卡下班',
            effects: {
              stats: { energy: 10, career: -3 },
              affinity: { xia: -7 },
              trust: { xia: -8 },
            },
            resolve: () => ({
              title: '不欢而散的工位',
              speakerId: 'xia',
              mood: 'worried',
              sceneKey: 'officeNightOvertime',
              story: '夏柠冷哼一声把椅子转回屏幕：“线上炸了背锅的可不是他。行，你先回，我自己盯着跑完。”',
            }),
          },
        ],
      };
    }

    return {
      id: `loc_career_xia_v2_${sem}_${visits}`,
      tag: '末班地铁 · 夏柠',
      title: '末班车厢与一人一只耳机',
      location: '深夜末班地铁',
      sceneKey: 'subwayNightHome',
      speakerId: 'xia',
      mood: 'normal',
      beats: [
        {
          speakerName: '夏柠',
          speakerId: 'xia',
          mood: 'normal',
          sceneKey: 'subwayNightHome',
          cgKey: 'xiaSubwayEarbuds',
          sfxTag: '末班地铁',
          text: `空荡荡的末班地铁晃晃悠悠往前开，玻璃窗映出你们并排坐着的影子。夏柠把一只无线耳机塞过来：“${pName}，说真的，你就不怕咱俩卷到最后谁也没留下来？”`,
        },
      ],
      story: '车厢报站声清脆响起，离下车还有四站路。',
      options: [
        {
          id: `car_xia_v2_walk_${sem}`,
          label: '陪她多坐两站送到地铁口，顺路一起拆解总监明早会问的架构题',
          effects: {
            stats: { career: 8, charm: 5, energy: -5 },
            affinity: { xia: 11 },
            trust: { xia: 10 },
          },
          resolve: () => ({
            title: '出站口的晚风与击拳',
            speakerId: 'xia',
            mood: 'happy',
            sceneKey: 'subwayNightHome',
            cgKey: 'xiaSubwayEarbuds',
            story: '夏柠眼里那点疲惫一扫而空，转身倒退着走了两步冲你笑：“行啊，那就说定了，明早谁都不准怂！”',
          }),
        },
        {
          id: `car_xia_v2_nap_${sem}`,
          label: '分她一只耳机放首轻音乐，靠在车窗边安静闭眼补觉',
          effects: { stats: { energy: 18 }, affinity: { xia: 5 } },
          resolve: () => ({
            title: '安稳的二十分钟',
            speakerId: 'xia',
            mood: 'happy',
            sceneKey: 'subwayNightHome',
            story: '快到你下车那一站时，她轻轻碰了碰你胳膊叫醒你，嘴角带着少见的柔和：“回去赶紧睡，黑眼圈都快掉地上了。”',
          }),
        },
        {
          id: `car_xia_v2_ignore_${sem}`,
          label: '一路低头刷短视频，敷衍着回一句“想那么多干嘛”',
          effects: { stats: { energy: 6 }, affinity: { xia: -6 }, trust: { xia: -6 } },
          resolve: () => ({
            title: '沉默的四站路',
            speakerId: 'xia',
            mood: 'worried',
            sceneKey: 'subwayNightHome',
            story: '夏柠默默把那只耳机收进充电盒，直到换乘站门开才简短说了句“拜拜”。',
          }),
        },
      ],
    };
  }

  // 未进大厂时的华清科研实训中心第 2/3 次回访
  if (variant === 1) {
    return {
      id: `loc_career_camp_v1_${sem}_${visits}`,
      tag: '华清科研机房',
      title: '凌晨机柜与助研劳务单',
      location: '华清深夜计算中心机房',
      sceneKey: 'labServerNight',
      speakerId: 'zhou',
      mood: 'normal',
      beats: [
        {
          speakerName: '周子昂',
          speakerId: 'zhou',
          mood: 'normal',
          sceneKey: 'labServerNight',
          cgKey: 'labServerZhou',
          sfxTag: '计算中心',
          text: `服务器机柜蓝绿指示灯一排排闪着，空调冷风呼呼地吹。周子昂指着双屏终端：“${pName}，课题组师兄刚发消息，今晚缺个人盯通宵训练任务，给助研劳务费——你要冲这份外快，还是拿空算力打磨自己的开源项目？”`,
        },
      ],
      story: '深夜机房安静得只剩风扇低鸣，每一小时都算得上实打实的积累。',
      options: [
        {
          id: `car_v1_ra_${sem}`,
          label: '接下课题组通宵盯训助研任务，顺手把生活费账本补厚实',
          isSolo: true,
          effects: { stats: { wealth: 12, academic: 7, career: 5, energy: -13 } },
          resolve: () => ({
            title: '清晨收尾的助研津贴',
            speakerId: 'mc',
            mood: 'happy',
            sceneKey: 'labServerNight',
            cgKey: 'labServerZhou',
            story: '你中途及时拉回了一次显存溢出，替课题组省下两天重跑时间。师兄二话不说批了最高档劳务费，还顺手给你写进了项目致谢名单。',
          }),
        },
        {
          id: `car_v1_oss_${sem}`,
          label: '重写一套高性能压测工具发上开源社区，攒一件拿得出手的代表作',
          isSolo: true,
          effects: { stats: { career: 11, academic: 6, energy: -10 } },
          resolve: () => ({
            title: '持续飙升的项目星标',
            speakerId: 'mc',
            mood: 'happy',
            sceneKey: 'labServerNight',
            story: '基准对比图刚贴出去，就有好几位一线工程师在讨论区留言交流，这份硬核代码直接让你的简历含金量抬高了一截。',
          }),
        },
        {
          id: `car_v1_rest_${sem}`,
          label: '跑完一轮轻量级验证就按时关机回寝，留足明天的精神',
          isSolo: true,
          effects: { stats: { academic: 4, energy: 12 } },
          resolve: () => ({
            title: '克制的作息',
            speakerId: 'mc',
            mood: 'normal',
            sceneKey: 'labServerNight',
            story: '屏幕亮着绿色的“通过”提示，你果断合上笔记本回梧桐 404 休息，不拿健康换无效熬夜。',
          }),
        },
      ],
    };
  }

  return {
    id: `loc_career_camp_v2_${sem}_${visits}`,
    tag: '校外咖啡馆 · 校友内推',
    title: '窗边咖啡与直系学长模拟面',
    location: '华清南门咖啡馆',
    sceneKey: 'coffeeShopWindow',
    cgKey: 'careerAlumniCoffee',
    speakerId: 'mc',
    mood: 'normal',
    beats: [
      {
        speakerName: '旁白',
        speakerId: 'mc',
        mood: 'normal',
        sceneKey: 'coffeeShopWindow',
        cgKey: 'careerAlumniCoffee',
        sfxTag: '行业交流',
        text: '刚回母校宣讲的直系大厂学长难得空出一下午，正坐在南门咖啡馆窗边喝手冲，愿意给学弟们做几轮一对一简历诊断。',
      },
    ],
    story: '想提前摸清职场门道，今天是个难得的机会。',
    options: [
      {
        id: `car_v2_mock_${sem}`,
        label: '主动请学长喝杯手冲咖啡，认真打完一轮 45 分钟模拟终面',
        require: (st) => st.stats.wealth >= 10,
        lockHint: '手头生活费不太够请学长喝咖啡',
        effects: { stats: { career: 12, network: 9, wealth: -8, energy: -8 } },
        resolve: () => ({
          title: '直击命门的面试复盘',
          speakerId: 'mc',
          mood: 'happy',
          sceneKey: 'coffeeShopWindow',
          cgKey: 'careerAlumniCoffee',
          story: '学长一针见血拆掉了你简历里三处空话，临走前直接把你的联系方式推给了部门技术负责人：“到时候暑期实习直接找我内推。”',
        }),
      },
      {
        id: `car_v2_polish_${sem}`,
        label: '坐在邻桌听完公开复盘，把自己的项目经历逐条改写得更扎实',
        isSolo: true,
        effects: { stats: { career: 8, academic: 3, energy: -6 } },
        resolve: () => ({
          title: '改头换面的两页简历',
          speakerId: 'mc',
          mood: 'happy',
          sceneKey: 'coffeeShopWindow',
          story: '去掉所有虚头巴脑的修饰词，只留可量化的数据与架构取舍后，整份简历瞬间显得老练了许多。',
        }),
      },
      {
        id: `car_v2_quiet_${sem}`,
        label: '借着咖啡馆轻音乐整理完一周课业笔记，顺便歇口气',
        isSolo: true,
        effects: { stats: { academic: 6, energy: 10 } },
        resolve: () => ({
          title: '窗边的清爽午后',
          speakerId: 'mc',
          mood: 'normal',
          sceneKey: 'coffeeShopWindow',
          story: '把零散知识点串成完整框架后，整个人轻松了不少，连走路都带着风。',
        }),
      },
    ],
  };
}
