import { Image, ScrollView, Text, View } from '@/platform/ui';
import {
  Briefcase,
  Calendar,
  Check,
  Compass,
  Download,
  GitBranch,
  RefreshCw,
  RotateCcw,
  Settings,
  X,
} from 'lucide-react';
import { memo, useMemo, useState } from 'react';
import { CollectorEndingCard } from '@/components/collector-ending-card';
import { getCharacterAvatarUrl } from '@/game/assets';
import { CHARACTER_REGISTRY, getCharacterDef } from '@/game/characters';
import { ENDING_CARD_META } from '@/game/ending-meta';
import {
  buildFourTrackSettlement,
  getConfidanteFriends,
  getHeroineCauseReport,
  getHeroineEpilogues,
} from '@/game/engine';
import { STARTUP_OUTCOME_META } from '@/game/v27-startup';
import {
  CAREER_ENDINGS_MAP,
  ENDINGS_MAP,
  getExEpilogueText,
  resolveCareerEnding,
  SEMESTER_LABELS,
} from '@/game/story';
import type {
  CompletedTimeline,
  EndingId,
  HeroineCauseReport,
  SagaState,
  SnapshotNodeKind,
  StatKey,
} from '@/game/types';

const STAT_META: { key: StatKey; name: string }[] = [
  { key: 'academic', name: '学业' },
  { key: 'career', name: '履历' },
  { key: 'charm', name: '魅力' },
  { key: 'wealth', name: '财力' },
  { key: 'network', name: '人脉' },
  { key: 'energy', name: '精力' },
];

/**
 * 毕业终章页（React.memo + useMemo 派生数据缓存 + 四轨独立结算）：
 * 轨道 A（28 典藏结局）/ 轨道 B（职业与创业六态）/ 轨道 C（五女主与和平分手）/ 轨道 D（毕业后追踪简报）。
 */
