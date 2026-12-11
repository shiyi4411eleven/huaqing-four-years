import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  V27_CHARACTER_PROFILES,
  V27_ENDING_RULES,
  V27_SEMESTER_PHASES,
} from '../src/game/v27-ending-rules';
import {
  L1_ANOMALIES,
  L2_EVIDENCE_CATALOG,
  L3_CHAIN_CATALOG,
  S7_HEARING_ROUNDS,
} from '../src/game/v27-evidence';
import { AREA_LABELS_48, SCHEDULE48_TASK_SPECS } from '../src/game/scheduler48';
import { STARTUP_OUTCOME_META } from '../src/game/v27-startup';
import { DAY1_OPENING_CHOICES } from '../src/game/story';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

function buildStoryTree() {
  const endingGroups = [
    {
      id: 'eg_hidden',
      title: '隐藏真结局（NO.00）',
      sub: '唯一隐藏真结局 · 八不变量 + 3 条合法路线',
      badge: 'NO.00',
      ids: ['HIDDEN_DAWN'],
    },
    {
      id: 'eg_ex',
      title: 'EX 黑金传世（NO.01）',
      sub: '伴侣未分手且已救场 + 双线无短板 + 未创业破产',
      badge: 'NO.01',
      ids: ['EX'],
    },
    {
      id: 'eg_s_partner',
      title: 'S 级 · 五大唯一挚爱（NO.02–NO.06）',
      sub: '支持职业赛道动态适配与「逆风相守」变体',
      badge: 'NO.02–06',
      ids: ['S_SU', 'S_LIN', 'S_GU', 'S_JIANG', 'S_XIA'],
    },
    {
      id: 'eg_s_solo',
      title: 'S 级 · 三大独行传奇（NO.07–NO.09）',
      sub: '严格锁定对应赛道，彻底消除跨赛道泄漏',
      badge: 'NO.07–09',
      ids: ['S_SOLO_ACAD', 'S_SOLO_FOUNDER', 'S_SOLO_TECH'],
    },
    {
      id: 'eg_a',
      title: 'A 级 · 群像与志趣（NO.10–NO.15）',
      sub: '满堂知己 / 温暖人生 / 自由斜杠 / 考研 / 电竞 / 网文',
      badge: 'NO.10–15',
      ids: ['A_CONFIDANTES', 'A_WARM_LIFE', 'A_SLASH', 'A_GRAD', 'A_ESPORTS', 'A_NOVELIST'],
    },
    {
      id: 'eg_b',
      title: 'B 级 · 真实人间与余韵（NO.16–NO.21）',
      sub: '乘风 / 安稳 / 擦肩 / 孤勇 / 延毕 / 松弛',
      badge: 'NO.16–21',
      ids: ['B_WIND', 'B_STABLE', 'B_BRUSH', 'B_LONE', 'B_DELAY', 'B_CHILL'],
    },
    {
      id: 'eg_c',
      title: 'C 级 · 代价与重启（NO.22–NO.27）',
      sub: '创业止损 / 仓促 / 沉默 / 过劳 / 孤岛 / 迷途',
      badge: 'NO.22–27',
      ids: ['C_STARTUP_FAIL', 'C_SLIP', 'C_BYSTANDER', 'C_BURNOUT', 'C_ISLAND', 'C_LOST'],
    },
  ];

  const ruleById = new Map(V27_ENDING_RULES.map((r) => [r.id, r]));

  const endingGroupNodes = endingGroups.map((g) => ({
    id: g.id,
    branch: 'endings',
    title: g.title,
    sub: g.sub,
    badge: g.badge,
    detail: {
      summary: `${g.title}：共含 ${g.ids.length} 个独立编号结局，点击下方任意叶节点可查阅精确触发条件、排除条件与动态尾声变体。`,
      tags: [g.badge, `${g.ids.length} 个独立叶节点`, '单一事实源自动生成'],
      bullets: g.ids.map((eid) => {
        const r = ruleById.get(eid);
        return `${r.serial}《${r.title}》（${r.priorityGroup}）：${r.triggers[0]}`;
      }),
    },
    children: g.ids.map((eid) => {
      const r = ruleById.get(eid);
      return {
        id: `end_${r.id}`,
        branch: 'endings',
        title: `${r.serial}《${r.title}》`,
        sub: `${r.priorityGroup} · ${r.triggers[0].slice(0, 26)}${r.triggers[0].length > 26 ? '…' : ''}`,
        badge: r.serial,
        detail: {
          summary: `${r.serial}《${r.title}》（${r.tier} 档｜${r.priorityGroup}）。由结算引擎 resolveV27Ending 与单一事实配置 V27_ENDING_RULES 同步驱动。`,
          tags: [r.serial, r.tier, r.priorityGroup],
          bullets: [
            ...r.triggers.map((t) => `【触发条件】${t}`),
            ...r.exclusions.map((e) => `【排除 / 防误判】${e}`),
            ...r.epilogueVariants.map((v) => `【尾声变体】${v}`),
          ],
        },
      };
    }),
  }));

  const startupMetaEntries = Object.entries(STARTUP_OUTCOME_META).filter(([k]) => k !== 'NONE');

  return {
    id: 'root',
    branch: 'root',
    title: '《大学模拟器 · 华清四年》',
    sub: 'v27.1 单一事实源自动生成导图（28 独立结局 · 五阶段 · 48h 调度 · 四轮听证）',
    badge: 'v27.1 实装',
    detail: {
      summary:
        '本导图由 tools/build-mindmap.mjs 直接读取游戏实际源码规则（v27-ending-rules.ts / v27-evidence.ts / scheduler48.ts / v27-startup.ts / story.ts）自动生成，与运行期结算引擎 100% 保持单一事实一致。',
      tags: [
        '单一事实源自动生成',
        '5 阶段学期闭环',
        '48h 连续调度器',
        '3 级互斥证据链 & 4 轮听证',
        '创业 81 组合 6 态',
        '四轨 28 独立结局',
      ],
      bullets: [
        '四轨独立结算：轨道 A（NO.00–NO.27 典藏结局，稀有度不代表人生价值）、轨道 B（13 职业与创业 6 态含 DOWNSIZED_STUDIO）、轨道 C（5 女主关系解耦与和平分手 AMICABLE_BREAKUP）、轨道 D（毕业后《华清破晓》追踪简报与燃尽吹哨人铭牌）。',
        '关系身份与质量双轴建模：伴侣裂痕 STRAINED 绝不自动撤销 PARTNER 身份；全局强制单伴侣不变量；为室友周子昂独立建模信任/证物/联署记录。',
        '暗线因果与归因严格闭环：L3_ACAD 改用专属 L2_OUTSOURCE_MATCH，严禁拿大二商赛银行流水硬证大一学术窃密；L2_CORP_EQUITY 明确仅作主体关联映射；S7 完整实装 4 轮实景质询举证。',
        '体验校准：强化男主林晨 4 年独立成长与 404 宿舍互动，五位女主均具备非危机日常相处与自主盛开人生。',
      ],
    },
    children: [
      // ==================== 主干 1：开局四序章 ====================
      {
        id: 'b_prologue',
        branch: 'prologue',
        title: '一、大一报到 · 四条开局序章',
        sub: '九月梧桐南校门 → 决定首日去向与初遇角色',
        badge: '大一报到',
        detail: {
          summary: '自定义姓名后从梧桐南校门开启大学四年，4 条开局路线各配 1 对 1 专属原画 CG，当晚均回到梧桐 0 号楼 404 与室友周子昂碰面。',
          tags: ['梧桐南校门', '4 条开局路线', '梧桐 0 号楼 404'],
          bullets: DAY1_OPENING_CHOICES.map((c) => `${c.shortLabel}（${c.tag}）：${c.teaser}`),
        },
        children: DAY1_OPENING_CHOICES.map((c) => ({
          id: `pro_${c.id}`,
          branch: 'prologue',
          title: c.shortLabel,
          sub: `${c.tag} · ${c.teaser.slice(0, 22)}…`,
          badge: c.tag,
          detail: {
            summary: c.label,
            tags: [c.id, c.tag, c.sceneKey],
            bullets: [
              c.teaser,
              c.effects.unlockChar ? `提前解锁角色：${c.effects.unlockChar}` : '当晚回到梧桐 404 开启大一上 Phase B 自由日程',
              c.effects.keepsake ? `开局信物：${c.effects.keepsake.keepsakeId}` : '先夯实个人学业/事业/生活费底牌',
            ],
          },
        })),
      },

      // ==================== 主干 2：五阶段学期闭环与八学期主线 ====================
      {
        id: 'b_mainline',
        branch: 'mainline',
        title: '二、五阶段闭环 × 八学期主线与创业',
        sub: 'Phase A–E 学期循环 · EP.01–EP.08 · 48h 调度 · 创业 6 态',
        badge: '核心主线',
        detail: {
          summary: '彻底替代旧版“3 行动日→双轨结算”，全八学期统一运行 A/B/C/D/E 五阶段生命周期，毕业经 EP.08 完整告别进入四轨独立结算。',
          tags: ['Phase A–E', 'EP.01–EP.08', '48h 连续时间轴', '创业 81 组合 6 态'],
          bullets: V27_SEMESTER_PHASES.map((p) => `${p.name}：${p.summary}`),
        },
        children: [
          {
            id: 'ml_phases',
            branch: 'mainline',
            title: '学期五阶段生命周期（Phase A–E）',
            sub: '序幕预警 → 自由行动 → 核心危机 → 事件善后 → 考核结算',
            badge: '5 阶段',
            detail: {
              summary: '每个学期严格按 Phase A → B → C → D → E 推进，将校园日常、危机应对、裂痕修复与合规调档分层解耦。',
              tags: ['Phase A', 'Phase B', 'Phase C', 'Phase D', 'Phase E'],
              bullets: V27_SEMESTER_PHASES.map((p) => `${p.name}：${p.summary}`),
            },
            children: V27_SEMESTER_PHASES.map((p) => ({
              id: `phase_${p.phase}`,
              branch: 'mainline',
              title: p.name,
              sub: p.summary.slice(0, 32) + '…',
              badge: `Phase ${p.phase}`,
              detail: {
                summary: p.summary,
                tags: [`Phase ${p.phase}`, '五阶段闭环'],
                bullets: p.rules,
              },
            })),
          },
          {
            id: 'ml_ep1_ep3',
            branch: 'mainline',
            title: '大一上至大二上（EP.01–EP.03）',
            sub: '公开课交锋 · 春季拔尖专项奖复核 · 晚会调音与 Lemon_X 伏笔',
            badge: 'S1–S3',
            detail: {
              summary: '前期奠定学业/事业底牌与核心人物信任，埋下大二开源社区「Lemon_X」与大二上迎新晚会舞台互助两大跨线前置。',
              tags: ['EP.01 找茬', 'EP.02 复核会', 'EP.03 调音抢修', 'Lemon_X 伏笔'],
              bullets: [
                'EP.01（大一上）：公开课投影漏洞找茬；建立林晨 404 成长节奏与初期人脉。',
                'EP.02（大一下）：四月中旬「春季科研拔尖专项奖」复核会（详见第三主干），Phase D 可向林鹿鸣补拍致歉并合规调取 L2_IP_AUDIT / L2_OUTSOURCE_MATCH。',
                'EP.03（大二上）：南苑剧场调音台状态观察抢修（红灯熄灭/首次容错），决定 ep3JiangSaved；同步通过周子昂引出燕园开源极客 Lemon_X 前置伏笔。',
              ],
            },
          },
          {
            id: 'ml_ep4_48h',
            branch: 'mainline',
            title: '大二下 EP.04 · 48 小时连续调度系统',
            sub: '跨区 2h 交通 · awakeHours>20 1.5×疲劳 · G3 三变体 · 陌生人拦截',
            badge: '48h 调度',
            detail: {
              summary: '游戏面板与 DFS 约束搜索器 100% 共用 scheduler48.ts 单一规则引擎。严禁未解锁/陌生/决裂角色自动提供外援；支持零外援、仅苏、仅江、双外援与周子昂协助全配置。',
              tags: ['统一规则引擎', 'G3 三变体', '跨区 2h 交通', '疲劳 1.5×', '严格外援门禁'],
              bullets: [
                `三大区域（跨区固定 2h 交通）：${Object.values(AREA_LABELS_48).join(' / ')}`,
                '疲劳机制：连续清醒 awakeHours > 20h 后所有任务精力消耗 ×1.5；精力跌破安全线触发过劳昏倒中断（blackout）并计入住院。',
                '严格外援门禁：苏晚晴须非陌生/非决裂/未失守且 trust≥45（接管 G2 0h）；江映月仅认大二上 EP.03 已救场且 trust≥40（接管 L3 0h）；周子昂常驻 404 协助 G1 提速至 4h。',
                '四组配置均衡性：零外援可稳拿 PASS+HIT 或单救精品；仅苏/仅江解锁 GOLD+HIT；双外援解锁 GOLD+HIT+INV_TRACE 完整收益。',
              ],
            },
            children: SCHEDULE48_TASK_SPECS.map((t) => ({
              id: `s48_${t.id}`,
              branch: 'mainline',
              title: `${t.id} · ${t.label}`,
              sub: `${t.window}｜${t.duration}｜${t.area === 'ANY' ? '任意地点' : AREA_LABELS_48[t.area]}`,
              badge: t.id,
              detail: {
                summary: t.rule,
                tags: [t.id, t.window, t.duration],
                bullets: [
                  `所属区域：${t.area === 'ANY' ? '任意地点（无需交通）' : AREA_LABELS_48[t.area]}`,
                  `时间窗与耗时：${t.window}，耗时 ${t.duration}`,
                  `调度规则：${t.rule}`,
                ],
              },
            })),
          },
          {
            id: 'ml_ep5_ep6',
            branch: 'mainline',
            title: '大三（EP.05–EP.06）· 双轨技术与夏夜定调',
            sub: '大厂青训留用 vs 308 机房排错 · 林鹿鸣反黑长图 · 星澜剧场三向定调',
            badge: 'S5–S6',
            detail: {
              summary: '大三上按实力自然分流为大厂日常/远程实习线（夏柠）或校内《308 机房午夜排错》（周子昂），两条线均能合法取得 L2_TECH_AUDIT 与 L2_PROCUREMENT_FLOW；大三下支持林鹿鸣视觉长图反哺江映月，并于星澜剧场定调感情归宿。',
              tags: ['大二青训留用', '308 机房替代线', '林鹿鸣反黑长图', 'EP.06 三向定调'],
              bullets: [
                'EP.05 大厂线（career≥60 || academic≥72）：凭大二暑期青训留用进入大三日常/远程实习，与燕园夏柠联手排查线上日志反杀王主管。',
                'EP.05 校内 308 机房线：与周子昂完成只读终端排错，定位劣质外包组件 ms_auth_v2，撑起 NO.00 路径 B（无需大厂线与苏晚晴）。',
                'EP.06 卖身约反击：顾知微法务解约函 + 林鹿鸣通宵反黑澄清长图双跨线支援江映月；Phase B 亦支持经林鹿鸣授权调阅 L2_ART_TIMELINE（途径②）。',
                'EP.06 星澜剧场定调：确立唯一伴侣（PARTNER，需 trust≥40 && respect≥40）、许下独行之约（SOLO_VOW）或保持未定（UNCOMMITTED）。',
              ],
            },
          },
          {
            id: 'ml_ep7_startup',
            branch: 'mainline',
            title: '大四上 EP.07 · 四大职业赛道与创业 81 组合 6 态',
            sub: '直博 / 大厂 / 创业 / 安稳就业独立主戏 + 真实经营与融资双门禁',
            badge: 'S7 赛道与创业',
            detail: {
              summary: '大四上选择毕业主赛道（含主动选择安稳就业的独立答辩戏），创业线严格保留 DOWNSIZED_STUDIO 并用 3⁴=81 种支柱组合 + 真实营收/用户/签约协议双门禁判定 6 种结果。',
              tags: ['4 大职业赛道', '81 种支柱组合', '6 态创业结果', '保留 DOWNSIZED_STUDIO'],
              bullets: [
                '经营与融资双门禁：无真实营收（monthlyRevenue < monthlyBurn）绝不判 PROFITABLE_MICRO；未签署融资协议（investorTermSheetSigned !== true）绝不判 ANGEL_FUNDED。',
                '双黄显式边界：团队+资金 GREEN 但产品与市场均为 YELLOW 时，强制判为 DELAYED_LAUNCH，绝不误判天使轮成功。',
                '外援规则：夏柠（产品）、顾知微（团队）、林鹿鸣/江映月（市场）仅可将对应支柱从 YELLOW 打磨至 GREEN，严禁 RED 跳 GREEN 或替代现金流 capital。',
              ],
            },
            children: startupMetaEntries.map(([code, meta]) => ({
              id: `st_${code}`,
              branch: 'mainline',
              title: `${code} · ${meta.label}`,
              sub: meta.summary.slice(0, 30) + '…',
              badge: code,
              detail: {
                summary: meta.summary,
                tags: [code, meta.label],
                bullets: [
                  code === 'BANKRUPT'
                    ? '优先级 1：capital === RED 或现金耗尽且入不敷出；无伴侣落入 NO.22，有伴侣走轨道 B 止损 + 轨道 A 逆风相守。'
                    : code === 'DELAYED_LAUNCH'
                      ? '优先级 2 / 边界态：product === RED、未上线、或团队/资金双绿但产品/市场双黄，或未签融资且尚未盈利。'
                      : code === 'PIVOT_SERVICES'
                        ? '优先级 3：market === RED 或验证用户 < 100 时转型 B 端定制服务保住现金流。'
                        : code === 'DOWNSIZED_STUDIO'
                          ? '优先级 4（正式保留，绝不被替换）：team === RED 时收缩为小微工作室维持运转。'
                          : code === 'ANGEL_FUNDED'
                            ? '优先级 5：支柱达标（≥3 GREEN 或 产品+市场双 GREEN）且实际签署融资协议（investorTermSheetSigned === true）+ 验证用户 ≥ 150。'
                            : '优先级 7：四支柱无 RED 且真实月营收 ≥ 月成本 + 验证用户 ≥ 100；高营收达标亦可支撑 NO.08 独行创业传奇。',
                ],
              },
            })),
          },
          {
            id: 'ml_ep8',
            branch: 'mainline',
            title: '大四下 EP.08 · 毕业告别与四轨独立结算',
            sub: '论文答辩 · 职业核验 · 404 告别夜 · 和平分手 · 星澜合影',
            badge: 'S8 毕业终章',
            detail: {
              summary: '所有 28 种结局统一强制校验 ep8Completed === true。不恋爱、异地、延毕均拥有完整告别流程，支持伴侣毕业前坦诚和平分手（AMICABLE_BREAKUP，零负面惩罚）。',
              tags: ['ep8Completed 硬门槛', '404 告别夜', '和平分手零惩罚', '四轨独立结算'],
              bullets: [
                '五步收束：本科论文答辩 → 最终职业/创业经营核验 → 校园告别日常 → 404 宿舍散伙夜与伴侣终态确认（相守 / 商定异地 / AMICABLE_BREAKUP）→ 星澜剧场毕业合影。',
                '延毕（failCount === 2）仍可参加 404 散伙饭与毕业告别，但轨道 B 明确标注「延期毕业半年补齐学分」，不默认当天授位。',
                '伴侣逆风相守：延毕或创业破产且存在当前有效伴侣时，轨道 A 保持伴侣 S 结局并自动启用「逆风相守」尾声变体。',
              ],
            },
          },
        ],
      },

      // ==================== 主干 3：大一下春季科研拔尖专项奖复核会（7 终态） ====================
      {
        id: 'b_hearing',
        branch: 'hearing',
        title: '三、大一下 · 春季科研拔尖专项奖复核会',
        sub: '四月中旬时间线 · 7 类裁决终态 · 未识林鹿鸣替代撞期 · 衔接 Phase D',
        badge: 'EP.02 复核',
        detail: {
          summary: '四月中旬「春季科研拔尖专项奖」复核会。三份书桌原生材料零预填配对，按“署名争议是否说清”差异化裁决，结束后自动写入 L1_SU_IP 并无缝衔接 S2 Phase D 补拍致歉与 L2_IP_AUDIT 调档。',
          tags: ['春季科研拔尖专项奖', '7 类裁决终态', '未识林替代撞期', '衔接 Phase D & L2_IP_AUDIT'],
          bullets: [
            '未结识林鹿鸣（metLinBeforeEp2 === false）时的替代撞期事件：周五夜与周六清晨自动切换为「梧桐 404 周子昂创客立项初审答辩撞期」，杜绝陌生人发老街邀约的穿帮。',
            '三份材料边界：Git 提交记录证明版本先后，308 机房门禁单辅助核对到场机时，手写蓝墨草稿本证明核心推导归属。',
            '结算后衔接：无论到场还是读教务公开通报，均可发现底栏外部网关疑点 L1_SU_IP；若因赴会爽约林鹿鸣进入 STRAINED 裂痕，可在 S2 Phase D 补拍致歉修复并同时合规调取 L2_IP_AUDIT。',
          ],
        },
        children: [
          {
            id: 'hr_fallback',
            branch: 'hearing',
            title: '撞期分支：已识林鹿鸣 vs 未识林鹿鸣',
            sub: '老街胶片外拍 vs 404 周子昂创客立项初审',
            badge: '动态撞期',
            detail: {
              summary: '周六清晨 08:45 的时间冲突随前置探索动态生成，确保绝不出现未相识角色凭空邀约。',
              tags: ['metLinBeforeEp2', '老街拍摄', '404 创客初审'],
              bullets: [
                'metLinBeforeEp2 === true：林鹿鸣老街红砖墙拍校猫（若到场作证爽约则林进入可修复 STRAINED 裂痕，可在 S2 Phase D 补拍致歉）。',
                'metLinBeforeEp2 === false：自动切换为周子昂 404 创客立项初审答辩撞期，二选一均属正常取舍。',
                '若缺席复核会且直接关机逃避（absent_self_project），记录一次 EP02_SELF_PROJECT_DROP（UTILITARIAN_EXPLOIT）。',
              ],
            },
          },
          {
            id: 'hr_verdicts_attend',
            branch: 'hearing',
            title: '到场举证 · 5 类差异化裁决终态',
            sub: '当场双保 / 保署名失专项奖 / 7 日调档 / 72h 陪跑追回 / 0 有效未翻盘',
            badge: '5 种到场终态',
            detail: {
              summary: '按“署名归属有没有说清 + 是否齐备 308 门禁核对”独立结算署名、春季科研拔尖专项奖与信物，绝不粗暴按答对题数给满分奖励。',
              tags: ['full_clear_award', 'authorship_clear_no_award', 'delayed_verify', 'zero_valid_accompanied', 'zero_valid_unverified'],
              bullets: [
                '1. 当场确权 + 保住春季科研拔尖专项奖：三份核心材料完整核验且零越界配对。',
                '2. 保住一作署名、错失专项奖：Git + 草稿说清归属，但缺 308 门禁单需周一补签错过 17:00 封榜。',
                '3. 7 日调档保署名、错失专项奖：仅部分核验或门禁+草稿组合，经院系一周复查保住署名。',
                '4. 到场但 0 有效证据 · 72h 陪跑复核：主动留下来陪苏晚晴跑技术科补材料追回署名，保住情谊但无缘专项奖。',
                '5. 到场未核验且放弃补救：复核失利，苏晚晴独自艰难申诉。',
              ],
            },
          },
          {
            id: 'hr_verdicts_absent',
            branch: 'hearing',
            title: '未到场 · 2 类缺席终态与 Phase D 衔接',
            sub: '赴老街外拍 / 留 404 赶创客 + 自动落位 L1_SU_IP 与调档入口',
            badge: '2 种缺席终态',
            detail: {
              summary: '缺席复核会时，系统仍通过教务公开通报保留 L1_SU_IP 疑点，且支持后续通过助研与周子昂走校内替代通道获取 L2_IP_AUDIT。',
              tags: ['absent_old_street', 'absent_self_project', 'L1_SU_IP', 'Phase D 衔接'],
              bullets: [
                '6. absent_old_street：赴老街帮林鹿鸣拍完胶片，增进林线默契；经管楼课题撤项。',
                '7. absent_self_project：留在 404 完成创客初审，计入个人项目进展（若同时爽约则记录一次功利取舍）。',
                'S2 Phase D 衔接：消耗 1 善后点可赴老街补拍致歉（STRAINED → REPAIRED）或合规调取 L2_IP_AUDIT / L2_OUTSOURCE_MATCH。',
              ],
            },
          },
        ],
      },

      // ==================== 主干 4：五位女主与周子昂独立档案 ====================
      {
        id: 'b_heroines',
        branch: 'heroines',
        title: '四、五位女主 × 周子昂独立档案与跨线支援',
        sub: '双轴关系解耦 · 5 条跨线支援（含林鹿鸣反哺）· 自主成长线 · 动态尾声',
        badge: '6 位核心角色',
        detail: {
          summary: '彻底将关系身份（role）与质量（quality）解耦：伴侣裂痕 STRAINED 绝不自动撤销 PARTNER；为室友周子昂建立独立关系与联署节点；补齐林鹿鸣反黑/澄清长图反哺，使 5 位女主均具跨线支援与无主角时的独立人生。',
          tags: ['角色身份/质量解耦', '单伴侣不变量', '周子昂独立节点', '5 条跨线支援', '动态职业尾声'],
          bullets: [
            '关系身份 role：STRANGER / ACQUAINTANCE / FRIEND / CONFIDANT / PARTNER / EX_AMICABLE / ESTRANGED。',
            '关系质量 quality：HARMONIOUS / STRAINED / REPAIRED（仅显式和平分手或决裂才解除 PARTNER）。',
            '非危机日常成长：每学期 Phase D 与日常地标/偶遇提供零风波日常相处，感情可自然升温而不必全靠英雄救美。',
          ],
        },
        children: V27_CHARACTER_PROFILES.map((ch) => ({
          id: `char_${ch.id}`,
          branch: 'heroines',
          title: `${ch.name}（${ch.id === 'zhou' ? '404 室友 · 独立协助人' : '核心女主'}）`,
          sub: `${ch.schoolAndRole}`,
          badge: ch.id === 'zhou' ? '周子昂' : ch.name,
          detail: {
            summary: `${ch.schoolAndRole}。${ch.unlockRule}`,
            tags: [ch.name, ch.id === 'zhou' ? '独立协助与联署建模' : '核心角色', ch.windowLabel.slice(0, 14)],
            bullets: [
              `【解锁与关键窗口】${ch.windowLabel}`,
              `【跨线支援能力】${ch.crossLineSupport}`,
              `【无主角介入时的自主成长】${ch.autonomousGrowth}`,
              `【毕业动态尾声规则】${ch.epilogueNote}`,
            ],
          },
        })),
      },

      // ==================== 主干 5：六大地标与 404 日常成长 ====================
      {
        id: 'b_campus',
        branch: 'campus',
        title: '五、六大地标探索 × 404 男主独立主线',
        sub: '离开不换事件 · 3 轮次动态场景 · 性格反差日常 · 电竞/网文/副业',
        badge: '校园日常',
        detail: {
          summary: '保持《大学模拟器》校园生活核心定位：六大地标各具 3 轮次不重复实景与事件，404 寝室贯穿四年提供男主林晨独立成长、科研/编程/电竞/网文/副业与室友互动。',
          tags: ['六大地标', '梧桐 0 号楼 404', '男主独立主线', '零空镜 178 原画'],
          bullets: [
            '铁律：离开地标不递增 locationVisits，只有实际执行选项后才进入下一轮次事件。',
            '梧桐 0 号楼 404 为四人上床下桌男生寝室，严格经 isBoysDormScene 守卫仅由男主与周子昂出镜。',
            '暗线占比克制：普通周目若不主动追查 L1/L2，可全程纯粹体验大学学业、友情、恋爱、社团与成长。',
          ],
        },
        children: [
          {
            id: 'camp_404',
            branch: 'campus',
            title: '梧桐 0 号楼 404（男主独立成长主线）',
            sub: '高数刷题 / 校园工具副业 / 电竞双排 / 深夜网文 / 复盘休养',
            badge: '404 寝室',
            detail: {
              summary: '贯穿 8 学期的男主个人成长大本营，与周子昂一起打磨作品、赚生活费、冲电竞联赛或连载长篇网文。',
              tags: ['独立主线', 'A_ESPORTS', 'A_NOVELIST', 'A_SLASH', 'B_CHILL'],
              bullets: [
                '连续投入电竞（≥3 次 + network≥44）解锁 NO.14 峡谷荣光。',
                '连续投入深夜写作（≥3 次 + charm≥44）解锁 NO.15 笔下山海。',
                '做校园工具副业积累真实营收与用户，直接打通创业四支柱与 NO.12 自由星火。',
                'Phase D 新增「和周子昂在 404 复盘作品与规划」，强化无女主依赖的个人主线。',
              ],
            },
          },
          {
            id: 'camp_landmarks',
            branch: 'campus',
            title: '校园六大地标与非危机日常偶遇',
            sub: '图书馆 / 银杏老街 / 创协路演厅 / 南苑剧场 / 308 机房 / 东门夜市',
            badge: '六大地标',
            detail: {
              summary: '六大地标各带专属锁脸实景图与多轮次变化，偶遇与手机消息不消耗日程，支持纯日常自然升温。',
              tags: ['图书馆', '红砖老街', '创协', '南苑剧场', '308 机房', '不耗日程偶遇'],
              bullets: [
                '华清图书馆：苏晚晴学术并肩 + 公开经管/工商年报检索入口。',
                '红砖银杏老街：林鹿鸣校猫拍摄、绘本预售反馈与画廊暗房。',
                '创协路演厅：顾知微财务复盘、商业赛筹备与创业团队治理。',
                '南苑剧场与黑胶店：江映月排练、护嗓雪梨茶日常与演出协作。',
                '308 机房与开源社区：周子昂/夏柠技术排错、Lemon_X PR 互审与高并发压测。',
              ],
            },
          },
        ],
      },

      // ==================== 主干 6：暗线三级证据链、3 条 NO.00 路线与 4 轮实景听证（独立色板 --chart-7） ====================
      {
        id: 'b_evidence',
        branch: 'evidence',
        title: '六、暗线三级证据链 × 3 条 NO.00 路线 × 4 轮听证',
        sub: '7 项 L1（含 2 红鲱鱼）· 10 项 L2（含 L2_OUTSOURCE_MATCH）· 4 条互斥 L3 · 4 轮质询',
        badge: '暗线 NO.00',
        detail: {
          summary: '严守证据合法性、独立性与归因边界：严禁用大二商赛银行流水硬证大一学术窃密（改为专属 L2_OUTSOURCE_MATCH）；L2_CORP_EQUITY 明确仅作主体关联映射；补齐路线 A 两条合法获取 L2_ART_TIMELINE 路径；恢复大四 S7 完整 4 轮实景质询。',
          tags: ['独立色板 --chart-7', 'L2_OUTSOURCE_MATCH', 'L2_CORP_EQUITY 仅映射', '3 条 NO.00 路线', 'S7 四轮实景听证'],
          bullets: [
            '跨周目隔离：GlobalMetaV27_1 仅作只读对照笔记，新周目绝不可跳过本局 L1 疑点直接调取 L2。',
            '时间树回溯：回溯时干净回滚本局 evidenceBag、executedOnceEventIds 与账本，杜绝脏状态串证。',
            '严格联署校验：每位联署人须亲自掌握已闭环 L3 链的至少 1 份核心 L2 原件（不含仅映射的 L2_CORP_EQUITY）+ 非决裂/受损 + 价值观吻合。',
          ],
        },
        children: [
          {
            id: 'ev_l1',
            branch: 'evidence',
            title: '一级疑点 L1（5 真 + 2 红鲱鱼）',
            sub: '不耗行动点发现 · UI 零剧透标识 · 听证须自行剔除红鲱鱼',
            badge: '7 项 L1',
            detail: {
              summary: 'L1 仅作合法调取 L2 的前置引子，不能单独作为定案铁证；其中 L1_RH_ALUMNI 与 L1_RH_SERVER 为正常干扰项，游戏中不做任何红鲱鱼剧透标记。',
              tags: ['5 项有效 L1', '2 项红鲱鱼干扰', '零 UI 剧透'],
              bullets: Object.values(L1_ANOMALIES).map(
                (a) => `${a.id}《${a.title}》${a.isRedHerring ? '【干扰项】' : '【有效疑点】'}：${a.boundaryNote}`,
              ),
            },
          },
          {
            id: 'ev_l2',
            branch: 'evidence',
            title: '二级合规实证 L2（10 项全目录）',
            sub: '含 L2_OUTSOURCE_MATCH · L2_ART_TIMELINE 双途径 · L2_CORP_EQUITY 仅映射',
            badge: '10 项 L2',
            detail: {
              summary: '每项 L2 均标注合法来源、有效学期窗、精力/资金消耗与核心经办人，杜绝跨案越界归因。',
              tags: ['合法程序调档', 'L2_OUTSOURCE_MATCH', 'L2_ART_TIMELINE 双途径'],
              bullets: Object.values(L2_EVIDENCE_CATALOG).map(
                (e) =>
                  `${e.id}《${e.title}》（S${e.earliestSemester}–S${e.latestSemester}｜精力-${e.energyCost} 资金-${e.wealthCost}${e.entityMapOnly ? '｜仅主体映射' : ''}）：${e.legalSource}`,
              ),
            },
            children: Object.values(L2_EVIDENCE_CATALOG).map((e) => ({
              id: `l2_${e.id}`,
              branch: 'evidence',
              title: `${e.id} · ${e.title}`,
              sub: `S${e.earliestSemester}–S${e.latestSemester}｜经办 ${e.primaryHandler}${e.altHandler ? '/' + e.altHandler : ''}${e.entityMapOnly ? '｜仅主体映射' : ''}`,
              badge: e.entityMapOnly ? '主体映射' : `S${e.earliestSemester}–S${e.latestSemester}`,
              detail: {
                summary: e.summary,
                tags: [e.id, ...e.dimensions, ...(e.entityMapOnly ? ['仅主体关联映射'] : ['核心实证'])],
                bullets: [
                  `前置 L1 疑点：${e.requiredL1Any.join(' 或 ')}`,
                  ...(e.requiredL2All ? [`前置 L2 依赖：${e.requiredL2All.join(' + ')}`] : []),
                  `主路径来源：${e.legalSource}`,
                  ...(e.altLegalSource ? [`替代路径来源：${e.altLegalSource}`] : []),
                  `消耗：精力 -${e.energyCost}，资金 -${e.wealthCost}；核心经办人：${e.primaryHandler}${e.altHandler ? `（替代：${e.altHandler}）` : ''}`,
                ],
              },
            })),
          },
          {
            id: 'ev_l3',
            branch: 'evidence',
            title: '四条核心互斥三级证据链（L3）',
            sub: '每条链具备唯一核心行为原件 + 唯一涉案关联原件，严禁交叉混用',
            badge: '4 条 L3',
            detail: {
              summary: '四条 L3 链的核心行为原件与专属涉案关联原件 100% 互斥；L2_CORP_EQUITY 仅提供 ENTITY 关联映射，绝不赋予联署人核心经办资格。',
              tags: ['双维度严格互斥', 'L3_ACAD', 'L3_ART', 'L3_TECH', 'L3_MUSIC'],
              bullets: L3_CHAIN_CATALOG.map(
                (c) =>
                  `${c.id}《${c.title}》：核心行为 ${c.coreActionEvidenceId} + 专属关联 ${c.coreLinkEvidenceId}（全部需求：${c.requiredL2Ids.join(' + ')}）`,
              ),
            },
            children: L3_CHAIN_CATALOG.map((c) => ({
              id: `l3_${c.id}`,
              branch: 'evidence',
              title: `${c.id} · ${c.title}`,
              sub: `核心 ${c.coreActionEvidenceId} + ${c.coreLinkEvidenceId}`,
              badge: c.id,
              detail: {
                summary: `由 ${c.requiredL2Ids.join(' + ')} 构成维度闭环（${c.requiredDimensions.join(' / ')}）。`,
                tags: [c.id, c.coreActionEvidenceId, c.coreLinkEvidenceId],
                bullets: [
                  `核心行为原件（严格互斥）：${c.coreActionEvidenceId}`,
                  `专属资金/外包/合同原件（严格互斥）：${c.coreLinkEvidenceId}`,
                  `所需全部 L2：${c.requiredL2Ids.join(' + ')}`,
                  `合法核心联署候选人（须亲历掌握核心 L2 且非决裂/受损）：${c.eligibleCosigners.join(' / ')}`,
                ],
              },
            })),
          },
          {
            id: 'ev_routes',
            branch: 'evidence',
            title: '三条 NO.00 合法通关路线（A / B / C）',
            sub: '路线 A（含 L2_ART_TIMELINE 双途径）· 路线 B（无苏无大厂）· 路线 C（全 4 链）',
            badge: '3 条路线',
            detail: {
              summary: '玩家无需依赖单一攻略：任意三条互斥 L3 链 + ≥3 位亲历核心 L2 的自愿联署人 + 通过 S7 四轮实景质询即可达成 NO.00。',
              tags: ['路线 A（无江）', '路线 B（无苏无大厂）', '路线 C（全 4 链 5+ 联署）'],
              bullets: [
                '路线 A（L3_ACAD + L3_ART + L3_TECH，不依赖江映月）：S2 复核会 + Phase D 补拍致歉林鹿鸣 & 调 L2_IP_AUDIT；S3/S4 取 L2_OUTSOURCE_MATCH 与 L2_CORP_EQUITY；L2_ART_TIMELINE 支持途径①（S4 48h 亲赴老街暗房公证）或途径②（S4 未去老街时，凭与林鹿鸣 FRIEND/CONFIDANT 关系于 S6 Phase B 消耗 1 行动日获授权副本）；S5 大厂线拿 L2_TECH_AUDIT & L2_PROCUREMENT_FLOW；S6 补 L2_ART_PAYMENT → 联署人 苏/林/夏（+顾）≥3 人。',
                '路线 B（L3_ART + L3_TECH + L3_MUSIC，无需苏晚晴、无需大厂线）：S4 48h 暗房取 L2_ART_TIMELINE + Phase D 取 L2_CORP_EQUITY & L2_ART_PAYMENT；S5 校内 308 机房与周子昂取 L2_TECH_AUDIT + S6 Phase B 取 L2_PROCUREMENT_FLOW；S6/S7 南苑剧场取 L2_CONTRACT_AUDIT & L2_COERCION_LOG → 联署人 林/周/江 = 3 人。',
                '路线 C（L3_ACAD + L3_ART + L3_TECH + L3_MUSIC 全 4 链）：S2 取 L2_IP_AUDIT 并补拍致歉林；S3 救江；S4 双外援 48h 调度 + INV_TRACE 同步锁定 L2_ART_TIMELINE + L2_BANK_TRACE + L2_OUTSOURCE_MATCH，Phase D 取 L2_CORP_EQUITY & L2_ART_PAYMENT；S5 大厂取技术链；S6 取音乐链 → 5–6 人全员联署！',
              ],
            },
          },
          {
            id: 'ev_s7_rounds',
            branch: 'evidence',
            title: '大四上 S7 · 四轮实景质询听证 + 5 选 1 终局立场',
            sub: '红鲱鱼剔除 → 证明边界匹配 → 联署权限核验 → 校园边界移交 → 风险抉择',
            badge: '4 轮质询',
            detail: {
              summary: '彻底杜绝“集齐证物一键通关”：玩家必须按序通过 4 轮实景听证质询，方能进入 5 选 1 终局风险立场抉择。',
              tags: ['4 轮实景质询', '零红鲱鱼', '证明边界', '5 选 1 终局立场'],
              bullets: [
                ...S7_HEARING_ROUNDS.map((r) => `${r.title}：${r.chairQuestion}`),
                '5 选 1 终局立场：JOINT_REAL_NAME（多方实名联署进正式立案）/ ANONYMOUS_TIP（匿名局部审计）/ RATIONAL_SELF_PROTECT（理性自保零污点）/ DEFER_INVESTIGATION（暂缓封存零污点）/ CORRUPT_DEAL（封口交易进 NO.24）。',
              ],
            },
            children: S7_HEARING_ROUNDS.map((r) => ({
              id: `s7_r${r.round}`,
              branch: 'evidence',
              title: r.title,
              sub: r.chairQuestion.slice(0, 30) + '…',
              badge: `第 ${r.round} 轮`,
              detail: {
                summary: r.chairQuestion,
                tags: [`第 ${r.round} 轮质询`, 'S7 联合核查'],
                bullets: r.choices
                  ? r.choices.map((c) => `${c.isValid ? '【采信口径】' : '【驳回陷阱】'}${c.label} —— ${c.feedback}`)
                  : [
                      '依据本局卷宗自主勾选提交材料：严禁混入 L1_RH_ALUMNI / L1_RH_SERVER 干扰项或来源不合规材料。',
                      '提交的实证必须完整覆盖至少 3 条互不重叠的独立 L3 证据链。',
                    ],
              },
            })),
          },
        ],
      },

      // ==================== 主干 7：四轨独立结算与 28 独立结局叶节点 ====================
      {
        id: 'b_endings',
        branch: 'endings',
        title: '七、四轨独立结算 × 全 28 独立结局（NO.00–NO.27）',
        sub: '全部 28 个结局拆为独立可搜可点叶节点 · 与源码结算引擎 100% 同步',
        badge: '28 结局',
        detail: {
          summary: '轨道 A（NO.00–NO.27 典藏海报，稀有度不代表人生价值）、轨道 B（13 职业 + 创业 6 态）、轨道 C（五女主与和平分手）、轨道 D（毕业后暗线追踪与燃尽吹哨人铭牌）四轨独立结算。',
          tags: ['28 独立叶节点', '四轨独立结算', '单一事实源', '零道德审判'],
          bullets: [
            '全展开本分支可逐一检索并查看 NO.00–NO.27 每一张结局的精确触发条件、排除边界与职业/逆风动态尾声。',
            'NO.20（延毕）与 NO.22（创业破产）在有当前有效伴侣时自动转为「轨道 B 承担延毕/止损 + 轨道 A 伴侣 S 级结局（逆风相守变体）」。',
            'NO.24 严格排除普通时间撞期失约与理性自保；NO.26 严格绑定 UNCOMMITTED + utilitarianCount≥2，绝不误伤 SOLO_VOW 与低社交玩家。',
          ],
        },
        children: endingGroupNodes,
      },
    ],
  };
}

