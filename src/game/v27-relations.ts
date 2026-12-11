import type { CharacterState } from './types';
import type {
  CharacterRelationRecord,
  CoreHeroineId,
  HelperNpcId,
  HelperNpcRecord,
  RelationshipQuality,
  RelationshipRole,
  RelationshipState,
  V27ExtensionState,
} from './v27-types';

export const CORE_HEROINE_IDS: CoreHeroineId[] = ['su', 'lin', 'gu', 'jiang', 'xia'];

function clamp(v: number, min = 0, max = 100): number {
  return Math.max(min, Math.min(max, Math.round(v)));
}

/**
 * 将「关系身份 role」与「关系质量 quality」投影为对外展示状态：
 * - 重要不变量：role === 'PARTNER' 时，即使 quality === 'STRAINED'，对外身份仍是伴侣（仅附裂痕标记），
 *   绝不会因为一次裂痕就自动撤销伴侣身份！
 */
export function deriveRelationshipState(
  role: RelationshipRole,
  quality: RelationshipQuality,
): RelationshipState {
  if (role === 'ESTRANGED') return 'ESTRANGED';
  if (role === 'EX_AMICABLE') return 'AMICABLE_BREAKUP';
  if (role === 'PARTNER') return 'PARTNER';
  if (role === 'STRANGER') return 'STRANGER';
  if (quality === 'STRAINED') return 'STRAINED';
  if (quality === 'REPAIRED' && role === 'ACQUAINTANCE') return 'REPAIRED';
  return role;
}

export function refreshRelationDerivedState(rel: CharacterRelationRecord): CharacterRelationRecord {
  rel.affection = clamp(rel.affection);
  rel.trust = clamp(rel.trust);
  rel.respect = clamp(rel.respect);
  rel.state = deriveRelationshipState(rel.role, rel.quality);
  return rel;
}

export function createInitialHeroineRelation(id: CoreHeroineId): CharacterRelationRecord {
  const initialUnlocked = id === 'su' || id === 'lin';
  const role: RelationshipRole = initialUnlocked ? 'ACQUAINTANCE' : 'STRANGER';
  const rel: CharacterRelationRecord = {
    id,
    role,
    quality: 'HARMONIOUS',
    state: role,
    affection: initialUnlocked ? 12 : 0,
    trust: initialUnlocked ? 14 : 0,
    respect: initialUnlocked ? 52 : 50,
    dailyBondCount: 0,
    windowOutcome: 'PENDING',
    knowsEvidenceIds: [],
    willingToCosign: false,
    overInterventionCount: 0,
    hadRift: false,
  };
  return refreshRelationDerivedState(rel);
}

export function createInitialV27Relations(): Record<CoreHeroineId, CharacterRelationRecord> {
  return {
    su: createInitialHeroineRelation('su'),
    lin: createInitialHeroineRelation('lin'),
    gu: createInitialHeroineRelation('gu'),
    jiang: createInitialHeroineRelation('jiang'),
    xia: createInitialHeroineRelation('xia'),
  };
}

export function createInitialZhouRelation(): HelperNpcRecord {
  return {
    id: 'zhou',
    name: '周子昂',
    role: 'FRIEND',
    quality: 'HARMONIOUS',
    trust: 58,
    respect: 62,
    knowsEvidenceIds: [],
    willingToCosign: false,
    assistedEvents: [],
  };
}

/** 唯一权威伴侣查询：严格检查 role === 'PARTNER'，分手/决裂立即失效，绝不读取旧历史承诺字段 */
export function getActivePartnerRecord(
  relations: Record<CoreHeroineId, CharacterRelationRecord>,
): CharacterRelationRecord | null {
  for (const id of CORE_HEROINE_IDS) {
    const r = relations[id];
    if (r && r.role === 'PARTNER') {
      return r;
    }
  }
  return null;
}

export function getActivePartnerId(
  relations: Record<CoreHeroineId, CharacterRelationRecord>,
): CoreHeroineId | null {
  return getActivePartnerRecord(relations)?.id ?? null;
}

export function hasActivePartner(
  relations: Record<CoreHeroineId, CharacterRelationRecord>,
): boolean {
  return getActivePartnerRecord(relations) !== null;
}

/** 根据日常互动与信任/尊重自动自然晋级（不强绑“英雄救美”） */
export function promoteNaturalRelationTier(rel: CharacterRelationRecord): void {
  if (rel.role === 'ESTRANGED' || rel.role === 'EX_AMICABLE' || rel.role === 'PARTNER') {
    refreshRelationDerivedState(rel);
    return;
  }
  if (rel.role === 'STRANGER' && (rel.affection > 0 || rel.trust > 0 || rel.dailyBondCount > 0)) {
    rel.role = 'ACQUAINTANCE';
  }
  if (
    rel.role === 'ACQUAINTANCE' &&
    (rel.dailyBondCount >= 2 || rel.affection >= 28 || rel.trust >= 28)
  ) {
    rel.role = 'FRIEND';
  }
  if (
    (rel.role === 'FRIEND' || rel.role === 'ACQUAINTANCE') &&
    rel.trust >= 55 &&
    rel.respect >= 50 &&
    rel.quality !== 'STRAINED'
  ) {
    rel.role = 'CONFIDANT';
  }
  refreshRelationDerivedState(rel);
}