export const EndingScreen = memo(function EndingScreen({
  state,
  completedTimelines,
  savingPoster,
  onOpenSettings,
  onOpenTree,
  onStartFresh,
  onRollback,
  onPreviewPoster,
  onSavePoster,
  onCopyEnding,
}: {
  state: SagaState;
  completedTimelines: CompletedTimeline[];
  savingPoster: boolean;
  onOpenSettings: () => void;
  onOpenTree: () => void;
  onStartFresh: () => void;
  onRollback: (semester: number, kind: SnapshotNodeKind) => void;
  onPreviewPoster: (endingId: EndingId, galleryIds?: EndingId[]) => void;
  onSavePoster: (endingId: EndingId) => void;
  onCopyEnding: () => void;
}) {
  const [activeCauseReport, setActiveCauseReport] = useState<HeroineCauseReport | null>(null);
  const endingId = state.endingId!;
  const endDef = ENDINGS_MAP[endingId];
  const careerId = state.careerEndingId ?? resolveCareerEnding(state);
  const careerDef = CAREER_ENDINGS_MAP[careerId];
  const isHidden = endDef.tier === 'HIDDEN';
  const isEx = endDef.tier === 'EX' || isHidden;
  const isC = endDef.tier === 'C';
  const partnerDef = state.endingPartnerId ? getCharacterDef(state.endingPartnerId) : null;

  const { epilogues, confidantes, chronicleList, fourTrack } = useMemo(() => {
    return {
      epilogues: getHeroineEpilogues(state),
      confidantes: getConfidanteFriends(state),
      chronicleList: (state.chronicle ?? []).slice().sort((a, b) => a.semester - b.semester),
      fourTrack: buildFourTrackSettlement(state, endingId),
    };
  }, [state, endingId]);

  const epilogueText =
    endDef.tier === 'EX' ? getExEpilogueText(state, state.endingPartnerId) : fourTrack.trackADesc;
  const hasAmicableBreakup = fourTrack.trackCAmicableBreakups.length > 0;
  const isAdversityTogether = fourTrack.trackAAdversityVariant !== 'NONE';
  const partnerLabel = partnerDef
    ? isAdversityTogether
      ? `${partnerDef.name} · 逆风相守`
      : `${partnerDef.name} · 唯一挚爱`
    : hasAmicableBreakup
      ? '体面旧友（各自奔赴）'
      : state.flags.includes('solo_vow_active')
        ? '清醒独行（先登顶峰）'
        : confidantes.length > 0
          ? `满堂挚友（${confidantes.length} 位知己）`
          : '独自启程';
  const partnerSub = partnerDef
    ? isAdversityTogether
      ? fourTrack.trackAAdversityVariant === 'STARTUP_FAIL_TOGETHER'
        ? '创业体面止损后依然并肩同行，准备重搭下一局'
        : '延毕补齐学分期间不离不弃，陪你稳步走完最后一程'
      : '星澜剧场确认后始终携手，未曾改变'
    : hasAmicableBreakup
      ? '毕业前夕坦诚长谈后彼此祝福，无怨无悔'
      : state.flags.includes('solo_vow_active')
        ? '大三下星澜剧场许下的独行之约'
        : '毕业星澜剧场前彼此祝福，各自闪耀';
  const curBranchLabel =
    completedTimelines.length > 1 ? `支线 #${completedTimelines.length}` : '原人生';
  const origTimeline = completedTimelines.length >= 2 ? completedTimelines[0] : null;
  const latestTimeline =
    completedTimelines.length >= 2 ? completedTimelines[completedTimelines.length - 1] : null;

  const startupMeta = STARTUP_OUTCOME_META[fourTrack.trackBStartupOutcome];
  const careerDisplayBadge =
    fourTrack.trackBStartupOutcome !== 'NONE' ? startupMeta.label : careerDef.badge;

  const endingCardOpts = useMemo(
    () => ({
      careerTitle: careerDef.title,
      careerBadge: careerDisplayBadge,
      partnerName: partnerLabel,
      partnerSub,
      epilogueOverride: epilogueText,
      branchLabel: curBranchLabel,
      playerName: state.playerName,
    }),
    [
      careerDef.title,
      careerDisplayBadge,
      partnerLabel,
      partnerSub,
      epilogueText,
      curBranchLabel,
      state.playerName,
    ],
  );

  return (
    <>
      <View className="pointer-events-auto flex h-full flex-col justify-between px-3.5 pb-4">
        <View className="shrink-0">
          <View className="mt-1 flex items-center justify-between">
            <View
              className={`rounded-full border px-3 py-1 ${
                isEx
                  ? 'border-amber-300/80 bg-amber-500/25'
                  : isC
                    ? 'border-rose-300/45 bg-rose-500/20'
                    : 'border-white/22 bg-black/45'
              }`}
            >
              <Text className="text-xs font-semibold tracking-wider text-amber-100">
                {ENDING_CARD_META[endingId].serial} · {endDef.title}
              </Text>
            </View>
            <View className="flex items-center gap-2">
              <View
                className="inline-flex items-center gap-1 rounded-full border border-amber-300/55 bg-amber-400/20 px-3 py-1"
                onClick={() => onSavePoster(endingId)}
              >
                <Download size={12} color="#fde68a" />
                <Text className="text-xs font-bold text-amber-100">保存海报</Text>
              </View>
              <View
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-amber-200/45 bg-[#0c1122]/82"
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenSettings();
                }}
              >
                <Settings size={15} color="#fde68a" />
              </View>
            </View>
          </View>
        </View>

        <ScrollView scrollY className="mt-2 min-h-0 flex-1">
          <View className="space-y-3 pb-4">
            {/* 1. 电影海报级典藏结局卡 */}
            <CollectorEndingCard
              endingId={endingId}
              opts={endingCardOpts}
              savingPoster={savingPoster}
              canCopyCurrent
              onPreviewPoster={onPreviewPoster}
              onSavePoster={onSavePoster}
              onCopyEnding={onCopyEnding}
            />

            {/* 1.5 轨道 D · 毕业后追踪简报与价值声明 */}
            {fourTrack.trackDOutcome !== 'NONE' ? (
              <View className="rounded-2xl border border-amber-300/40 bg-[#121628]/92 p-3.5">
                <View className="flex items-center justify-between gap-2">
                  <Text className="text-xs font-bold text-amber-200">
                    {fourTrack.trackDTitle}
                  </Text>
                  {fourTrack.trackDWhistleblowerBadge ? (
                    <Text className="rounded-full border border-rose-300/50 bg-rose-500/20 px-2 py-0.5 text-xs font-semibold text-rose-100">
                      燃尽的吹哨人
                    </Text>
                  ) : null}
                </View>
                <Text className="mt-1.5 block text-xs leading-relaxed text-white/82">
                  {fourTrack.trackDFollowupBrief}
                </Text>
              </View>
            ) : null}
            <Text className="block px-1 text-center text-xs text-white/45">
              {fourTrack.trackARarityNote}
            </Text>

            {/* 2. 华清四年编年录 */}
            <View className="rounded-2xl border border-amber-200/35 bg-[#0b1022]/92 p-3.5">
              <View className="flex items-center justify-between">
                <View className="flex items-center gap-1.5">
                  <Calendar size={14} color="#fde68a" />
                  <Text className="text-xs font-bold text-amber-200">
                    华清四年编年录 · {state.playerName}
                  </Text>
                </View>
                <Text className="text-xs text-white/50">
                  共记录 {chronicleList.length > 0 ? chronicleList.length : state.historyLog.length} 笔足迹
                </Text>
              </View>

              {chronicleList.length > 0 ? (
                <View className="mt-3 space-y-2.5">
                  {chronicleList.map((entry, idx) => (
                    <View key={entry.id} className="flex items-stretch gap-2.5">
                      <View className="flex w-4 flex-col items-center pt-1.5">
                        <View className="h-2.5 w-2.5 rounded-full border border-amber-200 bg-amber-400" />
                        {idx < chronicleList.length - 1 ? (
                          <View className="mt-1 w-[1.5px] flex-1 bg-amber-200/25" />
                        ) : null}
                      </View>
                      <View className="flex-1 rounded-xl border border-white/10 bg-white/5 px-3 py-2">
                        <View className="flex items-center justify-between gap-2">
                          <Text className="text-xs font-bold text-amber-200">
                            {entry.semesterLabel} · {entry.location}
                          </Text>
                        </View>
                        <Text className="mt-0.5 block text-xs font-semibold text-white">
                          {entry.title}
                        </Text>
                        {entry.summary && entry.summary !== entry.title ? (
                          <Text className="mt-0.5 block text-xs leading-relaxed text-white/65">
                            {entry.summary}
                          </Text>
                        ) : null}
                      </View>
                    </View>
                  ))}
                </View>
              ) : (
                <View className="mt-2.5 space-y-1.5">
                  {state.historyLog
                    .slice()
                    .reverse()
                    .map((line, i) => (
                      <Text key={`hlog_${i}`} className="block text-xs leading-relaxed text-white/80">
                        • {line}
                      </Text>
                    ))}
                </View>
              )}
            </View>

            {/* 3. 平行人生并排对照 */}
            {origTimeline && latestTimeline && origTimeline.id !== latestTimeline.id ? (
              <View className="rounded-2xl border border-amber-300/40 bg-[#0b1122]/92 p-3.5">
                <View className="flex items-center justify-between">
                  <View className="flex items-center gap-1.5">
                    <GitBranch size={14} color="#fde68a" />
                    <Text className="text-xs font-bold text-amber-200">
                      平行人生对照（共封存 {completedTimelines.length} 条人生）
                    </Text>
                  </View>
                  <Text className="text-xs text-white/50">原人生已永久保留</Text>
                </View>

                <View className="mt-2.5 grid grid-cols-2 gap-2">
                  {[origTimeline, latestTimeline].map((tl, idx) => (
                    <View
                      key={tl.id}
                      className={`rounded-xl border p-2.5 ${
                        idx === 0
                          ? 'border-white/15 bg-white/6'
                          : 'border-amber-300/50 bg-amber-400/10'
                      }`}
                    >
                      <Text
                        className={`block text-xs font-bold ${
                          idx === 0 ? 'text-white/75' : 'text-amber-200'
                        }`}
                      >
                        {tl.branchLabel} · {tl.endingTitle}
                      </Text>
                      <Text className="mt-1 block text-xs text-white/55">毕业走了哪条路</Text>
                      <Text className="block text-xs font-semibold text-white">{tl.careerTitle}</Text>
                      <Text className="mt-1 block text-xs text-white/55">身旁是谁</Text>
                      <Text className="block text-xs font-semibold text-rose-200">{tl.partnerName}</Text>
                    </View>
                  ))}
                </View>

                <View className="mt-2.5 rounded-xl border border-white/10 bg-black/30 p-2.5">
                  <Text className="block text-xs font-semibold text-amber-100/90">谁后来怎样了</Text>
                  <View className="mt-1.5 space-y-1.5">
                    {origTimeline.heroineSummary.map((origH) => {
                      const newH = latestTimeline.heroineSummary.find((h) => h.charId === origH.charId);
                      const changed = newH && newH.outcome !== origH.outcome;
                      return (
                        <View
                          key={origH.charId}
                          className="flex items-center justify-between gap-2 text-xs"
                        >
                          <Text className="w-12 shrink-0 font-bold text-white">{origH.name}</Text>
                          <Text className="flex-1 truncate text-white/65">{origH.badge}</Text>
                          <Text className="text-white/35">→</Text>
                          <Text
                            className={`flex-1 truncate text-right font-semibold ${
                              changed ? 'text-amber-200' : 'text-white/75'
                            }`}
                          >
                            {newH?.badge ?? origH.badge}
                          </Text>
                        </View>
                      );
                    })}
                  </View>
                </View>
              </View>
            ) : null}

            {/* 4. 各自奔赴的夏天 + 因果定位 */}
            <View className="rounded-2xl border border-amber-200/30 bg-[#0b1020]/90 p-3.5">
              <View className="flex items-center justify-between">
                <Text className="block text-xs font-bold text-amber-200">各自奔赴的夏天</Text>
                <Text className="text-xs text-white/50">点击可溯源因果节点</Text>
              </View>
              <View className="mt-2 space-y-2">
                {epilogues.map((ep) => {
                  const badgeCls =
                    ep.outcome === 'partner'
                      ? 'bg-amber-400/30 text-amber-100'
                      : ep.outcome === 'confidante'
                        ? 'bg-emerald-500/25 text-emerald-100'
                        : ep.outcome === 'independent'
                          ? 'bg-sky-500/25 text-sky-100'
                          : 'bg-slate-600/50 text-slate-200';
                  const shortOutcome =
                    ep.outcome === 'partner'
                      ? '唯一挚爱'
                      : ep.outcome === 'confidante'
                        ? '挚友'
                        : ep.outcome === 'independent'
                          ? '各自盛开'
                          : '擦肩遗憾';
                  return (
                    <View
                      key={ep.charId}
                      className="rounded-xl border border-white/12 bg-black/35 p-2.5"
                    >
                      <View className="flex items-start gap-2.5">
                        <View className="h-11 w-11 shrink-0 overflow-hidden rounded-full border border-amber-200/45 bg-[#1a2238]">
                          <Image
                            src={getCharacterAvatarUrl(ep.charId)}
                            mode="aspectFill"
                            lazyLoad
                            className="h-full w-full"
                          />
                        </View>
                        <View className="flex-1">
                          <View className="flex flex-wrap items-center justify-between gap-1.5">
                            <View className="flex items-center gap-1.5">
                              <Text className="text-xs font-bold text-white">{ep.name}</Text>
                              <View className={`rounded-full px-2 py-0.5 ${badgeCls}`}>
                                <Text className="text-xs font-semibold">{ep.badge}</Text>
                              </View>
                            </View>
                          </View>
                          <Text className="mt-0.5 block text-xs font-semibold text-amber-100/90">
                            {ep.headline}
                          </Text>
                          <Text className="mt-0.5 block text-xs leading-relaxed text-white/75">
                            {ep.story}
                          </Text>
                          <View
                            className="mt-2 inline-flex items-center gap-1 rounded-full border border-amber-200/35 bg-amber-400/12 px-2.5 py-1"
                            onClick={(e) => {
                              e.stopPropagation();
                              setActiveCauseReport(getHeroineCauseReport(state, ep.charId));
                            }}
                          >
                            <Compass size={11} color="#fde68a" />
                            <Text className="text-xs font-semibold text-amber-100">
                              为什么{ep.name}最后成了{shortOutcome}？ ›
                            </Text>
                          </View>
                        </View>
                      </View>
                    </View>
                  );
                })}
              </View>
            </View>

            {confidantes.length > 0 ? (
              <View className="rounded-2xl border border-emerald-300/30 bg-[#0b1a18]/90 p-3.5">
                <Text className="block text-xs font-bold text-emerald-200">挚友临别赠言</Text>
                <View className="mt-1.5 space-y-1.5">
                  {confidantes.map((cf) => (
                    <Text key={cf.charId} className="block text-xs leading-relaxed text-white/85">
                      {cf.name}：“{cf.note}”
                    </Text>
                  ))}
                </View>
              </View>
            ) : null}

            <View className="rounded-2xl border border-white/15 bg-[#0b1020]/90 p-3.5">
              <Text className="block text-xs font-bold text-amber-200">
                {state.playerName} · 华清四年档案
              </Text>
              <View className="mt-2 grid grid-cols-3 gap-2">
                {STAT_META.map((s) => (
                  <View key={s.key} className="rounded-lg bg-black/35 px-2 py-1.5 text-center">
                    <Text className="block text-xs text-white/60">{s.name}</Text>
                    <Text className="block text-sm font-bold text-white">{state.stats[s.key]}</Text>
                  </View>
                ))}
              </View>
              <View className="mt-2.5 space-y-1">
                {CHARACTER_REGISTRY.map((c) => {
                  const cs = state.characters[c.id];
                  return (
                    <View key={c.id} className="flex items-center justify-between text-xs">
                      <Text className="text-white/85">{c.name}</Text>
                      <Text className="text-amber-100/90">
                        好感 {cs.affinity} · 信任 {cs.trust} · 信物 {cs.keepsakes.length} 件
                      </Text>
                    </View>
                  );
                })}
              </View>
            </View>

            <View className="rounded-xl border border-indigo-300/35 bg-indigo-500/15 p-3">
              <View className="flex items-center gap-1.5">
                <Briefcase size={13} color="#c7d2fe" />
                <Text className="text-xs font-bold text-indigo-100">毕业档案已封存 · 静候「事业篇」</Text>
              </View>
            </View>

            <View className="flex gap-2.5 pb-1">
              <View
                className="flex flex-1 items-center justify-center gap-1 rounded-xl border border-amber-300/50 bg-amber-400/20 py-3"
                onClick={onOpenTree}
              >
                <GitBranch size={14} color="#fde68a" />
                <Text className="text-xs font-bold text-amber-100">长出新支线</Text>
              </View>
              <View
                className="flex flex-1 items-center justify-center gap-1 rounded-xl bg-amber-400 py-3"
                style={{ background: 'linear-gradient(90deg, #fbbf24 0%, #f59e0b 100%)' }}
                onClick={onStartFresh}
              >
                <RefreshCw size={14} color="#1c1306" />
                <Text className="text-xs font-bold text-[#1c1306]">再走四年</Text>
              </View>
            </View>
          </View>
        </ScrollView>
      </View>

      {activeCauseReport ? (
        <View
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/78 px-4"
          onClick={(e) => {
            e.stopPropagation();
            setActiveCauseReport(null);
          }}
        >
          <View
            className="vn-panel-in w-full rounded-3xl border border-amber-300/55 bg-[#0d1324]/96 p-4 text-white"
            onClick={(e) => e.stopPropagation()}
          >
            <View className="flex items-center justify-between gap-2">
              <View>
                <Text className="block text-xs font-semibold text-amber-200">
                  因果溯源 · {activeCauseReport.name}
                </Text>
                <Text className="mt-0.5 block text-base font-bold text-white">
                  {activeCauseReport.turningLabel}
                </Text>
              </View>
              <View
                className="flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-white/10"
                onClick={() => setActiveCauseReport(null)}
              >
                <X size={15} color="#ffffff" />
              </View>
            </View>

            <View className="mt-3 rounded-2xl border border-white/15 bg-white/6 p-3">
              <Text className="block text-xs leading-relaxed text-white/90">
                {activeCauseReport.reason}
              </Text>
            </View>

            <Text className="mt-3 block text-xs text-white/55">
              原人生会永久保留，你可以从这里长出一条平行支线：
            </Text>

            {(() => {
              const targetSem = activeCauseReport.turningSemester;
              const hasMs = state.treeSnapshots.some(
                (s) =>
                  s.nodeId === `sem_${targetSem}_ms` ||
                  (s.semester === targetSem && s.kind === 'milestone'),
              );
              const choiceSnap = state.treeSnapshots.find(
                (s) =>
                  s.nodeId === `sem_${targetSem}_choice` ||
                  (s.semester === targetSem && s.kind === 'choice'),
              );
              const hasSem = state.treeSnapshots.some(
                (s) =>
                  s.nodeId === `sem_${targetSem}_hub` ||
                  (s.semester === targetSem && (s.kind ?? 'semester') === 'semester'),
              );
              return (
                <View className="mt-2.5 space-y-2">
                  {choiceSnap ? (
                    <View
                      className="flex items-center justify-center gap-1.5 rounded-xl border border-emerald-300/75 bg-emerald-500/25 py-2.5"
                      onClick={() => {
                        setActiveCauseReport(null);
                        onRollback(targetSem, 'choice');
                      }}
                    >
                      <Check size={14} color="#a7f3d0" />
                      <Text className="text-xs font-bold text-emerald-100">
                        只改抉择（保留当时{choiceSnap.challengeSummary ?? '现场结果'}）
                      </Text>
                    </View>
                  ) : null}
                  {hasMs ? (
                    <View
                      className="flex items-center justify-center gap-1.5 rounded-xl bg-amber-400 py-2.5"
                      style={{ background: 'linear-gradient(90deg, #fbbf24 0%, #f59e0b 100%)' }}
                      onClick={() => {
                        setActiveCauseReport(null);
                        onRollback(targetSem, 'milestone');
                      }}
                    >
                      <GitBranch size={14} color="#1c1306" />
                      <Text className="text-xs font-bold text-[#1c1306]">
                        从现场重玩（{SEMESTER_LABELS[targetSem]} 关键节点）
                      </Text>
                    </View>
                  ) : null}
                  {hasSem ? (
                    <View
                      className="flex items-center justify-center gap-1.5 rounded-xl border border-white/25 bg-white/10 py-2.5"
                      onClick={() => {
                        setActiveCauseReport(null);
                        onRollback(targetSem, 'semester');
                      }}
                    >
                      <RotateCcw size={13} color="#e2e8f0" />
                      <Text className="text-xs font-semibold text-white">
                        回到 {SEMESTER_LABELS[targetSem]} 学期初重新准备
                      </Text>
                    </View>
                  ) : null}
                </View>
              );
            })()}
          </View>
        </View>
      ) : null}
    </>
  );
});
