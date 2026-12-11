import { Image, ScrollView, Text, View } from '@/platform/ui';
import {
  ChevronRight,
  GitBranch,
  Lock,
  RotateCcw,
  Sparkles,
  X,
} from 'lucide-react';
import { memo, useState } from 'react';
import { GAME_ASSETS, resolveSceneByKey } from '@/game/assets';
import { ensureHearingState } from '@/game/hearing';
import { EPISODE_META, SEMESTER_LABELS } from '@/game/story';
import type {
  CompletedTimeline,
  SagaState,
  SnapshotNodeKind,
  TreeNodeSnapshot,
} from '@/game/types';

type TreeTab = 'flow' | 'parallels';
type YearFilter = 'all' | 1 | 2 | 3 | 4;

interface FlowNode {
  id: string;
  semester: number;
  kindTag: string;
  title: string;
  subtitle?: string;
  choiceTaken?: string;
  sceneUrl: string;
  tone: 'gold' | 'emerald' | 'sky' | 'slate';
  isCurrent: boolean;
  hasForkStub?: boolean;
  actions: {
    label: string;
    primary?: boolean;
    onTap: () => void;
  }[];
}

function defaultThumbForSemester(semIdx: number): string {
  const map: Record<number, string> = {
    1: GAME_ASSETS.scenes.titleCampus,
    2: GAME_ASSETS.scenes.library,
    3: GAME_ASSETS.scenes.livehouse,
    4: GAME_ASSETS.scenes.ventureBackstage,
    5: GAME_ASSETS.scenes.rooftopNight,
    6: GAME_ASSETS.scenes.rainRehearsal,
    7: GAME_ASSETS.scenes.ventureHall,
    8: GAME_ASSETS.scenes.graduationGate,
  };
  return map[semIdx] ?? GAME_ASSETS.scenes.campusDusk;
}

/**
 * 电影互动剧级「岁月时间树」回溯图谱（React.memo + 缩略图 lazyLoad）：
 * - Tab 1「剧情分支图」：按学年筛选 + 发光时间主干 + 每个节点独立成卡（含实景缩略图、当时抉择、分支岔路标识、一键从现场重玩 / 只改抉择 / 回到当日）
 * - Tab 2「平行人生对照」：原人生与历次支线结局、大一复核分支记录并排对照，直观看到“谁后来怎样了 / 毕业走了哪条路”
 */
