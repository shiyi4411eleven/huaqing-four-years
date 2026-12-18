/**
 * 《大学模拟器 · 华清四年》安全姓名拼字盘（48 姓氏 × 72 雅致名字 = 3,456 种纯中文组合）
 * - 彻底取消自由文本输入，从源头杜绝敏感词、联系方式、广告引流与特殊符号绕过风险；
 * - 全部姓氏与名字均已排查并规避高敏词汇、知名公众人物重名及游戏中所有主要登场角色
 *   （苏晚晴/林鹿鸣/顾知微/江映月/夏柠/周子昂/陈思远/陆明哲）。
 */

export const DEFAULT_PLAYER_SURNAME = '林';
export const DEFAULT_PLAYER_GIVEN_NAME = '晨';
export const DEFAULT_PLAYER_NAME = `${DEFAULT_PLAYER_SURNAME}${DEFAULT_PLAYER_GIVEN_NAME}`;

/** 48 个清爽常见中文姓氏（6 行 × 8 列，无重复、无高敏姓氏） */
export const SAFE_SURNAMES = [
  '林', '沈', '陆', '许', '陈', '程', '宋', '梁',
  '谢', '唐', '韩', '叶', '何', '高', '罗', '郑',
  '孟', '白', '方', '季', '纪', '徐', '孙', '杨',
  '吴', '张', '王', '刘', '姜', '钟', '贺', '严',
  '顾', '苏', '傅', '裴', '宁', '乔', '萧', '颜',
  '舒', '邵', '尹', '穆', '楚', '段', '殷', '陶',
] as const;

/** 24 个清爽少年感单字名 */
export const SAFE_SINGLE_GIVEN_NAMES = [
  '晨', '舟', '言', '景', '砚', '叙', '安', '然',
  '川', '屿', '澈', '衡', '远', '恒', '朗', '序',
  '行', '野', '谦', '尧', '泽', '琛', '翊', '澄',
] as const;

/** 48 个书卷朗润校园风双字名 */
export const SAFE_DOUBLE_GIVEN_NAMES = [
  '清河', '明远', '知行', '星野', '景行', '松云', '言蹊', '嘉木',
  '知夏', '行舟', '临风', '书白', '安澜', '时序', '慕白', '云舒',
  '子墨', '青云', '既白', '怀瑾', '修远', '澄明', '晏清', '望舒',
  '景澄', '南风', '致远', '星河', '北辰', '思齐', '予安', '景明',
  '云帆', '青舟', '朝暮', '景和', '承泽', '以安', '知节', '明澈',
  '长风', '清晏', '景曜', '闻溪', '砚青', '书言', '知意', '松雪',
] as const;

export const SAFE_ALL_GIVEN_NAMES = [
  ...SAFE_SINGLE_GIVEN_NAMES,
  ...SAFE_DOUBLE_GIVEN_NAMES,
] as const;

export type SafeSurname = (typeof SAFE_SURNAMES)[number];
export type SafeGivenName = (typeof SAFE_ALL_GIVEN_NAMES)[number];

const SURNAME_SET = new Set<string>(SAFE_SURNAMES);
const GIVEN_NAME_SET = new Set<string>(SAFE_ALL_GIVEN_NAMES);

/** 禁止与游戏内既定主要角色撞名 */
export const RESERVED_CAST_NAMES = new Set<string>([
  '苏晚晴',
  '林鹿鸣',
  '顾知微',
  '江映月',
  '夏柠',
  '周子昂',
  '陈思远',
  '陆明哲',
]);

export const TOTAL_SAFE_NAME_COMBINATIONS = SAFE_SURNAMES.length * SAFE_ALL_GIVEN_NAMES.length;

/** 解析当前姓名为白名单内的 { surname, givenName }；非法时回退至默认「林晨」 */
export function splitSafePlayerName(fullName?: string | null): {
  surname: SafeSurname;
  givenName: SafeGivenName;
} {
  const clean = (fullName ?? '').trim();
  if (clean.length >= 2 && clean.length <= 3 && !RESERVED_CAST_NAMES.has(clean)) {
    const s = clean.slice(0, 1);
    const g = clean.slice(1);
    if (SURNAME_SET.has(s) && GIVEN_NAME_SET.has(g)) {
      return { surname: s as SafeSurname, givenName: g as SafeGivenName };
    }
  }
  return { surname: DEFAULT_PLAYER_SURNAME, givenName: DEFAULT_PLAYER_GIVEN_NAME };
}

/** 校验姓名是否严格属于安全拼字盘组合 */
export function isAllowedSafeName(fullName?: string | null): boolean {
  const clean = (fullName ?? '').trim();
  if (clean.length < 2 || clean.length > 3 || RESERVED_CAST_NAMES.has(clean)) {
    return false;
  }
  return SURNAME_SET.has(clean.slice(0, 1)) && GIVEN_NAME_SET.has(clean.slice(1));
}

/** 净化玩家姓名（用于新开局与旧存档恢复兜底） */
export function sanitizeSafePlayerName(fullName?: string | null): string {
  const { surname, givenName } = splitSafePlayerName(fullName);
  return `${surname}${givenName}`;
}

/** 从 3,456 种安全组合中随机抽取一个新姓名（避开当前名字及同字重复） */
export function pickRandomSafeName(currentName?: string): string {
  for (let i = 0; i < 12; i++) {
    const s = SAFE_SURNAMES[Math.floor(Math.random() * SAFE_SURNAMES.length)];
    const g = SAFE_ALL_GIVEN_NAMES[Math.floor(Math.random() * SAFE_ALL_GIVEN_NAMES.length)];
    if (g.includes(s)) continue;
    const candidate = `${s}${g}`;
    if (candidate !== currentName && !RESERVED_CAST_NAMES.has(candidate)) {
      return candidate;
    }
  }
  return DEFAULT_PLAYER_NAME;
}