/** 非危机日常互动：建立自然感情与尊重 */
export function recordDailyBonding(
  relations: Record<CoreHeroineId, CharacterRelationRecord>,
  charId: CoreHeroineId,
  deltas?: { affection?: number; trust?: number; respect?: number },
): CharacterRelationRecord {
  const rel = relations[charId];
  if (rel.role === 'ESTRANGED') return refreshRelationDerivedState(rel);
  if (rel.role === 'STRANGER') rel.role = 'ACQUAINTANCE';
  rel.dailyBondCount += 1;
  rel.affection = clamp(rel.affection + (deltas?.affection ?? 6));
  rel.trust = clamp(rel.trust + (deltas?.trust ?? 5));
  rel.respect = clamp(rel.respect + (deltas?.respect ?? 4));
  promoteNaturalRelationTier(rel);
  return rel;
}

/**
 * 告白确认伴侣：
 * - 校验单伴侣硬不变量（若已有另一位有效伴侣，拒绝同时拥有两位伴侣）
 * - 校验尊重与信任门槛：即使好感 >= 42，若 trust < 40 或 respect < 40（如曾过度干预），会被体面拒绝
 */
export function attemptConfirmPartner(
  relations: Record<CoreHeroineId, CharacterRelationRecord>,
  charId: CoreHeroineId,
): { accepted: boolean; reason: string } {
  const target = relations[charId];
  if (!target || target.role === 'STRANGER' || target.role === 'ESTRANGED') {
    return { accepted: false, reason: '双方尚未建立足以托付的关系。' };
  }
  const currentPartner = getActivePartnerRecord(relations);
  if (currentPartner && currentPartner.id !== charId) {
    return {
      accepted: false,
      reason: `你已有确认的伴侣，无法同时与第二人确认恋爱关系。`,
    };
  }
  if (target.affection < 42) {
    return { accepted: false, reason: '彼此心意尚未走到这一步，仍停留在朋友阶段。' };
  }
  if (target.trust < 40 || target.respect < 40) {
    promoteNaturalRelationTier(target);
    return {
      accepted: false,
      reason: '她坦诚表达了顾虑：情感需要信任与边界感，眼下更适合先做好朋友。',
    };
  }
  target.role = 'PARTNER';
  if (target.quality === 'STRAINED') {
    target.quality = 'REPAIRED';
  }
  refreshRelationDerivedState(target);
  return { accepted: true, reason: '双向确认心意，正式成为唯一伴侣。' };
}

/**
 * 施加关系裂痕（重要不变量：若当前为 PARTNER，绝不自动解除伴侣身份，仅将 quality 置为 STRAINED！）
 */
export function applyRelationshipRift(
  relations: Record<CoreHeroineId, CharacterRelationRecord>,
  charId: CoreHeroineId,
  kind: 'over_intervention' | 'missed_promise' | 'neglect',
): CharacterRelationRecord {
  const rel = relations[charId];
  if (rel.role === 'ESTRANGED' || rel.role === 'STRANGER') return refreshRelationDerivedState(rel);
  rel.quality = 'STRAINED';
  rel.hadRift = true;
  if (kind === 'over_intervention') {
    rel.overInterventionCount += 1;
    rel.respect = clamp(rel.respect - 18);
    rel.trust = clamp(rel.trust - 10);
  } else if (kind === 'missed_promise') {
    rel.trust = clamp(rel.trust - 12);
    rel.affection = clamp(rel.affection - 6);
  } else {
    rel.affection = clamp(rel.affection - 8);
    rel.trust = clamp(rel.trust - 8);
  }
  return refreshRelationDerivedState(rel);
}

/** Phase D 善后修复裂痕：支持从 STRAINED 恢复到 REPAIRED，保留原 PARTNER/FRIEND/CONFIDANT 身份 */
export function repairRelationshipRift(
  relations: Record<CoreHeroineId, CharacterRelationRecord>,
  charId: CoreHeroineId,
): CharacterRelationRecord {
  const rel = relations[charId];
  if (rel.role === 'ESTRANGED') return refreshRelationDerivedState(rel);
  if (rel.role === 'STRANGER') rel.role = 'ACQUAINTANCE';
  rel.quality = 'REPAIRED';
  rel.trust = clamp(rel.trust + 12);
  rel.respect = clamp(rel.respect + 12);
  rel.affection = clamp(rel.affection + 8);
  promoteNaturalRelationTier(rel);
  return rel;
}

/** 理性/和平分手：明确解除 PARTNER 身份且不计为任何负面惩罚 */
export function applyAmicableBreakup(
  relations: Record<CoreHeroineId, CharacterRelationRecord>,
  charId: CoreHeroineId,
): CharacterRelationRecord {
  const rel = relations[charId];
  rel.role = 'EX_AMICABLE';
  rel.quality = 'HARMONIOUS';
  rel.respect = clamp(Math.max(rel.respect, 55));
  return refreshRelationDerivedState(rel);
}