export const TimeTreeModal = memo(function TimeTreeModal({
  state,
  completedTimelines,
  onRollbackSnapshot,
  onRollbackNode,
  onRollbackHearing,
  onClose,
}: {
  state: SagaState;
  completedTimelines: CompletedTimeline[];
  onRollbackSnapshot: (snap: TreeNodeSnapshot) => void;
  onRollbackNode: (semester: number, kind: SnapshotNodeKind) => void;
  onRollbackHearing: (target: 'desk' | 'fork' | 'panel') => void;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<TreeTab>('flow');
  const [yearFilter, setYearFilter] = useState<YearFilter>('all');

  const hearingBranches = ensureHearingState(state).branchHistory ?? [];
  const totalParallels = completedTimelines.length + hearingBranches.length;
  const maxReachedSem = Math.max(
    state.semester,
    ...state.treeSnapshots.map((s) => s.semester),
  );

  const visibleSemesters = [1, 2, 3, 4, 5, 6, 7, 8].filter((semIdx) => {
    if (yearFilter !== 'all') {
      const yr = Math.ceil(semIdx / 2);
      if (yr !== yearFilter) return false;
    }
    return semIdx <= maxReachedSem;
  });

  const lockedCount = Math.max(0, 8 - maxReachedSem);

  const buildSemesterNodes = (semIdx: number): FlowNode[] => {
    const semSnaps = state.treeSnapshots.filter((s) => s.semester === semIdx);
    const semSnap = semSnaps.find(
      (s) => s.nodeId === `sem_${semIdx}_hub` || (s.kind ?? 'semester') === 'semester',
    );
    const turnSnaps = semSnaps
      .filter((s) => s.kind === 'turn')
      .sort((a, b) => (a.turnInSemester ?? 0) - (b.turnInSemester ?? 0));
    const msSnap = semSnaps.find(
      (s) => s.nodeId === `sem_${semIdx}_ms` || s.kind === 'milestone',
    );
    const choiceSnap = semSnaps.find(
      (s) => s.nodeId === `sem_${semIdx}_choice` || s.kind === 'choice',
    );
    const hearingDeskSnap = semSnaps.find(
      (s) => s.nodeId === `sem_${semIdx}_hearing_desk` || s.kind === 'hearing_desk',
    );
    const hearingForkSnap = semSnaps.find(
      (s) => s.nodeId === `sem_${semIdx}_hearing_fork` || s.kind === 'hearing_fork',
    );
    const hearingPanelSnap = semSnaps.find(
      (s) => s.nodeId === `sem_${semIdx}_hearing_panel` || s.kind === 'hearing_panel',
    );

    const nodes: FlowNode[] = [];
    const fallbackThumb = defaultThumbForSemester(semIdx);
    const isCurSem = state.semester === semIdx && state.phase !== 'ending';

    // 1. 学期起点节点
    if (semSnap) {
      nodes.push({
        id: semSnap.nodeId ?? `sem_${semIdx}_start`,
        semester: semIdx,
        kindTag: `${SEMESTER_LABELS[semIdx]} · 起点`,
        title: semIdx === 1 ? '踏入华清 · 报到启程' : `${SEMESTER_LABELS[semIdx]}开篇`,
        subtitle: semSnap.highlight,
        sceneUrl: resolveSceneByKey(semSnap.sceneKey) ?? fallbackThumb,
        tone: 'slate',
        isCurrent: isCurSem && state.phase === 'hub' && state.turnInSemester === 1,
        actions: [
          {
            label: '回到本学期起点',
            onTap: () => onRollbackSnapshot(semSnap),
          },
        ],
      });
    }

    // 2. 每日自由行程节点（每一天独立成卡）
    turnSnaps.forEach((ts, idx) => {
      const dayNum = ts.turnInSemester ?? idx + 2;
      nodes.push({
        id: ts.nodeId ?? `turn_${semIdx}_${idx}`,
        semester: semIdx,
        kindTag: `第 ${dayNum} 日`,
        title: ts.highlight,
        choiceTaken: ts.choiceLabel,
        sceneUrl: resolveSceneByKey(ts.sceneKey) ?? fallbackThumb,
        tone: 'sky',
        isCurrent: isCurSem && state.phase === 'hub' && state.turnInSemester === dayNum,
        hasForkStub: true,
        actions: [
          {
            label: `回到第 ${dayNum} 日`,
            onTap: () => onRollbackSnapshot(ts),
          },
        ],
      });
    });

    // 3. 大一下复核会三阶段专属支线节点
    if (hearingDeskSnap) {
      nodes.push({
        id: 'hearing_desk_node',
        semester: semIdx,
        kindTag: '核验现场',
        title: '周五夜自习桌 · 核验原始材料',
        subtitle: hearingDeskSnap.highlight,
        sceneUrl: GAME_ASSETS.scenes.deskEvidence,
        tone: 'slate',
        isCurrent: isCurSem && state.activeNodeId === 'hearing_s1_desk',
        hasForkStub: true,
        actions: [
          {
            label: '回书桌重查材料',
            onTap: () => onRollbackHearing('desk'),
          },
        ],
      });
    }

    if (hearingForkSnap) {
      nodes.push({
        id: 'hearing_fork_node',
        semester: semIdx,
        kindTag: '命运分岔',
        title: '周六清晨分岔口 · 赴约或出庭',
        subtitle: hearingForkSnap.highlight,
        sceneUrl: GAME_ASSETS.scenes.adminHallway,
        tone: 'gold',
        isCurrent: isCurSem && state.activeNodeId === 'hearing_s2_fork',
        hasForkStub: true,
        actions: [
          {
            label: '回分岔口重选去向',
            primary: true,
            onTap: () => onRollbackHearing('fork'),
          },
        ],
      });
    }

    if (hearingPanelSnap) {
      nodes.push({
        id: 'hearing_panel_node',
        semester: semIdx,
        kindTag: '复核举证',
        title: '复核席三轮质询配对',
        subtitle: hearingPanelSnap.highlight,
        sceneUrl: GAME_ASSETS.scenes.reviewRoom,
        tone: 'emerald',
        isCurrent: isCurSem && state.activeNodeId === 'hearing_s3_panel',
        hasForkStub: true,
        actions: [
          {
            label: '重复核席举证',
            primary: true,
            onTap: () => onRollbackHearing('panel'),
          },
        ],
      });
    }

    // 4. 关键高潮节点（统一融合「从现场重玩」与「只改抉择」双入口）
    if (msSnap || choiceSnap) {
      const meta = EPISODE_META[semIdx];
      const baseSnap = choiceSnap ?? msSnap!;
      const actions: FlowNode['actions'] = [];
      if (msSnap) {
        actions.push({
          label: '从现场重玩',
          primary: !choiceSnap,
          onTap: () => onRollbackNode(semIdx, 'milestone'),
        });
      }
      if (choiceSnap) {
        actions.push({
          label: choiceSnap.challengeSummary
            ? `只改抉择（留${choiceSnap.challengeSummary.slice(0, 4)}）`
            : '只改抉择',
          primary: true,
          onTap: () => onRollbackNode(semIdx, 'choice'),
        });
      }
      nodes.push({
        id: `ms_combo_${semIdx}`,
        semester: semIdx,
        kindTag: '关键转折',
        title: meta ? `${meta.title} · 关键现场` : `第${semIdx}学期关键转折`,
        subtitle: choiceSnap?.challengeSummary
          ? `已记录现场结果：${choiceSnap.challengeSummary}`
          : baseSnap.highlight,
        sceneUrl: resolveSceneByKey(baseSnap.sceneKey) ?? fallbackThumb,
        tone: 'gold',
        isCurrent:
          isCurSem &&
          Boolean(state.activeNodeId?.startsWith('ms_sem')) &&
          !hearingDeskSnap,
        hasForkStub: true,
        actions,
      });
    }

    return nodes;
  };

  return (
    <View
      className="fixed inset-0 z-50 flex flex-col justify-end bg-black/82 text-white"
      onClick={onClose}
    >
      <View
        className="vn-panel-in flex h-[90vh] flex-col rounded-t-3xl border-t border-amber-300/45 bg-[#080d1a]/98 pb-5 pt-4"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 顶栏 */}
        <View className="flex items-center justify-between gap-2 px-4">
          <View className="flex items-center gap-2.5">
            <View className="flex h-9 w-9 items-center justify-center rounded-xl border border-amber-300/50 bg-amber-400/18">
              <GitBranch size={18} color="#fde68a" />
            </View>
            <View>
              <View className="flex items-center gap-2">
                <Text className="text-base font-black tracking-wide text-white">岁月时间树</Text>
                <View className="rounded-full border border-amber-300/40 bg-amber-400/15 px-2 py-0.5">
                  <Text className="text-xs font-semibold text-amber-100">
                    第 {state.branchIndex ?? 1} 条支线
                  </Text>
                </View>
              </View>
              <Text className="mt-0.5 block text-xs text-white/55">
                原人生与已解锁结局永久保留，回到任意节点即可长出新支线
              </Text>
            </View>
          </View>
          <View
            className="flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-white/10"
            onClick={onClose}
          >
            <X size={16} color="#ffffff" />
          </View>
        </View>

        {/* 主功能切换：剧情分支图 | 平行人生对照 */}
        <View className="mt-3 flex gap-2 px-4">
          <View
            className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl border py-2 ${
              tab === 'flow'
                ? 'border-amber-300/75 bg-amber-400/20'
                : 'border-white/15 bg-white/5'
            }`}
            onClick={() => setTab('flow')}
          >
            <GitBranch size={13} color={tab === 'flow' ? '#fde68a' : '#94a3b8'} />
            <Text className={`text-xs font-bold ${tab === 'flow' ? 'text-amber-100' : 'text-white/70'}`}>
              剧情分支图（{state.treeSnapshots.length} 节点）
            </Text>
          </View>
          <View
            className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl border py-2 ${
              tab === 'parallels'
                ? 'border-amber-300/75 bg-amber-400/20'
                : 'border-white/15 bg-white/5'
            }`}
            onClick={() => setTab('parallels')}
          >
            <Sparkles size={13} color={tab === 'parallels' ? '#fde68a' : '#94a3b8'} />
            <Text className={`text-xs font-bold ${tab === 'parallels' ? 'text-amber-100' : 'text-white/70'}`}>
              平行人生对照（{totalParallels}）
            </Text>
          </View>
        </View>

        {tab === 'flow' ? (
          <>
            {/* 学年快捷筛选胶囊 */}
            <ScrollView scrollX className="mt-2.5 whitespace-nowrap px-4">
              <View className="inline-flex gap-1.5 pb-1">
                {(
                  [
                    { id: 'all', label: '全部已抵达' },
                    { id: 1, label: '大一' },
                    { id: 2, label: '大二' },
                    { id: 3, label: '大三' },
                    { id: 4, label: '大四' },
                  ] as { id: YearFilter; label: string }[]
                ).map((item) => {
                  const active = yearFilter === item.id;
                  const unlockedYr = item.id === 'all' || (item.id - 1) * 2 + 1 <= maxReachedSem;
                  return (
                    <View
                      key={String(item.id)}
                      className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 ${
                        active
                          ? 'border-amber-300 bg-amber-400/25'
                          : unlockedYr
                            ? 'border-white/18 bg-white/6'
                            : 'border-white/10 bg-white/4 opacity-45'
                      }`}
                      onClick={() => {
                        if (unlockedYr) setYearFilter(item.id);
                      }}
                    >
                      {!unlockedYr ? <Lock size={10} color="#94a3b8" /> : null}
                      <Text className={`text-xs font-semibold ${active ? 'text-amber-100' : 'text-white/80'}`}>
                        {item.label}
                      </Text>
                    </View>
                  );
                })}
              </View>
            </ScrollView>

            {/* 分支图谱主画布 */}
            <ScrollView scrollY className="mt-2 flex-1 px-4">
              <View className="space-y-4 pb-6">
                {visibleSemesters.map((semIdx) => {
                  const meta = EPISODE_META[semIdx];
                  const nodes = buildSemesterNodes(semIdx);
                  const isCurSem = state.semester === semIdx && state.phase !== 'ending';

                  return (
                    <View key={semIdx} className="space-y-2">
                      {/* 章节标题条 */}
                      <View className="flex items-center justify-between rounded-xl border border-white/12 bg-white/6 px-3 py-2">
                        <View className="flex items-center gap-2">
                          <View
                            className={`flex h-5 w-5 items-center justify-center rounded-md ${
                              isCurSem ? 'bg-amber-400' : 'bg-emerald-500/75'
                            }`}
                          >
                            <Text className={`text-xs font-black ${isCurSem ? 'text-[#1c1306]' : 'text-white'}`}>
                              {semIdx}
                            </Text>
                          </View>
                          <Text className="text-xs font-bold text-amber-200">{SEMESTER_LABELS[semIdx]}</Text>
                          <Text className="text-xs font-semibold text-white">{meta?.title ?? ''}</Text>
                        </View>
                        {isCurSem ? (
                          <View className="rounded-full border border-amber-300/60 bg-amber-400/20 px-2 py-0.5">
                            <Text className="text-xs font-bold text-amber-100">进行中</Text>
                          </View>
                        ) : (
                          <Text className="text-xs text-emerald-200/80">已走过</Text>
                        )}
                      </View>

                      {/* 发光时间主干 + 每个节点独立分支卡 */}
                      <View className="space-y-2.5 pl-1">
                        {nodes.length === 0 ? (
                          <View className="rounded-xl border border-white/10 bg-white/4 px-3 py-2.5">
                            <Text className="text-xs text-white/55">
                              本学期刚展开，完成首个行动或关键现场后节点将自动点亮。
                            </Text>
                          </View>
                        ) : (
                          nodes.map((node, nIdx) => {
                            const isLast = nIdx === nodes.length - 1;
                            const cardBorder = node.isCurrent
                              ? 'border-amber-300/85 bg-[#1b1f36]'
                              : node.tone === 'gold'
                                ? 'border-amber-300/45 bg-[#151a2e]'
                                : node.tone === 'emerald'
                                  ? 'border-emerald-300/45 bg-[#0f1f27]'
                                  : 'border-white/16 bg-[#10172a]';
                            const dotBg = node.isCurrent
                              ? 'border-amber-200 bg-amber-400'
                              : node.tone === 'gold'
                                ? 'border-amber-300 bg-amber-500/80'
                                : node.tone === 'emerald'
                                  ? 'border-emerald-300 bg-emerald-500/80'
                                  : 'border-sky-300 bg-sky-500/75';

                            return (
                              <View key={node.id} className="flex items-stretch gap-2.5">
                                {/* 左侧发光时间主干 */}
                                <View className="flex w-5 flex-col items-center pt-3">
                                  <View className={`h-3.5 w-3.5 shrink-0 rounded-full border-2 ${dotBg}`} />
                                  {!isLast ? (
                                    <View className="mt-1 w-[2px] flex-1 rounded-full bg-amber-300/35" />
                                  ) : null}
                                </View>

                                {/* 节点主卡片 + 支线分叉示意 */}
                                <View className="min-w-0 flex-1 space-y-1.5">
                                  <View className={`overflow-hidden rounded-2xl border ${cardBorder}`}>
                                    <View className="flex gap-2.5 p-2.5">
                                      <View className="h-[62px] w-[50px] shrink-0 overflow-hidden rounded-xl border border-white/20 bg-[#080d1a]">
                                        <Image src={node.sceneUrl} mode="aspectFill" lazyLoad className="h-full w-full" />
                                      </View>
                                      <View className="min-w-0 flex-1">
                                        <View className="flex items-center justify-between gap-1.5">
                                          <View className="rounded bg-black/40 px-1.5 py-0.5">
                                            <Text className="text-xs font-bold text-amber-200">{node.kindTag}</Text>
                                          </View>
                                          {node.isCurrent ? (
                                            <Text className="text-xs font-bold text-amber-300">● 当前所在</Text>
                                          ) : null}
                                        </View>
                                        <Text className="mt-1 block truncate text-sm font-bold text-white">
                                          {node.title}
                                        </Text>
                                        {node.choiceTaken ? (
                                          <Text className="mt-0.5 block truncate text-xs text-amber-100/80">
                                            曾选：{node.choiceTaken}
                                          </Text>
                                        ) : node.subtitle ? (
                                          <Text className="mt-0.5 block truncate text-xs text-white/65">
                                            {node.subtitle}
                                          </Text>
                                        ) : null}
                                      </View>
                                    </View>

                                    {/* 回溯操作栏 */}
                                    <View className="flex gap-2 border-t border-white/10 bg-black/28 px-2.5 py-2">
                                      {node.actions.map((act) => (
                                        <View
                                          key={act.label}
                                          className={`flex flex-1 items-center justify-center gap-1 rounded-xl border py-1.5 ${
                                            act.primary
                                              ? 'border-amber-300/75 bg-amber-400/22'
                                              : 'border-white/20 bg-white/8'
                                          }`}
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            act.onTap();
                                          }}
                                        >
                                          <RotateCcw size={11} color="#fde68a" />
                                          <Text className="text-xs font-bold text-amber-100">{act.label}</Text>
                                        </View>
                                      ))}
                                    </View>
                                  </View>

                                  {/* 可视化未探索支线枝杈 */}
                                  {node.hasForkStub ? (
                                    <View className="flex items-center gap-1.5 pl-2">
                                      <View className="h-3 w-4 rounded-bl-lg border-b border-l border-dashed border-white/25" />
                                      <View className="inline-flex items-center gap-1 rounded-full border border-dashed border-white/18 bg-white/4 px-2.5 py-0.5">
                                        <Lock size={10} color="#94a3b8" />
                                        <Text className="text-xs text-white/50">可从此点分叉 · 改选另一条路</Text>
                                      </View>
                                    </View>
                                  ) : null}
                                </View>
                              </View>
                            );
                          })
                        )}
                      </View>
                    </View>
                  );
                })}

                {/* 未抵达后续章节收口提示（不占满整屏） */}
                {lockedCount > 0 && yearFilter === 'all' ? (
                  <View className="flex items-center justify-between rounded-2xl border border-dashed border-white/16 bg-white/4 px-3.5 py-3">
                    <View className="flex items-center gap-2">
                      <Lock size={13} color="#94a3b8" />
                      <Text className="text-xs text-white/55">
                        前方尚有 {lockedCount} 个未抵达学期 · ？？？
                      </Text>
                    </View>
                    <Text className="text-xs text-white/40">随旅程逐章点亮</Text>
                  </View>
                ) : null}
              </View>
            </ScrollView>
          </>
        ) : (
          /* Tab 2：平行人生 & 大一复核分支对照 */
          <ScrollView scrollY className="mt-3 flex-1 px-4">
            <View className="space-y-3 pb-6">
              {completedTimelines.length === 0 && hearingBranches.length === 0 ? (
                <View className="rounded-2xl border border-white/12 bg-white/5 px-4 py-10 text-center">
                  <Text className="block text-sm font-bold text-white/80">尚未记录平行分支对照</Text>
                  <Text className="mt-1.5 block text-xs leading-relaxed text-white/55">
                    走过关键分岔（如大一下复核会）或达成毕业结局后，回溯改选另一条路，这里就会并排列出「谁后来怎样了」与「毕业走了哪条路」。
                  </Text>
                </View>
              ) : null}

              {hearingBranches.length > 0 ? (
                <View className="space-y-2">
                  <Text className="text-xs font-bold text-amber-200">大一下复核会 · 已走分支对照</Text>
                  {hearingBranches.map((br, idx) => (
                    <View
                      key={`${br.branchId}_${idx}`}
                      className="rounded-2xl border border-amber-300/35 bg-[#12192e] p-3"
                    >
                      <View className="flex items-center justify-between gap-2">
                        <Text className="text-sm font-bold text-amber-100">
                          {br.branchLabel} · {br.routeSummary}
                        </Text>
                        <Text className="text-xs text-white/55">
                          携带 {br.verdict.verifiedEvidence.length} 份材料
                        </Text>
                      </View>
                      <Text className="mt-1 block text-xs leading-relaxed text-white/80">
                        改变：{br.verdict.whatChanged}
                      </Text>
                      <Text className="mt-0.5 block text-xs leading-relaxed text-rose-200/80">
                        代价：{br.verdict.costPaid}
                      </Text>
                    </View>
                  ))}
                </View>
              ) : null}

              {completedTimelines.length > 0 ? (
                <View className="space-y-2.5">
                  <Text className="text-xs font-bold text-amber-200">
                    历次毕业平行人生（{completedTimelines.length} 条）
                  </Text>
                  {completedTimelines.map((tl) => (
                    <View
                      key={tl.id}
                      className="rounded-2xl border border-white/18 bg-[#11182c] p-3.5"
                    >
                      <View className="flex items-center justify-between gap-2">
                        <View className="flex items-center gap-1.5">
                          <View className="rounded bg-amber-400/20 px-1.5 py-0.5">
                            <Text className="text-xs font-bold text-amber-200">{tl.branchLabel}</Text>
                          </View>
                          <Text className="text-sm font-bold text-white">{tl.endingTitle}</Text>
                        </View>
                        <Text className="text-xs text-white/55">{tl.playerName}</Text>
                      </View>
                      <Text className="mt-1.5 block text-xs text-amber-100/85">
                        毕业去向：{tl.careerTitle} ｜ 身旁归宿：{tl.partnerName}
                      </Text>
                      <View className="mt-2 flex flex-wrap gap-1.5">
                        {tl.heroineSummary.map((hs) => (
                          <View
                            key={`${tl.id}_${hs.charId}`}
                            className="rounded-lg border border-white/12 bg-black/30 px-2 py-1"
                          >
                            <Text className="text-xs text-white/85">
                              {hs.name} · {hs.badge}
                            </Text>
                          </View>
                        ))}
                      </View>
                    </View>
                  ))}
                </View>
              ) : null}

              <View
                className="flex items-center justify-center gap-1 rounded-xl border border-amber-300/45 bg-amber-400/12 py-2.5"
                onClick={() => setTab('flow')}
              >
                <Text className="text-xs font-bold text-amber-100">切回剧情分支图去改写节点</Text>
                <ChevronRight size={14} color="#fde68a" />
              </View>
            </View>
          </ScrollView>
        )}
      </View>
    </View>
  );
});