function buildHtml(storyTree) {
  const treeJson = JSON.stringify(storyTree);
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>《大学模拟器 · 华清四年》全故事线思维导图（v27.1 实装单一事实版）</title>
  <style>
    /* 100% 离线自包含样式：断网双击打开不依赖任何外部 CDN，亮/暗变量与抽屉定位完整内联 */
    :root {
      --background: #0b0f1a;
      --foreground: #f4f6fb;
      --card: #121829;
      --card-elev: #172038;
      --border: rgba(255, 255, 255, 0.14);
      --primary: #f5c056;
      --primary-foreground: #1b1407;
      --muted-foreground: #9aa7bf;
      --accent: rgba(245, 192, 86, 0.16);
      --placeholder: #73829c;
      --chart-1: #60a5fa;
      --chart-2: #34d399;
      --chart-3: #f59e0b;
      --chart-4: #f472b6;
      --chart-5: #38bdf8;
      --chart-6: #a78bfa;
      --chart-7: #fb7185;
    }
    html[data-theme="light"] {
      --background: #f8fafc;
      --foreground: #0f172a;
      --card: #ffffff;
      --card-elev: #f1f5f9;
      --border: rgba(15, 23, 42, 0.14);
      --primary: #b45309;
      --primary-foreground: #ffffff;
      --muted-foreground: #475569;
      --accent: rgba(180, 83, 9, 0.10);
      --placeholder: #64748b;
      --chart-1: #2563eb;
      --chart-2: #059669;
      --chart-3: #d97706;
      --chart-4: #db2777;
      --chart-5: #0284c7;
      --chart-6: #7c3aed;
      --chart-7: #e11d48;
    }
    * { box-sizing: border-box; }
    html, body {
      margin: 0;
      padding: 0;
      height: 100%;
      overflow: hidden;
      font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Noto Sans CJK SC", "Microsoft YaHei", sans-serif;
      background: var(--background);
      color: var(--foreground);
      -webkit-font-smoothing: antialiased;
    }
    button, input { font-family: inherit; color: inherit; }
    button { cursor: pointer; background: transparent; border: none; }
    .hidden { display: none !important; }
    .app-shell { display: flex; flex-direction: column; height: 100%; width: 100%; }

    /* 顶部栏 */
    .top-header {
      flex-shrink: 0;
      border-bottom: 1px solid var(--border);
      background: var(--card);
      padding: 10px 16px;
    }
    .header-row {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
    }
    .brand { display: flex; align-items: center; gap: 10px; min-width: 0; flex: 1; }
    .brand-icon {
      width: 30px; height: 30px; border-radius: 8px; flex-shrink: 0;
      display: inline-flex; align-items: center; justify-content: center;
      background: var(--primary); color: var(--primary-foreground);
      font-weight: 800; font-size: 13px;
    }
    .brand-text { min-width: 0; }
    .brand-title {
      margin: 0; font-size: 15px; font-weight: 700; line-height: 1.25;
      white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
    }
    .brand-sub {
      margin: 2px 0 0; font-size: 11px; color: var(--muted-foreground);
      white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
    }
    .header-actions { display: flex; align-items: center; gap: 6px; flex-shrink: 0; }
    .seg-group {
      display: inline-flex; align-items: center;
      border: 1px solid var(--border); border-radius: 8px;
      background: var(--background); padding: 2px; font-size: 12px;
    }
    .seg-btn {
      padding: 4px 10px; border-radius: 6px; font-size: 12px; font-weight: 600;
      color: var(--muted-foreground);
    }
    .seg-btn.active { background: var(--primary); color: var(--primary-foreground); }
    .ctrl-btn {
      display: inline-flex; align-items: center; gap: 4px;
      border: 1px solid var(--border); border-radius: 8px;
      background: var(--background); padding: 5px 10px;
      font-size: 12px; font-weight: 600; color: var(--foreground);
    }
    .ctrl-btn:hover { background: var(--accent); }

    /* 工具栏 */
    .tools-bar {
      display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between;
      gap: 8px; margin-top: 10px; padding-top: 10px; border-top: 1px solid var(--border);
    }
    .branch-tabs {
      display: flex; align-items: center; gap: 6px; overflow-x: auto; max-width: 100%;
      padding: 2px 0; scrollbar-width: none;
    }
    .branch-tabs::-webkit-scrollbar { display: none; }
    .tab-pill {
      display: inline-flex; align-items: center; gap: 6px; white-space: nowrap;
      border-radius: 999px; border: 1px solid var(--border);
      background: var(--background); padding: 4px 10px;
      font-size: 12px; font-weight: 600; color: var(--muted-foreground);
    }
    .tab-pill.active {
      border-color: var(--primary); background: var(--accent); color: var(--foreground);
    }
    .tab-dot { width: 8px; height: 8px; border-radius: 999px; flex-shrink: 0; }

    .search-zoom-row { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
    .search-wrap { position: relative; display: inline-flex; align-items: center; }
    .search-input {
      width: 220px; border-radius: 8px; border: 1px solid var(--border);
      background: var(--background); padding: 5px 26px 5px 10px; font-size: 12px;
      outline: none;
    }
    .search-input::placeholder { color: var(--placeholder); }
    .search-input:focus { border-color: var(--primary); }
    .clear-btn {
      position: absolute; right: 6px; top: 50%; transform: translateY(-50%);
      font-size: 12px; color: var(--muted-foreground); padding: 2px 4px;
    }
    .search-meta { font-size: 12px; color: var(--muted-foreground); }
    .cross-search-btn {
      border: 1px solid var(--primary); border-radius: 6px;
      background: var(--accent); color: var(--foreground);
      padding: 3px 8px; font-size: 11px; font-weight: 600;
    }
    .zoom-group {
      display: inline-flex; align-items: center; border-radius: 8px;
      border: 1px solid var(--border); background: var(--background); overflow: hidden;
      font-size: 12px;
    }
    .zoom-group button {
      padding: 4px 8px; border-right: 1px solid var(--border); font-size: 12px; font-weight: 600;
    }
    .zoom-group button:last-child { border-right: none; }
    .zoom-group button:hover { background: var(--accent); }
    .zoom-label {
      padding: 4px 8px; border-right: 1px solid var(--border);
      font-size: 12px; color: var(--muted-foreground); font-variant-numeric: tabular-nums;
    }

    /* 主工作区 */
    .workspace {
      flex: 1; min-height: 0; display: flex; position: relative; overflow: hidden;
    }
    .map-container {
      flex: 1; min-width: 0; position: relative; overflow: hidden;
      background: var(--background); cursor: grab; user-select: none; -webkit-user-select: none; touch-action: none;
    }
    .map-container.dragging { cursor: grabbing; }
    .map-svg { width: 100%; height: 100%; display: block; }
    .mm-node-card { cursor: pointer; transition: filter 140ms ease, opacity 140ms ease; }
    .mm-node-card:hover { filter: brightness(1.08); }
    .mm-toggle-btn { cursor: pointer; }
    .mm-path { fill: none; transition: stroke-opacity 150ms ease, stroke-width 150ms ease; }
    .legend-bar {
      pointer-events: none; position: absolute; left: 12px; bottom: 12px;
      display: flex; align-items: center; gap: 10px;
      border-radius: 8px; border: 1px solid var(--border);
      background: var(--card); padding: 6px 12px; font-size: 11px; color: var(--muted-foreground);
    }

    /* 大纲模式 */
    .outline-container {
      flex: 1; min-width: 0; overflow-y: auto; padding: 14px 18px; background: var(--background);
    }
    .outline-tree { max-width: 920px; margin: 0 auto; padding-bottom: 64px; }
    .outline-item {
      display: flex; align-items: flex-start; justify-content: space-between; gap: 10px;
      border: 1px solid var(--border); border-radius: 10px;
      background: var(--card); padding: 9px 12px; margin-bottom: 6px; cursor: pointer;
    }
    .outline-item:hover { background: var(--card-elev); }
    .outline-item.selected { border-color: var(--primary); background: var(--accent); }
    .outline-left { display: flex; align-items: flex-start; gap: 8px; min-width: 0; }
    .outline-dot { width: 9px; height: 9px; border-radius: 999px; margin-top: 5px; flex-shrink: 0; }
    .outline-title-row { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
    .outline-title { font-size: 13px; font-weight: 700; }
    .outline-badge {
      font-size: 11px; padding: 1px 6px; border-radius: 5px;
      border: 1px solid var(--border); color: var(--muted-foreground);
    }
    .outline-sub { margin: 3px 0 0; font-size: 11px; color: var(--muted-foreground); }
    .outline-toggle {
      flex-shrink: 0; border: 1px solid var(--border); border-radius: 6px;
      background: var(--background); padding: 3px 8px; font-size: 11px; color: var(--muted-foreground);
    }

    /* 右侧详情抽屉 */
    .detail-panel {
      width: 370px; flex-shrink: 0; border-left: 1px solid var(--border);
      background: var(--card); display: flex; flex-direction: column; z-index: 25;
    }
    .detail-header {
      display: flex; align-items: center; justify-content: space-between; gap: 8px;
      padding: 12px 16px; border-bottom: 1px solid var(--border); flex-shrink: 0;
    }
    .detail-head-left { display: flex; align-items: center; gap: 8px; min-width: 0; }
    .detail-badge {
      display: inline-block; border-radius: 6px; padding: 2px 8px;
      font-size: 11px; font-weight: 700; flex-shrink: 0;
    }
    .detail-title {
      margin: 0; font-size: 14px; font-weight: 700;
      white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
    }
    .detail-close {
      border-radius: 6px; padding: 4px 8px; font-size: 12px; color: var(--muted-foreground);
    }
    .detail-close:hover { background: var(--accent); color: var(--foreground); }
    .detail-body {
      padding: 14px 16px; overflow-y: auto; flex: 1; font-size: 12px; line-height: 1.65;
    }
    .detail-crumb { font-size: 11px; color: var(--muted-foreground); margin-bottom: 8px; }
    .detail-sub-box {
      border: 1px solid var(--border); border-radius: 8px; background: var(--background);
      padding: 8px 10px; font-weight: 600; margin-bottom: 10px;
    }
    .detail-summary { margin: 0 0 10px; }
    .detail-tags { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 12px; }
    .detail-tag {
      display: inline-block; border-radius: 6px; border: 1px solid var(--border);
      background: var(--background); padding: 2px 8px; font-size: 11px;
    }
    .detail-section-title {
      font-size: 11px; font-weight: 700; color: var(--muted-foreground); margin: 12px 0 6px;
    }
    .detail-bullets { margin: 0; padding-left: 18px; }
    .detail-bullets li { margin-bottom: 6px; }
    .detail-kids { border-top: 1px solid var(--border); margin-top: 12px; padding-top: 10px; }
    .jump-btn {
      width: 100%; display: flex; align-items: center; justify-content: space-between; gap: 8px;
      text-align: left; border: 1px solid var(--border); border-radius: 8px;
      background: var(--background); padding: 7px 10px; margin-bottom: 6px;
      font-size: 12px; font-weight: 600;
    }
    .jump-btn:hover { background: var(--accent); border-color: var(--primary); }

    /* Toast 提示 */
    .toast-bar {
      position: fixed; left: 50%; bottom: 20px; transform: translateX(-50%);
      z-index: 60; border-radius: 999px; border: 1px solid var(--primary);
      background: var(--card); color: var(--foreground);
      padding: 8px 16px; font-size: 12px; font-weight: 600;
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.35);
    }

    /* 移动端响应式布局（离线完全生效） */
    .mobile-only { display: none; }
    @media (max-width: 720px) {
      .mobile-only { display: inline-flex; }
      .tools-bar.mobile-collapsed { display: none; }
      .legend-bar { display: none; }
      .search-input { width: 170px; }
      .detail-panel {
        position: absolute; left: 0; right: 0; bottom: 0; width: 100%;
        max-height: 68%; border-left: none; border-top: 1px solid var(--border);
        box-shadow: 0 -10px 30px rgba(0, 0, 0, 0.45);
      }
    }
  </style>
</head>
<body>
  <div class="app-shell">
    <header class="top-header">
      <div class="header-row">
        <div class="brand">
          <span class="brand-icon">华</span>
          <div class="brand-text">
            <h1 class="brand-title">《大学模拟器 · 华清四年》全故事线思维导图（v27.1）</h1>
            <p class="brand-sub">单一事实源自动生成 · 五阶段闭环 · 48h 连续调度 · 3 级证据链与 4 轮听证 · 创业 6 态 · 四轨 28 独立结局</p>
          </div>
        </div>
        <div class="header-actions">
          <div class="seg-group">
            <button id="btnViewMap" class="seg-btn active" type="button">导图</button>
            <button id="btnViewOutline" class="seg-btn" type="button">大纲</button>
          </div>
          <button id="btnExportPng" class="ctrl-btn" type="button" title="导出当前思维导图为高清 PNG">导出 PNG</button>
          <button id="btnTheme" class="ctrl-btn" type="button" title="切换深浅主题">亮/暗</button>
          <button id="btnMobileTools" class="ctrl-btn mobile-only" type="button">筛选</button>
        </div>
      </div>

      <div id="toolsBar" class="tools-bar mobile-collapsed">
        <div id="branchTabs" class="branch-tabs"></div>
        <div class="search-zoom-row">
          <div class="search-wrap">
            <input id="searchInput" class="search-input" type="text" placeholder="搜结局/证据/角色（如 NO.00、L2_OUTSOURCE）…" />
            <button id="btnClearSearch" class="clear-btn hidden" type="button">✕</button>
          </div>
          <span id="searchCount" class="search-meta hidden"></span>
          <button id="btnCrossSearch" class="cross-search-btn hidden" type="button"></button>
          <div class="zoom-group">
            <button id="btnExpandAll" type="button">全展</button>
            <button id="btnCollapseL2" type="button">收起</button>
            <button id="btnZoomOut" type="button">−</button>
            <span id="zoomLabel" class="zoom-label">100%</span>
            <button id="btnZoomIn" type="button">+</button>
            <button id="btnFit" type="button">适配</button>
          </div>
        </div>
      </div>
    </header>

    <div class="workspace">
      <main id="mapContainer" class="map-container">
        <svg id="mindmapSvg" class="map-svg">
          <g id="viewportGroup"></g>
        </svg>
        <div class="legend-bar">
          <span>拖拽移动画布 · 滚轮缩放</span>
          <span>|</span>
          <span>点节点看完整规则与尾声变体</span>
          <span>|</span>
          <span>点圆点 +/− 折叠或展开分支</span>
        </div>
      </main>

      <section id="outlineContainer" class="outline-container hidden">
        <div id="outlineTree" class="outline-tree"></div>
      </section>

      <aside id="detailPanel" class="detail-panel hidden">
        <div class="detail-header">
          <div class="detail-head-left">
            <span id="detailBadge" class="detail-badge"></span>
            <h2 id="detailTitle" class="detail-title"></h2>
          </div>
          <button id="btnCloseDetail" class="detail-close" type="button">关闭</button>
        </div>
        <div id="detailBody" class="detail-body"></div>
      </aside>
    </div>
  </div>

  <div id="toastBar" class="toast-bar hidden" role="status" aria-live="polite"></div>

  <script>
    const VERSION_TAG = 'v27.1';
    const EXPORT_FILENAME = '华清四年_全故事线思维导图_v27.1.png';

    const BRANCH_THEMES = {
      root:     { cssVar: '--primary', label: '全剧情总览' },
      prologue: { cssVar: '--chart-1', label: '开局四序章' },
      mainline: { cssVar: '--chart-2', label: '五阶段与主线' },
      hearing:  { cssVar: '--chart-3', label: '复核7终态' },
      heroines: { cssVar: '--chart-4', label: '五女主&周子昂' },
      campus:   { cssVar: '--chart-5', label: '六地标&404' },
      evidence: { cssVar: '--chart-7', label: '暗线NO.00' },
      endings:  { cssVar: '--chart-6', label: '四轨28结局' },
    };

    const STORY_TREE = ${treeJson};

    const nodeById = new Map();
    const parentById = new Map();
    const branchRootByKey = new Map();

    function indexTree(node, parent = null) {
      nodeById.set(node.id, node);
      if (parent) parentById.set(node.id, parent);
      if (parent && parent.id === 'root' && node.branch) {
        branchRootByKey.set(node.branch, node.id);
      }
      if (node.children) {
        node.children.forEach((c) => indexTree(c, node));
      }
    }
    indexTree(STORY_TREE, null);

    const state = {
      viewMode: 'map',
      activeFilter: 'all',
      selectedId: 'root',
      collapsed: new Set(),
      searchQuery: '',
      matchedIds: new Set(),
      scale: 0.9,
      tx: 32,
      ty: 32,
      nodePositions: new Map(),
      bounds: { minX: 0, maxX: 900, minY: 0, maxY: 600 },
    };

    // 默认折叠第 2 层及以下子节点，让首屏清晰可读
    function applyDefaultCollapse() {
      state.collapsed.clear();
      function walk(node, depth) {
        if (depth >= 2 && node.children && node.children.length > 0) {
          state.collapsed.add(node.id);
        }
        if (node.children) node.children.forEach((c) => walk(c, depth + 1));
      }
      walk(STORY_TREE, 0);
    }
    applyDefaultCollapse();

    let toastTimer = null;
    function showToast(msg, ms = 3200) {
      const el = document.getElementById('toastBar');
      if (!el) return;
      el.textContent = msg;
      el.classList.remove('hidden');
      if (toastTimer) clearTimeout(toastTimer);
      toastTimer = setTimeout(() => el.classList.add('hidden'), ms);
    }

    function getThemeColor(cssVar) {
      const val = getComputedStyle(document.documentElement).getPropertyValue(cssVar).trim();
      return val || '#6366f1';
    }
    function getBranchColor(branchKey) {
      const cfg = BRANCH_THEMES[branchKey] || BRANCH_THEMES.root;
      return getThemeColor(cfg.cssVar);
    }
    function getAncestorIds(nodeId) {
      const set = new Set();
      let cur = nodeById.get(nodeId);
      while (cur) {
        set.add(cur.id);
        cur = parentById.get(cur.id);
      }
      return set;
    }

    function getVisibleTree() {
      if (state.activeFilter === 'all') return STORY_TREE;
      const target = STORY_TREE.children.find((c) => c.branch === state.activeFilter);
      if (!target) return STORY_TREE;
      return { ...STORY_TREE, children: [target] };
    }

    const NODE_W = 264;
    const ROOT_W = 276;
    const NODE_H_BASE = 54;
    const ROOT_H = 68;
    const H_GAP = 64;
    const V_GAP = 14;

    function getNodeSize(node, depth) {
      if (depth === 0) return { w: ROOT_W, h: ROOT_H };
      if (depth === 1) return { w: 270, h: 58 };
      return { w: NODE_W, h: NODE_H_BASE };
    }

    function computeLayout(root) {
      const nodes = [];
      const edges = [];

      function measure(node, depth) {
        const { w, h } = getNodeSize(node, depth);
        const isCollapsed = state.collapsed.has(node.id);
        const kids = !isCollapsed && node.children ? node.children : [];
        if (kids.length === 0) return { node, depth, w, h, subtreeH: h, kids: [] };
        const measuredKids = kids.map((k) => measure(k, depth + 1));
        const totalKidsH =
          measuredKids.reduce((sum, mk) => sum + mk.subtreeH, 0) + V_GAP * (measuredKids.length - 1);
        return { node, depth, w, h, subtreeH: Math.max(h, totalKidsH), kids: measuredKids };
      }

      const layoutRoot = measure(root, 0);

      function assign(item, x, topY, parentItem = null) {
        const y = topY + (item.subtreeH - item.h) / 2;
        const placed = { node: item.node, depth: item.depth, x, y, w: item.w, h: item.h };
        nodes.push(placed);
        if (parentItem) edges.push({ from: parentItem, to: placed });
        if (item.kids.length > 0) {
          const totalKidsH =
            item.kids.reduce((s, k) => s + k.subtreeH, 0) + V_GAP * (item.kids.length - 1);
          let curY = topY + (item.subtreeH - totalKidsH) / 2;
          const childX = x + item.w + H_GAP;
          for (const k of item.kids) {
            assign(k, childX, curY, placed);
            curY += k.subtreeH + V_GAP;
          }
        }
      }

      assign(layoutRoot, 32, 32, null);

      let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
      state.nodePositions.clear();
      for (const n of nodes) {
        state.nodePositions.set(n.node.id, n);
        minX = Math.min(minX, n.x);
        maxX = Math.max(maxX, n.x + n.w + 28);
        minY = Math.min(minY, n.y);
        maxY = Math.max(maxY, n.y + n.h);
      }
      state.bounds = { minX, maxX, minY, maxY };
      return { nodes, edges };
    }

    const SVG_NS = 'http://www.w3.org/2000/svg';
    function svgEl(tag, attrs = {}) {
      const el = document.createElementNS(SVG_NS, tag);
      for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
      return el;
    }
    function truncateText(str, maxChars) {
      if (!str) return '';
      return str.length > maxChars ? str.slice(0, maxChars - 1) + '…' : str;
    }
    function applyTransform() {
      const vp = document.getElementById('viewportGroup');
      vp.setAttribute(
        'transform',
        \`translate(\${state.tx.toFixed(1)}, \${state.ty.toFixed(1)}) scale(\${state.scale.toFixed(3)})\`,
      );
      document.getElementById('zoomLabel').textContent = \`\${Math.round(state.scale * 100)}%\`;
    }

    function renderMindMap() {
      const vp = document.getElementById('viewportGroup');
      vp.innerHTML = '';

      const tree = getVisibleTree();
      const { nodes, edges } = computeLayout(tree);
      const highlightPath = getAncestorIds(state.selectedId);
      const hasSearch = state.searchQuery.trim().length > 0;

      const cardBg = getThemeColor('--card');
      const fgColor = getThemeColor('--foreground');
      const mutedColor = getThemeColor('--muted-foreground');
      const borderColor = getThemeColor('--border');
      const bgSurface = getThemeColor('--background');

      const edgeGroup = svgEl('g');
      for (const { from, to } of edges) {
        const x1 = from.x + from.w;
        const y1 = from.y + from.h / 2;
        const x2 = to.x;
        const y2 = to.y + to.h / 2;
        const cx = x1 + (x2 - x1) * 0.52;
        const d = \`M \${x1} \${y1} C \${cx} \${y1}, \${cx} \${y2}, \${x2} \${y2}\`;
        const color = getBranchColor(to.node.branch);
        const onPath = highlightPath.has(from.node.id) && highlightPath.has(to.node.id);
        edgeGroup.appendChild(
          svgEl('path', {
            d,
            class: 'mm-path',
            stroke: color,
            'stroke-width': onPath ? 3 : to.depth === 1 ? 2.4 : 1.7,
            'stroke-opacity': hasSearch
              ? state.matchedIds.has(to.node.id) ? 0.95 : 0.25
              : onPath ? 0.95 : 0.58,
          }),
        );
      }
      vp.appendChild(edgeGroup);

      const nodeGroup = svgEl('g');
      for (const item of nodes) {
        const { node, depth, x, y, w, h } = item;
        const accent = getBranchColor(node.branch);
        const isSelected = node.id === state.selectedId;
        const isMatched = state.matchedIds.has(node.id);
        const isDimmed = hasSearch && !isMatched && !highlightPath.has(node.id);
        const hasChildren = Boolean(node.children && node.children.length > 0);
        const isCollapsed = state.collapsed.has(node.id);

        const g = svgEl('g', {
          class: 'mm-node-card',
          'data-node-id': node.id,
          opacity: isDimmed ? 0.32 : 1,
        });

        g.appendChild(
          svgEl('rect', {
            x,
            y,
            width: w,
            height: h,
            rx: depth === 0 ? 14 : 10,
            fill: depth === 0 ? accent : cardBg,
            stroke: isSelected || isMatched ? accent : borderColor,
            'stroke-width': isSelected ? 2.6 : isMatched ? 2.2 : 1.2,
          }),
        );

        if (depth > 0) {
          g.appendChild(
            svgEl('rect', { x, y, width: 5, height: h, rx: 2.5, fill: accent }),
          );
        }

        const titleEl = svgEl('text', {
          x: x + (depth === 0 ? 16 : 14),
          y: y + (depth === 0 ? 28 : 23),
          fill: depth === 0 ? getThemeColor('--primary-foreground') : fgColor,
          'font-size': depth === 0 ? 14 : depth === 1 ? 13 : 12.5,
          'font-weight': 700,
        });
        titleEl.textContent = truncateText(node.title, depth === 0 ? 17 : 18);
        g.appendChild(titleEl);

        if (node.sub) {
          const subEl = svgEl('text', {
            x: x + (depth === 0 ? 16 : 14),
            y: y + (depth === 0 ? 49 : 41),
            fill: depth === 0 ? getThemeColor('--primary-foreground') : mutedColor,
            'fill-opacity': depth === 0 ? 0.85 : 1,
            'font-size': 11,
          });
          subEl.textContent = truncateText(node.sub, 22);
          g.appendChild(subEl);
        }

        g.addEventListener('click', (e) => {
          e.stopPropagation();
          selectNode(node.id, true);
        });

        if (hasChildren && depth > 0) {
          const cx = x + w + 12;
          const cy = y + h / 2;
          const btn = svgEl('g', { class: 'mm-toggle-btn' });
          btn.appendChild(
            svgEl('circle', {
              cx,
              cy,
              r: 10,
              fill: isCollapsed ? accent : bgSurface,
              stroke: accent,
              'stroke-width': 1.6,
            }),
          );
          const sign = svgEl('text', {
            x: cx,
            y: cy + 4,
            'text-anchor': 'middle',
            fill: isCollapsed ? getThemeColor('--primary-foreground') : accent,
            'font-size': isCollapsed ? 10 : 12,
            'font-weight': 700,
          });
          sign.textContent = isCollapsed ? String(node.children.length) : '−';
          btn.appendChild(sign);
          btn.addEventListener('click', (e) => {
            e.stopPropagation();
            if (state.collapsed.has(node.id)) state.collapsed.delete(node.id);
            else state.collapsed.add(node.id);
            renderAll();
          });
          g.appendChild(btn);
        }

        nodeGroup.appendChild(g);
      }
      vp.appendChild(nodeGroup);
      applyTransform();
    }

    function renderOutline() {
      const rootEl = document.getElementById('outlineTree');
      rootEl.innerHTML = '';
      const tree = getVisibleTree();
      const hasSearch = state.searchQuery.trim().length > 0;

      function buildItem(node, depth) {
        const wrap = document.createElement('div');
        wrap.style.marginLeft = depth === 0 ? '0' : '16px';

        const isSelected = node.id === state.selectedId;
        const isMatched = state.matchedIds.has(node.id);
        const hasKids = Boolean(node.children && node.children.length > 0);
        const isCollapsed = state.collapsed.has(node.id);
        const accent = getBranchColor(node.branch);

        const row = document.createElement('div');
        row.className = \`outline-item \${isSelected ? 'selected' : ''}\`;
        if (hasSearch && !isMatched && depth > 0) row.style.opacity = '0.45';

        const left = document.createElement('div');
        left.className = 'outline-left';

        const dot = document.createElement('span');
        dot.className = 'outline-dot';
        dot.style.backgroundColor = accent;
        left.appendChild(dot);

        const textBox = document.createElement('div');
        textBox.innerHTML = \`
          <div class="outline-title-row">
            <span class="outline-title">\${node.title}</span>
            \${node.badge ? \`<span class="outline-badge">\${node.badge}</span>\` : ''}
          </div>
          \${node.sub ? \`<p class="outline-sub">\${node.sub}</p>\` : ''}
        \`;
        left.appendChild(textBox);
        row.appendChild(left);

        if (hasKids && depth > 0) {
          const toggle = document.createElement('button');
          toggle.type = 'button';
          toggle.className = 'outline-toggle';
          toggle.textContent = isCollapsed ? \`展开(\${node.children.length})\` : '收起';
          toggle.addEventListener('click', (e) => {
            e.stopPropagation();
            if (state.collapsed.has(node.id)) state.collapsed.delete(node.id);
            else state.collapsed.add(node.id);
            renderAll();
          });
          row.appendChild(toggle);
        }

        row.addEventListener('click', () => selectNode(node.id, true));
        wrap.appendChild(row);

        if (hasKids && !isCollapsed) {
          const kidBox = document.createElement('div');
          node.children.forEach((c) => kidBox.appendChild(buildItem(c, depth + 1)));
          wrap.appendChild(kidBox);
        }
        return wrap;
      }

      rootEl.appendChild(buildItem(tree, 0));
    }

    function selectNode(nodeId, openDrawer = true) {
      const node = nodeById.get(nodeId);
      if (!node) return;
      state.selectedId = nodeId;

      const panel = document.getElementById('detailPanel');
      if (openDrawer) panel.classList.remove('hidden');

      const accent = getBranchColor(node.branch);
      const badgeEl = document.getElementById('detailBadge');
      badgeEl.textContent = node.badge || BRANCH_THEMES[node.branch]?.label || '节点';
      badgeEl.style.backgroundColor = accent;
      badgeEl.style.color = getThemeColor('--primary-foreground');

      document.getElementById('detailTitle').textContent = node.title;

      const body = document.getElementById('detailBody');
      const d = node.detail || {};
      const crumb = [];
      let cur = node;
      while (cur) {
        crumb.unshift(cur.title);
        cur = parentById.get(cur.id);
      }

      const tagsHtml = (d.tags || [])
        .map((t) => \`<span class="detail-tag">\${t}</span>\`)
        .join('');
      const bulletsHtml = (d.bullets || []).map((b) => \`<li>\${b}</li>\`).join('');
      const kidsHtml =
        node.children && node.children.length > 0
          ? \`<div class="detail-kids">
              <div class="detail-section-title">下级分支（点选跳转）</div>
              \${node.children
                .map(
                  (c) =>
                    \`<button type="button" data-jump="\${c.id}" class="jump-btn"><span>\${c.title}</span><span>→</span></button>\`,
                )
                .join('')}
            </div>\`
          : '';

      body.innerHTML = \`
        <div class="detail-crumb">\${crumb.join(' › ')}</div>
        \${node.sub ? \`<div class="detail-sub-box">\${node.sub}</div>\` : ''}
        \${d.summary ? \`<p class="detail-summary">\${d.summary}</p>\` : ''}
        \${tagsHtml ? \`<div class="detail-tags">\${tagsHtml}</div>\` : ''}
        \${bulletsHtml ? \`<div class="detail-section-title">实装规则与剧情要点</div><ul class="detail-bullets">\${bulletsHtml}</ul>\` : ''}
        \${kidsHtml}
      \`;

      body.querySelectorAll('[data-jump]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const targetId = btn.getAttribute('data-jump');
          getAncestorIds(targetId).forEach((aid) => state.collapsed.delete(aid));
          selectNode(targetId, true);
          if (state.viewMode === 'map') focusNodeInView(targetId);
        });
      });

      renderAll();
    }

    function renderBranchTabs() {
      const tabsEl = document.getElementById('branchTabs');
      tabsEl.innerHTML = '';
      const tabs = [
        { key: 'all',      label: '全部主干', color: getThemeColor('--primary') },
        { key: 'prologue', label: '开局四序章', color: getBranchColor('prologue') },
        { key: 'mainline', label: '五阶段与主线', color: getBranchColor('mainline') },
        { key: 'hearing',  label: '复核7终态', color: getBranchColor('hearing') },
        { key: 'heroines', label: '五女主&周子昂', color: getBranchColor('heroines') },
        { key: 'campus',   label: '六地标&404', color: getBranchColor('campus') },
        { key: 'evidence', label: '暗线NO.00', color: getBranchColor('evidence') },
        { key: 'endings',  label: '四轨28结局', color: getBranchColor('endings') },
      ];

      tabs.forEach((t) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = \`tab-pill \${state.activeFilter === t.key ? 'active' : ''}\`;
        btn.setAttribute('data-branch-tab', t.key);
        btn.innerHTML = \`<span class="tab-dot" style="background:\${t.color}"></span><span>\${t.label}</span>\`;
        btn.addEventListener('click', () => {
          state.activeFilter = t.key;
          const targetId = t.key === 'all' ? 'root' : branchRootByKey.get(t.key) || 'root';
          if (targetId !== 'root') state.collapsed.delete(targetId);
          renderBranchTabs();
          // Bug 6 修复：切换分支时同步刷新右侧详情面板！
          selectNode(targetId, true);
          if (state.searchQuery.trim()) {
            runSearch(state.searchQuery, { keepFilter: true });
          } else {
            fitToScreen();
          }
        });
        tabsEl.appendChild(btn);
      });
    }

    function collectMatchesInSubtree(rootNode, qLower) {
      const scored = [];
      function walk(node, depth) {
        const titleL = (node.title || '').toLowerCase();
        const badgeL = (node.badge || '').toLowerCase();
        const subL = (node.sub || '').toLowerCase();
        const idL = (node.id || '').toLowerCase();
        const isLeaf = !node.children || node.children.length === 0;
        const blob = [
          idL,
          titleL,
          subL,
          badgeL,
          (node.detail?.summary || '').toLowerCase(),
          ...(node.detail?.tags || []).map((t) => String(t).toLowerCase()),
          ...(node.detail?.bullets || []).map((b) => String(b).toLowerCase()),
        ].join(' ');
        if (blob.includes(qLower)) {
          let score = 10;
          if (badgeL === qLower || idL === qLower) score = 120;
          else if (titleL.includes(qLower)) score = isLeaf ? 100 : 70;
          else if (badgeL.includes(qLower) || idL.includes(qLower)) score = isLeaf ? 90 : 60;
          else if (subL.includes(qLower)) score = isLeaf ? 50 : 30;
          else if (isLeaf) score = 25;
          scored.push({ id: node.id, score, depth });
        }
        if (node.children) node.children.forEach((c) => walk(c, depth + 1));
      }
      walk(rootNode, 0);
      scored.sort((a, b) => b.score - a.score || b.depth - a.depth);
      return scored.map((item) => item.id);
    }

    // Bug 5 修复：分支内优先检索，不强行重置 activeFilter；命中自动展开祖先并打开详情抽屉；仅当前分支无命中时提供跨全图按钮
    function runSearch(query, opts = {}) {
      state.searchQuery = query;
      const q = query.trim().toLowerCase();
      state.matchedIds.clear();

      const clearBtn = document.getElementById('btnClearSearch');
      const countEl = document.getElementById('searchCount');
      const crossBtn = document.getElementById('btnCrossSearch');
      crossBtn.classList.add('hidden');

      if (!q) {
        clearBtn.classList.add('hidden');
        countEl.classList.add('hidden');
        renderAll();
        return;
      }

      clearBtn.classList.remove('hidden');
      const visibleRoot = getVisibleTree();
      const localMatches =
        state.activeFilter === 'all'
          ? collectMatchesInSubtree(visibleRoot, q)
          : (visibleRoot.children || []).flatMap((child) => collectMatchesInSubtree(child, q));

      if (localMatches.length > 0) {
        localMatches.forEach((id) => {
          state.matchedIds.add(id);
          getAncestorIds(id).forEach((aid) => state.collapsed.delete(aid));
        });
        countEl.textContent = \`当前分支命中 \${localMatches.length} 项\`;
        countEl.classList.remove('hidden');
        const firstMatch = localMatches[0];
        selectNode(firstMatch, true);
        if (state.viewMode === 'map') focusNodeInView(firstMatch);
        return;
      }

      // 当前分支无命中：检查全图是否命中，提供显式跨全图切换按钮而不悄悄篡改用户筛选
      const globalMatches = state.activeFilter !== 'all' ? collectMatchesInSubtree(STORY_TREE, q) : [];
      countEl.textContent = '当前分支无命中';
      countEl.classList.remove('hidden');
      if (globalMatches.length > 0 && !opts.forceAll) {
        crossBtn.textContent = \`全图找到 \${globalMatches.length} 处 · 切全图查看\`;
        crossBtn.classList.remove('hidden');
        crossBtn.onclick = () => {
          state.activeFilter = 'all';
          renderBranchTabs();
          runSearch(query, { forceAll: true });
        };
      }
      renderAll();
    }

    // Bug 7 修复：fitToScreen 缩放下限放宽至 0.08，28 结局叶节点全展开时零裁切
    function fitToScreen() {
      const container = document.getElementById('mapContainer');
      const cw = container.clientWidth || window.innerWidth || 960;
      const ch = container.clientHeight || window.innerHeight - 120 || 640;
      const { minX, maxX, minY, maxY } = state.bounds;
      const bw = Math.max(100, maxX - minX);
      const bh = Math.max(100, maxY - minY);
      const pad = 28;
      const scaleX = (cw - pad * 2) / bw;
      const scaleY = (ch - pad * 2) / bh;
      const nextScale = Math.max(0.08, Math.min(1.12, Math.min(scaleX, scaleY)));
      state.scale = nextScale;
      state.tx = (cw - bw * nextScale) / 2 - minX * nextScale;
      state.ty = (ch - bh * nextScale) / 2 - minY * nextScale;
      applyTransform();
    }

    function focusNodeInView(nodeId) {
      const pos = state.nodePositions.get(nodeId);
      if (!pos) return;
      const container = document.getElementById('mapContainer');
      const cw = container.clientWidth || 800;
      const ch = container.clientHeight || 600;
      const targetScale = Math.max(state.scale, 0.72);
      state.scale = Math.min(1.25, targetScale);
      state.tx = cw / 2 - (pos.x + pos.w / 2) * state.scale;
      state.ty = ch / 2 - (pos.y + pos.h / 2) * state.scale;
      applyTransform();
    }

    function renderAll() {
      // 始终先确保在导图模式重绘 SVG；大纲模式同步更新大纲树
      if (state.viewMode === 'map') renderMindMap();
      else renderOutline();
    }

    // 拖拽与滚轮缩放
    const mapWrap = document.getElementById('mapContainer');
    let isDragging = false;
    let dragStartX = 0;
    let dragStartY = 0;
    let originTx = 0;
    let originTy = 0;

    mapWrap.addEventListener('pointerdown', (e) => {
      if (e.target.closest('.mm-node-card') || e.target.closest('.mm-toggle-btn')) return;
      isDragging = true;
      dragStartX = e.clientX;
      dragStartY = e.clientY;
      originTx = state.tx;
      originTy = state.ty;
      mapWrap.classList.add('dragging');
      mapWrap.setPointerCapture?.(e.pointerId);
    });
    mapWrap.addEventListener('pointermove', (e) => {
      if (!isDragging) return;
      state.tx = originTx + (e.clientX - dragStartX);
      state.ty = originTy + (e.clientY - dragStartY);
      applyTransform();
    });
    const endDrag = () => {
      isDragging = false;
      mapWrap.classList.remove('dragging');
    };
    mapWrap.addEventListener('pointerup', endDrag);
    mapWrap.addEventListener('pointercancel', endDrag);
    mapWrap.addEventListener('wheel', (e) => {
      e.preventDefault();
      const rect = mapWrap.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      const factor = e.deltaY < 0 ? 1.12 : 0.89;
      const newScale = Math.max(0.08, Math.min(2.2, state.scale * factor));
      const ratio = newScale / state.scale;
      state.tx = mx - (mx - state.tx) * ratio;
      state.ty = my - (my - state.ty) * ratio;
      state.scale = newScale;
      applyTransform();
    }, { passive: false });

    // Bug 1, 2, 3 修复：大纲模式下先强制重绘最新 SVG + 大画布安全降级 + img.onerror + Toast + 正确版本号文件名
    function exportMindMapPng() {
      try {
        // 无论当前处于导图还是大纲模式，导出前强制按最新筛选与展开状态重算并重绘 SVG！
        renderMindMap();

        const pad = 40;
        const { minX, maxX, minY, maxY } = state.bounds;
        const rawW = Math.ceil(Math.max(400, maxX - minX + pad * 2));
        const rawH = Math.ceil(Math.max(300, maxY - minY + pad * 2));

        const MAX_SIDE = 8192;
        const MAX_PIXELS = 32_000_000;
        let exportScale = 2;
        const sideScale = Math.min(MAX_SIDE / rawW, MAX_SIDE / rawH);
        const areaScale = Math.sqrt(MAX_PIXELS / (rawW * rawH));
        const cappedScale = Math.min(exportScale, sideScale, areaScale);
        const downgraded = cappedScale < exportScale - 0.01;
        exportScale = Math.max(0.5, cappedScale);

        const cw = Math.max(1, Math.round(rawW * exportScale));
        const ch = Math.max(1, Math.round(rawH * exportScale));

        const srcSvg = document.getElementById('mindmapSvg');
        const clone = srcSvg.cloneNode(true);
        clone.setAttribute('xmlns', SVG_NS);
        clone.setAttribute('width', String(rawW));
        clone.setAttribute('height', String(rawH));
        clone.setAttribute('viewBox', \`\${minX - pad} \${minY - pad} \${rawW} \${rawH}\`);
        const g = clone.querySelector('#viewportGroup');
        if (g) g.setAttribute('transform', 'translate(0,0) scale(1)');

        const bgRect = svgEl('rect', {
          x: minX - pad,
          y: minY - pad,
          width: rawW,
          height: rawH,
          fill: getThemeColor('--background'),
        });
        clone.insertBefore(bgRect, clone.firstChild);

        const serialized = new XMLSerializer().serializeToString(clone);
        const svgBlob = new Blob([serialized], { type: 'image/svg+xml;charset=utf-8' });
        const url = URL.createObjectURL(svgBlob);

        const img = new Image();
        img.onload = () => {
          try {
            const canvas = document.createElement('canvas');
            canvas.width = cw;
            canvas.height = ch;
            const ctx = canvas.getContext('2d');
            if (!ctx) throw new Error('Canvas 2D 上下文不可用');
            ctx.fillStyle = getThemeColor('--background');
            ctx.fillRect(0, 0, cw, ch);
            ctx.scale(exportScale, exportScale);
            ctx.drawImage(img, 0, 0, rawW, rawH);
            URL.revokeObjectURL(url);

            const triggerDownload = (href) => {
              const a = document.createElement('a');
              a.download = EXPORT_FILENAME;
              a.href = href;
              document.body.appendChild(a);
              a.click();
              document.body.removeChild(a);
              showToast(
                downgraded
                  ? \`画布较大已自动降级导出 \${EXPORT_FILENAME}（\${cw}×\${ch}）\`
                  : \`已导出 \${EXPORT_FILENAME}（\${cw}×\${ch}）\`,
              );
            };

            if (canvas.toBlob) {
              canvas.toBlob((blob) => {
                if (!blob) {
                  triggerDownload(canvas.toDataURL('image/png'));
                  return;
                }
                const dlUrl = URL.createObjectURL(blob);
                triggerDownload(dlUrl);
                setTimeout(() => URL.revokeObjectURL(dlUrl), 1500);
              }, 'image/png');
            } else {
              triggerDownload(canvas.toDataURL('image/png'));
            }
          } catch (err) {
            URL.revokeObjectURL(url);
            showToast(\`导出 PNG 失败：\${err?.message || '画布渲染异常'}\`, 4500);
          }
        };
        img.onerror = () => {
          URL.revokeObjectURL(url);
          showToast('导出 PNG 失败：SVG 光栅化受阻，请先收起部分分支后重试。', 4500);
        };
        img.src = url;
      } catch (err) {
        showToast(\`导出 PNG 异常：\${err?.message || '未知错误'}\`, 4500);
      }
    }

    // 控件事件绑定
    document.getElementById('btnViewMap').addEventListener('click', () => {
      state.viewMode = 'map';
      document.getElementById('btnViewMap').classList.add('active');
      document.getElementById('btnViewOutline').classList.remove('active');
      document.getElementById('mapContainer').classList.remove('hidden');
      document.getElementById('outlineContainer').classList.add('hidden');
      renderAll();
      fitToScreen();
    });

    document.getElementById('btnViewOutline').addEventListener('click', () => {
      state.viewMode = 'outline';
      document.getElementById('btnViewOutline').classList.add('active');
      document.getElementById('btnViewMap').classList.remove('active');
      document.getElementById('mapContainer').classList.add('hidden');
      document.getElementById('outlineContainer').classList.remove('hidden');
      renderAll();
    });

    document.getElementById('btnExpandAll').addEventListener('click', () => {
      state.collapsed.clear();
      renderAll();
      if (state.viewMode === 'map') fitToScreen();
    });

    document.getElementById('btnCollapseL2').addEventListener('click', () => {
      applyDefaultCollapse();
      renderAll();
      if (state.viewMode === 'map') fitToScreen();
    });

    document.getElementById('btnZoomIn').addEventListener('click', () => {
      state.scale = Math.min(2.2, state.scale * 1.18);
      applyTransform();
    });

    document.getElementById('btnZoomOut').addEventListener('click', () => {
      state.scale = Math.max(0.08, state.scale * 0.85);
      applyTransform();
    });

    document.getElementById('btnFit').addEventListener('click', fitToScreen);
    document.getElementById('btnExportPng').addEventListener('click', exportMindMapPng);

    document.getElementById('btnTheme').addEventListener('click', () => {
      const next = document.documentElement.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
      if (next === 'light') document.documentElement.setAttribute('data-theme', 'light');
      else document.documentElement.removeAttribute('data-theme');
      renderBranchTabs();
      renderAll();
    });

    document.getElementById('btnMobileTools').addEventListener('click', () => {
      document.getElementById('toolsBar').classList.toggle('mobile-collapsed');
    });

    document.getElementById('btnCloseDetail').addEventListener('click', () => {
      document.getElementById('detailPanel').classList.add('hidden');
    });

    const searchInput = document.getElementById('searchInput');
    searchInput.addEventListener('input', (e) => runSearch(e.target.value));
    document.getElementById('btnClearSearch').addEventListener('click', () => {
      searchInput.value = '';
      runSearch('');
    });

    // 暴露受控调试钩子方便自动化交互测试断言
    window.__MINDMAP_STATE__ = state;
    window.__MINDMAP_META__ = {
      version: VERSION_TAG,
      exportFilename: EXPORT_FILENAME,
      totalNodes: nodeById.size,
      endingLeafCount: [...nodeById.keys()].filter((id) => id.startsWith('end_')).length,
    };

    // 初始化渲染
    renderBranchTabs();
    renderMindMap();
    fitToScreen();
    window.addEventListener('resize', () => {
      if (state.viewMode === 'map') fitToScreen();
    });
  </script>
</body>
</html>
`;
}

const storyTree = buildStoryTree();
const html = buildHtml(storyTree);

const docsOut = path.join(ROOT_DIR, 'docs', 'huaqing_story_mindmap.html');
fs.mkdirSync(path.dirname(docsOut), { recursive: true });
fs.writeFileSync(docsOut, html, 'utf8');

// 统计节点与 28 结局叶节点校验
let totalNodes = 0;
let endingLeaves = 0;
function countNodes(n) {
  totalNodes += 1;
  if (n.id.startsWith('end_')) endingLeaves += 1;
  if (n.children) n.children.forEach(countNodes);
}
countNodes(storyTree);

console.log(
  JSON.stringify(
    {
      ok: true,
      version: 'v27.1',
      totalNodes,
      endingLeaves,
      outputs: [path.relative(ROOT_DIR, docsOut)],
      bytes: Buffer.byteLength(html, 'utf8'),
    },
    null,
    2,
  ),
);