/** 彻底决裂（主动背弃 / 受贿妥协）：不可逆终止伴侣与朋友关系 */
export function applyEstrangement(
  relations: Record<CoreHeroineId, CharacterRelationRecord>,
  charId: CoreHeroineId,
): CharacterRelationRecord {
  const rel = relations[charId];
  rel.role = 'ESTRANGED';
  rel.quality = 'STRAINED';
  rel.trust = clamp(Math.min(rel.trust, 10));
  rel.respect = clamp(Math.min(rel.respect, 15));
  rel.willingToCosign = false;
  return refreshRelationDerivedState(rel);
}

/** 标记某角色实际经办或核验了某份 L2 证据（联署硬前提） */
export function grantEvidenceKnowledge(
  v27: V27ExtensionState,
  npcId: HelperNpcId,
  evidenceId: string,
): void {
  if (npcId === 'zhou') {
    if (!v27.zhouRelation.knowsEvidenceIds.includes(evidenceId)) {
      v27.zhouRelation.knowsEvidenceIds.push(evidenceId);
    }
    return;
  }
  const rel = v27.relations[npcId];
  if (rel && !rel.knowsEvidenceIds.includes(evidenceId)) {
    rel.knowsEvidenceIds.push(evidenceId);
  }
}

/** 从旧版 CharacterState 增量同步到 v27 relations（兼容旧剧情路径与存档迁移） */
export function syncV27RelationsFromLegacy(
  v27: V27ExtensionState,
  legacyChars: Record<string, CharacterState>,
  committedPartnerId: string | null,
): void {
  for (const id of CORE_HEROINE_IDS) {
    const cs = legacyChars[id];
    const rel = v27.relations[id];
    if (!cs || !rel) continue;

    // 尚未真正相遇的陌生角色保持 STRANGER 锁态，绝不把旧版底薪好感(10)/信任(15)同步为已相识！
    if (
      !cs.unlocked &&
      rel.role === 'STRANGER' &&
      rel.dailyBondCount === 0 &&
      committedPartnerId !== id &&
      !cs.alienated &&
      cs.windowStatus === 'pending'
    ) {
      refreshRelationDerivedState(rel);
      continue;
    }

    if (cs.unlocked && rel.role === 'STRANGER') {
      rel.role = 'ACQUAINTANCE';
    }
    rel.affection = clamp(cs.affinity);
    rel.trust = clamp(cs.trust);

    if (cs.alienated) {
      rel.role = 'ESTRANGED';
      rel.quality = 'STRAINED';
    } else if (
      committedPartnerId === id &&
      rel.role !== 'EX_AMICABLE' &&
      rel.role !== 'ESTRANGED'
    ) {
      // 确保至多只有 1 位 PARTNER
      const existing = getActivePartnerRecord(v27.relations);
      if (!existing || existing.id === id) {
        rel.role = 'PARTNER';
      }
    }

    if (cs.windowStatus === 'saved' && rel.windowOutcome === 'PENDING') {
      rel.windowOutcome = 'SAVED_WITH_MC';
    } else if (cs.windowStatus === 'missed' && rel.windowOutcome === 'PENDING') {
      rel.windowOutcome = 'MISSED_DAMAGED';
    }

    promoteNaturalRelationTier(rel);
  }
}

/** 将 v27 relations 的权威状态回写到旧版 CharacterState 供既有 UI 组件无缝渲染 */
export function syncLegacyCharactersFromV27(
  v27: V27ExtensionState,
  legacyChars: Record<string, CharacterState>,
): CoreHeroineId | null {
  for (const id of CORE_HEROINE_IDS) {
    const cs = legacyChars[id];
    const rel = v27.relations[id];
    if (!cs || !rel) continue;
    cs.unlocked = rel.role !== 'STRANGER';
    cs.affinity = clamp(Math.min(cs.affinityCap, rel.affection));
    cs.trust = clamp(rel.trust);
    cs.alienated = rel.role === 'ESTRANGED';
    if (rel.windowOutcome === 'SAVED_WITH_MC') {
      cs.windowStatus = 'saved';
      cs.affinityCap = 100;
    } else if (rel.windowOutcome === 'MISSED_DAMAGED') {
      cs.windowStatus = 'missed';
    }
  }
  return getActivePartnerId(v27.relations);
}

/** 获取易读中文关系称号（零裸数字） */
export function getRelationDisplayLabel(rel: CharacterRelationRecord): string {
  if (rel.role === 'PARTNER') {
    return rel.quality === 'STRAINED' ? '伴侣（裂痕待修）' : '唯一挚爱';
  }
  if (rel.role === 'EX_AMICABLE') return '体面旧友';
  if (rel.role === 'ESTRANGED') return '形同陌路';
  if (rel.role === 'STRANGER') return '尚未相识';
  if (rel.quality === 'STRAINED') return '关系紧张';
  if (rel.role === 'CONFIDANT') return '一生知己';
  if (rel.role === 'FRIEND') return '校园挚友';
  return rel.quality === 'REPAIRED' ? '重归于好' : '校园初识';
}
