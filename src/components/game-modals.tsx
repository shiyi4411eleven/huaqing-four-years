import { Image, ScrollView, Text, View } from '@/platform/ui';
import {
  ChevronRight,
  Clock,
  GitBranch,
  Heart,
  HelpCircle,
  Home,
  MessageCircle,
  RefreshCw,
  Settings,
  Sparkles,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { memo, useState } from 'react';
import { GAME_ASSETS, getCharacterAvatarUrl, resolveSceneByKey } from '@/game/assets';
import { CHARACTER_REGISTRY } from '@/game/characters';
import { formatArchiveTime } from '@/game/ending-meta';
import { getHangoutPack } from '@/game/hangouts';
import { getMotionModeMeta, type MotionMode } from '@/game/motion';
import type {
  CharacterId,
  SagaState,
  SavedArchiveSlot,
  TreeNodeSnapshot,
} from '@/game/types';

export { TimeTreeModal } from './time-tree-modal';

/** 心形液位好感度指示器：用单颗 ❤ 的充盈高度直观表达好感高低（零数字、支持错窗灰态） */
export const AffinityHeart = memo(function AffinityHeart({
  affinity,
  size = 18,
  missed = false,
}: {
  affinity: number;
  size?: number;
  missed?: boolean;
}) {
  const clamped = Math.max(0, Math.min(100, Math.round(affinity)));
  const fillPct = clamped <= 0 ? 0 : Math.min(100, Math.max(12, Math.round(10 + clamped * 0.9)));
  const fillColor = missed ? '#94a3b8' : clamped >= 75 ? '#f43f5e' : '#fb7185';
  const baseColor = missed ? 'rgba(148,163,184,0.22)' : 'rgba(251,113,133,0.24)';

  return (
    <View
      className="relative inline-flex shrink-0 items-center justify-center overflow-hidden"
      style={{ width: `${size}px`, height: `${size}px` }}
    >
      <Text
        style={{
          fontSize: `${size}px`,
          lineHeight: `${size}px`,
          color: baseColor,
        }}
      >
        ♥
      </Text>
      {fillPct > 0 ? (
        <View
          className="pointer-events-none absolute inset-x-0 bottom-0 overflow-hidden"
          style={{ height: `${fillPct}%` }}
        >
          <View
            className="absolute inset-x-0 bottom-0 flex items-center justify-center"
            style={{ height: `${size}px` }}
          >
            <Text
              style={{
                fontSize: `${size}px`,
                lineHeight: `${size}px`,
                color: fillColor,
              }}
            >
              ♥
            </Text>
          </View>
        </View>
      ) : null}
    </View>
  );
});

/** 1. 华清大学 · 入学手札（纸质折页极简排版，含醒目画质切换提示与一键跳转设置） */
export const GuideModal = memo(function GuideModal({
  motionMode = 'full',
  onEnsureBgm,
  onOpenSettings,
  onClose,
}: {
  motionMode?: MotionMode;
  onEnsureBgm: () => void;
  onOpenSettings?: () => void;
  onClose: () => void;
}) {
  const motionMeta = getMotionModeMeta(motionMode);

  return (
    <View
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/78 px-4"
      onClick={(e) => {
        e.stopPropagation();
        onEnsureBgm();
      }}
    >
      <View
        className="vn-panel-in flex max-h-[84vh] w-full flex-col overflow-hidden rounded-[22px] border border-amber-200/25 bg-[#0a0e1b] text-white"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 顶部实景留白折页头图（无廉价英文标语与厚重花框） */}
        <View className="relative h-[132px] w-full shrink-0 overflow-hidden">
          <Image src={GAME_ASSETS.scenes.titleCampus} mode="aspectFill" className="h-full w-full" />
          <View
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(180deg, rgba(10,14,27,0.28) 0%, rgba(10,14,27,0.45) 50%, rgba(10,14,27,1) 100%)',
            }}
          />
          <View
            className="absolute right-3.5 top-3.5 flex h-8 w-8 items-center justify-center rounded-full border border-white/22 bg-black/45"
            onClick={(e) => {
              e.stopPropagation();
              onClose();
            }}
          >
            <X size={15} color="#ffffff" />
          </View>
          <View className="absolute inset-x-6 bottom-3">
            <View className="flex items-center gap-2">
              <View className="h-[1px] w-5 bg-amber-300/75" />
              <Text className="text-xs tracking-[0.22em] text-amber-200/90">华清大学</Text>
            </View>
            <Text className="mt-1 block text-2xl font-bold tracking-[0.12em] text-white">
              入学手札
            </Text>
          </View>
        </View>

        {/* 正文：纸质折页留白 + 细金线分隔 + 清晰汉字序目 */}
        <ScrollView scrollY className="max-h-[54vh] px-6 pt-2">
          <View className="pb-5">
            {/* 壹 · 行程与节奏 */}
            <View className="py-3.5">
              <View className="flex items-baseline gap-2.5">
                <Text className="text-xs font-semibold tracking-widest text-amber-300/90">壹</Text>
                <Text className="text-sm font-bold tracking-wider text-white">四年行程与善后</Text>
              </View>
              <Text className="mt-2 block text-xs leading-[1.85] text-white/78">
                从九月南校门入住梧桐 0 号楼 404 起，四学年共八个学期。每学期包含自由行动、关键风波与事后善后——你可以钻研学业、打工创业、经营社团与友谊，也可以留出善后时间修复误会或追查线索。精力透支与期末挂科都会留下真实代价。
              </Text>
            </View>

            <View className="h-[1px] w-full bg-amber-200/14" />

            {/* 贰 · 画质与动效提醒（用户重点要求的显式提醒 + 直达入口） */}
            <View className="py-3.5">
              <View className="flex items-center justify-between gap-2">
                <View className="flex items-baseline gap-2.5">
                  <Text className="text-xs font-semibold tracking-widest text-amber-300/90">贰</Text>
                  <Text className="text-sm font-bold tracking-wider text-white">画面动效与画质切换</Text>
                </View>
                <Text className="text-xs text-amber-200/90">当前：{motionMeta.badge}</Text>
              </View>
              <Text className="mt-2 block text-xs leading-[1.85] text-white/78">
                游戏提供「完整电影 / 轻量流畅 / 省电静态」三档画面表现。若手机偏向流畅省电，或想体验完整运镜与落叶光影，随时可点右上角「⚙ 设置」即时切换，切换时背后画面会立刻生效。
              </Text>
              {onOpenSettings ? (
                <View
                  className="mt-2.5 inline-flex items-center gap-1 border-b border-amber-300/55 pb-0.5"
                  onClick={(e) => {
                    e.stopPropagation();
                    onEnsureBgm();
                    onOpenSettings();
                  }}
                >
                  <Settings size={12} color="#fde68a" />
                  <Text className="text-xs font-semibold tracking-wide text-amber-200">
                    现在前往设置调整画质与音乐
                  </Text>
                  <ChevronRight size={12} color="#fde68a" />
                </View>
              ) : null}
            </View>

            <View className="h-[1px] w-full bg-amber-200/14" />

            {/* 叁 · 地标、偶遇与线索 */}
            <View className="py-3.5">
              <View className="flex items-baseline gap-2.5">
                <Text className="text-xs font-semibold tracking-widest text-amber-300/90">叁</Text>
                <Text className="text-sm font-bold tracking-wider text-white">地标探索、偶遇与现场核验</Text>
              </View>
              <Text className="mt-2 block text-xs leading-[1.85] text-white/78">
                前往校园六大地标会消耗行动日，同一地标多次造访会触发不同实景与际遇；右上角「偶遇」与「手机」不耗日程，随时可约人闲聊或回复消息。遇到关键风波时，请留意现场物件、时间安排与材料边界。
              </Text>
            </View>

            <View className="h-[1px] w-full bg-amber-200/14" />

            {/* 肆 · 回看、时间树与档案 */}
            <View className="py-3.5">
              <View className="flex items-baseline gap-2.5">
                <Text className="text-xs font-semibold tracking-widest text-amber-300/90">肆</Text>
                <Text className="text-sm font-bold tracking-wider text-white">回看、时间树与多轨结局</Text>
              </View>
              <Text className="mt-2 block text-xs leading-[1.85] text-white/78">
                轻点屏幕任意处推进对白，读快了可随时点「上一句」或「记录」回看。打开「时间树」可回到任一节点重走支线而不覆盖原结局；毕业时将独立结算人生典藏海报、职业去向、人物终态与暗线追踪，海报支持点击全屏保存相册。
              </Text>
            </View>
          </View>
        </ScrollView>

        <View className="border-t border-white/10 px-6 pb-5 pt-3">
          <View
            className="flex items-center justify-center gap-1.5 rounded-xl bg-amber-300 py-3"
            style={{ background: 'linear-gradient(90deg, #fde68a 0%, #f59e0b 100%)' }}
            onClick={(e) => {
              e.stopPropagation();
              onEnsureBgm();
              onClose();
            }}
          >
            <Text className="text-sm font-bold tracking-[0.14em] text-[#1c1306]">
              合上手札 · 踏入华清
            </Text>
            <ChevronRight size={15} color="#1c1306" />
          </View>
        </View>
      </View>
    </View>
  );
});

/** 2. 多存档 × 任意时刻继续旅程选择器（支持删除单条存档 + 删除前二次确认） */
export const ArchivesModal = memo(function ArchivesModal({
  savedArchives,
  expandedArchiveRunId,
  onToggleExpand,
  onResumeLatest,
  onJumpCheckpoint,
  onDeleteArchive,
  onClose,
}: {
  savedArchives: SavedArchiveSlot[];
  expandedArchiveRunId: string | null;
  onToggleExpand: (runId: string) => void;
  onResumeLatest: (slot: SavedArchiveSlot) => void;
  onJumpCheckpoint: (snap: TreeNodeSnapshot, sourceSnapshots: TreeNodeSnapshot[]) => void;
  onDeleteArchive: (runId: string) => void;
  onClose: () => void;
}) {
  const [confirmDeleteSlot, setConfirmDeleteSlot] = useState<SavedArchiveSlot | null>(null);

  return (
    <View
      className="fixed inset-0 z-50 flex flex-col justify-end bg-black/80"
      onClick={onClose}
    >
      <View
        className="vn-panel-in flex max-h-[86vh] flex-col rounded-t-3xl border-t border-amber-200/35 bg-[#0c1222]/98 px-4 pb-6 pt-4 text-white"
        onClick={(e) => e.stopPropagation()}
      >
        <View className="flex items-center justify-between">
          <View className="flex items-center gap-2">
            <Clock size={18} color="#fde68a" />
            <View>
              <Text className="block text-base font-bold text-white">继续旅程 · 档案管理</Text>
              <Text className="block text-xs text-white/55">
                可续写任意一段存档、切入历史时刻，或清理不需要的旧档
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

        <ScrollView scrollY className="mt-3 max-h-[66vh]">
          {savedArchives.length === 0 ? (
            <View className="rounded-2xl border border-white/12 bg-white/5 py-10 text-center">
              <Text className="block text-sm font-semibold text-white/75">暂无已保存的华清旅程</Text>
              <Text className="mt-1 block text-xs text-white/50">
                点击「踏入华清 · 开启四年」后，每一步都会自动为你存档
              </Text>
            </View>
          ) : (
            <View className="space-y-3 pb-4">
              {savedArchives.map((slot, slotIdx) => {
                const thumb = resolveSceneByKey(slot.latestSceneKey) ?? GAME_ASSETS.scenes.campusDusk;
                const isExpanded = expandedArchiveRunId === slot.runId;
                const checkpoints = slot.checkpoints ?? [];
                return (
                  <View
                    key={slot.runId}
                    className={`overflow-hidden rounded-2xl border ${
                      slotIdx === 0
                        ? 'border-amber-300/55 bg-amber-400/10'
                        : 'border-white/16 bg-white/6'
                    }`}
                  >
                    <View className="flex gap-3 p-3">
                      <View className="h-[74px] w-[58px] shrink-0 overflow-hidden rounded-xl border border-white/20 bg-[#141c33]">
                        <Image src={thumb} mode="aspectFill" lazyLoad className="h-full w-full" />
                      </View>
                      <View className="min-w-0 flex-1">
                        <View className="flex items-center justify-between gap-2">
                          <View className="flex items-center gap-1.5">
                            <Text className="text-sm font-bold text-white">{slot.playerName}</Text>
                            <View className="rounded-full border border-amber-300/45 bg-amber-400/20 px-2 py-0.5">
                              <Text className="text-xs font-semibold text-amber-100">
                                {slot.semesterLabel}
                              </Text>
                            </View>
                          </View>
                          <Text className="shrink-0 text-xs text-white/50">
                            {formatArchiveTime(slot.updatedAt)}
                          </Text>
                        </View>
                        <Text className="mt-1 block truncate text-xs text-white/85">
                          {slot.latestHighlight}
                        </Text>
                        <View className="mt-2 flex flex-wrap items-center gap-2">
                          <View
                            className="inline-flex items-center gap-1 rounded-lg bg-amber-400 px-3 py-1.5"
                            style={{ background: 'linear-gradient(90deg, #fde68a 0%, #f59e0b 100%)' }}
                            onClick={() => onResumeLatest(slot)}
                          >
                            <Text className="text-xs font-bold text-[#1c1306]">续写最新</Text>
                            <ChevronRight size={12} color="#1c1306" />
                          </View>
                          {checkpoints.length > 0 ? (
                            <View
                              className="inline-flex items-center gap-1 rounded-lg border border-white/20 bg-white/10 px-2.5 py-1.5"
                              onClick={() => onToggleExpand(slot.runId)}
                            >
                              <GitBranch size={11} color="#fde68a" />
                              <Text className="text-xs font-semibold text-amber-100">
                                {isExpanded ? '收起时刻' : `任意时刻 (${checkpoints.length})`}
                              </Text>
                            </View>
                          ) : null}
                          <View
                            className="ml-auto inline-flex items-center gap-1 rounded-lg border border-rose-300/35 bg-rose-500/15 px-2.5 py-1.5"
                            onClick={(e) => {
                              e.stopPropagation();
                              setConfirmDeleteSlot(slot);
                            }}
                          >
                            <Trash2 size={11} color="#fda4af" />
                            <Text className="text-xs font-medium text-rose-200">删除</Text>
                          </View>
                        </View>
                      </View>
                    </View>

                    {isExpanded && checkpoints.length > 0 ? (
                      <View className="border-t border-white/12 bg-black/30 px-3 py-2.5">
                        <Text className="mb-2 block text-xs font-semibold text-amber-200/90">
                          轻点以下任意历史时刻，直接从那一刻继续：
                        </Text>
                        <View className="space-y-1.5">
                          {checkpoints
                            .slice()
                            .reverse()
                            .map((snap, idx) => {
                              const snapThumb =
                                resolveSceneByKey(snap.sceneKey) ?? GAME_ASSETS.scenes.campusDusk;
                              const kindTag =
                                snap.kind === 'turn'
                                  ? `第 ${snap.turnInSemester ?? 1} 日`
                                  : snap.kind === 'choice'
                                    ? '只改抉择'
                                    : snap.kind === 'milestone'
                                      ? '关键节点'
                                      : snap.kind === 'hearing_desk'
                                        ? '周五夜书桌'
                                        : snap.kind === 'hearing_fork'
                                          ? '周六分岔口'
                                          : snap.kind === 'hearing_panel'
                                            ? '复核席'
                                            : '学期初';
                              return (
                                <View
                                  key={`${slot.runId}_${snap.nodeId ?? idx}`}
                                  className="flex items-center gap-2.5 rounded-xl border border-white/12 bg-white/6 px-2.5 py-2"
                                  onClick={() => onJumpCheckpoint(snap, checkpoints)}
                                >
                                  <View className="h-9 w-9 shrink-0 overflow-hidden rounded-lg border border-white/15 bg-[#141c33]">
                                    <Image
                                      src={snapThumb}
                                      mode="aspectFill"
                                      lazyLoad
                                      className="h-full w-full"
                                    />
                                  </View>
                                  <View className="min-w-0 flex-1">
                                    <View className="flex items-center gap-1.5">
                                      <Text className="text-xs font-bold text-amber-200">
                                        {snap.semesterLabel}
                                      </Text>
                                      <View className="rounded bg-white/12 px-1.5 py-0.5">
                                        <Text className="text-xs text-white/85">{kindTag}</Text>
                                      </View>
                                    </View>
                                    <Text className="mt-0.5 block truncate text-xs text-white/75">
                                      {snap.highlight}
                                    </Text>
                                  </View>
                                  <ChevronRight size={14} color="#fde68a" />
                                </View>
                              );
                            })}
                        </View>
                      </View>
                    ) : null}
                  </View>
                );
              })}
            </View>
          )}
        </ScrollView>
      </View>

      {/* 删除存档二次确认弹窗 */}
      {confirmDeleteSlot ? (
        <View
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/75 px-6"
          onClick={(e) => {
            e.stopPropagation();
            setConfirmDeleteSlot(null);
          }}
        >
          <View
            className="vn-panel-in w-full max-w-[320px] rounded-2xl border border-white/18 bg-[#0d1324] p-5 text-white"
            onClick={(e) => e.stopPropagation()}
          >
            <Text className="block text-base font-bold tracking-wide text-white">
              确认删除这段存档？
            </Text>
            <Text className="mt-2 block text-xs leading-relaxed text-white/75">
              即将删除「{confirmDeleteSlot.playerName} · {confirmDeleteSlot.semesterLabel}」及其历史时刻记录，删除后无法恢复。已解锁的全局角色档案与结局录不会受影响。
            </Text>
            <View className="mt-5 flex gap-2.5">
              <View
                className="flex-1 rounded-xl border border-white/20 bg-white/8 py-2.5 text-center"
                onClick={() => setConfirmDeleteSlot(null)}
              >
                <Text className="text-xs font-semibold text-white/85">先留着</Text>
              </View>
              <View
                className="flex-1 rounded-xl border border-rose-300/50 bg-rose-500/85 py-2.5 text-center"
                onClick={() => {
                  const targetId = confirmDeleteSlot.runId;
                  setConfirmDeleteSlot(null);
                  onDeleteArchive(targetId);
                }}
              >
                <Text className="text-xs font-bold text-white">确认删除</Text>
              </View>
            </View>
          </View>
        </View>
      ) : null}
    </View>
  );
});

/** 2.5 校园偶遇浮层页（由顶部「偶遇」小按钮打开，闲聊赠礼不耗日程，无红点干扰） */
export const EncountersModal = memo(function EncountersModal({
  state,
  onSelectHeroine,
  onClose,
}: {
  state: SagaState;
  onSelectHeroine: (charId: CharacterId) => void;
  onClose: () => void;
}) {
  const unlockedList = CHARACTER_REGISTRY.filter((c) => state.characters[c.id]?.unlocked);

  return (
    <View
      className="fixed inset-0 z-50 flex flex-col justify-end bg-black/72"
      onClick={(e) => {
        e.stopPropagation();
        onClose();
      }}
    >
      <View
        className="vn-panel-in flex max-h-[80vh] flex-col rounded-t-3xl border-t border-white/20 bg-[#101628]/96 px-4 pb-6 pt-4 text-white"
        onClick={(e) => e.stopPropagation()}
      >
        <View className="flex items-center justify-between">
          <View>
            <View className="flex items-center gap-2">
              <MessageCircle size={17} color="#fde68a" />
              <Text className="text-base font-bold text-white">校园偶遇</Text>
            </View>
            <Text className="mt-0.5 block text-xs text-white/55">闲聊赠礼 · 不消耗行动日</Text>
          </View>
          <View
            className="flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-white/10"
            onClick={onClose}
          >
            <X size={16} color="#ffffff" />
          </View>
        </View>

        <ScrollView scrollY className="mt-3 max-h-[58vh]">
          {unlockedList.length === 0 ? (
            <View className="rounded-2xl border border-white/12 bg-white/5 px-4 py-10 text-center">
              <Text className="block text-sm text-white/70">尚未结识可偶遇的校园好友</Text>
              <Text className="mt-1 block text-xs text-white/45">
                先去校园地标走走，认识之后就能随时约在这里闲聊。
              </Text>
            </View>
          ) : (
            <View className="space-y-2.5 pb-4">
              {unlockedList.map((c) => {
                const cs = state.characters[c.id];
                const missed = cs.windowStatus === 'missed' || cs.alienated;
                const pack = getHangoutPack(c.id);
                const mood = missed
                  ? '普通校友'
                  : pack.moodLines[state.semester % pack.moodLines.length];

                return (
                  <View
                    key={c.id}
                    className={`flex items-center gap-3 rounded-2xl border p-3 ${
                      missed
                        ? 'border-white/12 bg-white/4 opacity-75'
                        : 'border-white/18 bg-[#151e36]/92'
                    }`}
                    onClick={() => onSelectHeroine(c.id)}
                  >
                    <View className="h-12 w-12 shrink-0 overflow-hidden rounded-full border border-amber-200/45 bg-[#1e293b]">
                      <Image
                        src={getCharacterAvatarUrl(c.id)}
                        mode="aspectFill"
                        lazyLoad
                        className="h-full w-full"
                      />
                    </View>
                    <View className="min-w-0 flex-1">
                      <View className="flex items-center gap-2">
                        <Text className="text-sm font-bold text-white">{c.name}</Text>
                        <AffinityHeart affinity={cs.affinity} size={18} missed={missed} />
                      </View>
                      <Text className="mt-0.5 block truncate text-xs text-white/55">{c.dept}</Text>
                      <Text className="mt-0.5 block truncate text-xs text-amber-100/80">{mood}</Text>
                    </View>
                    <ChevronRight size={16} color="#fde68a" />
                  </View>
                );
              })}
            </View>
          )}
        </ScrollView>
      </View>
    </View>
  );
});

/** 3. 统一设置抽屉（音乐 / 三档画质动效 / 入学手札 / 历史存档 / 返回主页 / 重新开始） */
export const SettingsModal = memo(function SettingsModal({
  viewMode,
  bgmMuted,
  bgmPlaying,
  bgmTrackTitle,
  bgmTrackMood,
  motionMode,
  savedArchiveCount,
  confirmRestart,
  onToggleBgm,
  onCycleMotionMode,
  onSelectMotionMode,
  onOpenGuide,
  onOpenArchives,
  onReturnTitle,
  onSetConfirmRestart,
  onConfirmRestart,
  onClose,
}: {
  viewMode: 'title' | 'play';
  bgmMuted: boolean;
  bgmPlaying: boolean;
  bgmTrackTitle: string;
  bgmTrackMood: string;
  motionMode: MotionMode;
  savedArchiveCount: number;
  confirmRestart: boolean;
  onToggleBgm: () => void;
  onCycleMotionMode: () => void;
  onSelectMotionMode?: (mode: MotionMode) => void;
  onOpenGuide: () => void;
  onOpenArchives: () => void;
  onReturnTitle: () => void;
  onSetConfirmRestart: (v: boolean) => void;
  onConfirmRestart: () => void;
  onClose: () => void;
}) {
  const motionMeta = getMotionModeMeta(motionMode);
  const motionIconColor =
    motionMeta.tone === 'emerald'
      ? '#6ee7b7'
      : motionMeta.tone === 'sky'
        ? '#7dd3fc'
        : '#fde68a';
  const selectMotion = (target: MotionMode) => {
    if (onSelectMotionMode) {
      onSelectMotionMode(target);
    } else if (target !== motionMode) {
      onCycleMotionMode();
    }
  };

  return (
    <View
      className="fixed inset-0 z-50 flex flex-col justify-end bg-black/52"
      onClick={(e) => {
        e.stopPropagation();
        onClose();
      }}
    >
      <View
        className="vn-panel-in max-h-[88dvh] overflow-y-auto rounded-t-3xl border-t border-amber-200/35 bg-[#0d1324]/96 px-4 pb-7 pt-4 text-white"
        onClick={(e) => e.stopPropagation()}
      >
        <View className="flex items-center justify-between">
          <View className="flex items-center gap-2">
            <Settings size={17} color="#fde68a" />
            <Text className="text-base font-bold text-white">游戏设置</Text>
          </View>
          <View
            className="flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-white/10"
            onClick={onClose}
          >
            <X size={16} color="#ffffff" />
          </View>
        </View>

        <View className="mt-4 space-y-2.5">
          <View
            className="flex items-center justify-between rounded-2xl border border-white/15 bg-white/8 px-4 py-3.5"
            onClick={onToggleBgm}
          >
            <View className="flex items-center gap-2.5">
              {bgmMuted ? <VolumeX size={18} color="#94a3b8" /> : <Volume2 size={18} color="#fde68a" />}
              <View>
                <Text className="block text-sm font-bold text-white">场景配乐（5 首原声）</Text>
                <Text className="block text-xs text-white/60">
                  {bgmMuted
                    ? '已静音（点击恢复播放）'
                    : bgmPlaying
                      ? `${bgmTrackTitle} · ${bgmTrackMood}（随场景自动换曲）`
                      : `${bgmTrackTitle} · 准备就绪`}
                </Text>
              </View>
            </View>
            <View
              className={`rounded-full border px-3 py-1 ${
                bgmMuted ? 'border-white/20 bg-white/10' : 'border-amber-300/70 bg-amber-400/25'
              }`}
            >
              <Text className={`text-xs font-bold ${bgmMuted ? 'text-white/70' : 'text-amber-100'}`}>
                {bgmMuted ? '已关' : '已开'}
              </Text>
            </View>
          </View>

          <View className="rounded-2xl border border-white/15 bg-white/8 px-4 py-3">
            <View className="flex items-center gap-2">
              <Sparkles size={16} color={motionIconColor} />
              <Text className="text-sm font-bold text-white">画面动效档位</Text>
            </View>
            <Text className="mt-1 block text-xs text-white/65">{motionMeta.desc}</Text>
            <View className="mt-2.5 grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: 'full', label: '完整电影', activeCls: 'border-amber-300/80 bg-amber-400/28 text-amber-100' },
                  { id: 'lite', label: '轻量流畅', activeCls: 'border-sky-300/80 bg-sky-500/28 text-sky-100' },
                  { id: 'static', label: '省电静态', activeCls: 'border-emerald-300/80 bg-emerald-500/28 text-emerald-100' },
                ] as const
              ).map((item) => {
                const active = motionMode === item.id;
                return (
                  <View
                    key={item.id}
                    className={`flex items-center justify-center rounded-xl border py-2 ${
                      active ? item.activeCls : 'border-white/15 bg-black/30 text-white/65'
                    }`}
                    onClick={() => selectMotion(item.id)}
                  >
                    <Text className="text-xs font-bold">{item.label}</Text>
                  </View>
                );
              })}
            </View>
          </View>

          <View
            className="flex items-center justify-between rounded-2xl border border-white/15 bg-white/8 px-4 py-3.5"
            onClick={onOpenGuide}
          >
            <View className="flex items-center gap-2.5">
              <HelpCircle size={18} color="#fde68a" />
              <View>
                <Text className="block text-sm font-bold text-white">游戏介绍与规则</Text>
                <Text className="block text-xs text-white/60">随时重温《华清入学手札》与操作说明</Text>
              </View>
            </View>
            <ChevronRight size={16} color="#fde68a" />
          </View>

          {savedArchiveCount > 0 ? (
            <View
              className="flex items-center justify-between rounded-2xl border border-white/15 bg-white/8 px-4 py-3.5"
              onClick={onOpenArchives}
            >
              <View className="flex items-center gap-2.5">
                <Clock size={18} color="#fde68a" />
                <View>
                  <Text className="block text-sm font-bold text-white">存档与任意时刻</Text>
                  <Text className="block text-xs text-white/60">
                    共保存 {savedArchiveCount} 段旅程，可切入任意历史节点
                  </Text>
                </View>
              </View>
              <ChevronRight size={16} color="#fde68a" />
            </View>
          ) : null}

          {viewMode === 'play' ? (
            <View
              className="flex items-center justify-between rounded-2xl border border-amber-200/35 bg-amber-400/12 px-4 py-3.5"
              onClick={onReturnTitle}
            >
              <View className="flex items-center gap-2.5">
                <Home size={18} color="#fde68a" />
                <View>
                  <Text className="block text-sm font-bold text-amber-100">返回标题主页</Text>
                  <Text className="block text-xs text-white/65">进度自动保存，随时可点「继续旅程」</Text>
                </View>
              </View>
              <ChevronRight size={16} color="#fde68a" />
            </View>
          ) : null}

          {viewMode === 'play' ? (
            confirmRestart ? (
              <View className="rounded-2xl border border-rose-300/55 bg-rose-500/20 p-3.5">
                <Text className="block text-xs font-bold text-rose-100">
                  确定要开启全新的一段华清四年吗？（历史存档与结局录均会永久保留）
                </Text>
                <View className="mt-2.5 flex gap-2">
                  <View
                    className="flex flex-1 items-center justify-center rounded-xl border border-white/25 bg-white/10 py-2"
                    onClick={() => onSetConfirmRestart(false)}
                  >
                    <Text className="text-xs font-semibold text-white">先不了</Text>
                  </View>
                  <View
                    className="flex flex-1 items-center justify-center rounded-xl bg-rose-500 py-2"
                    onClick={onConfirmRestart}
                  >
                    <Text className="text-xs font-bold text-white">确认重开</Text>
                  </View>
                </View>
              </View>
            ) : (
              <View
                className="flex items-center justify-between rounded-2xl border border-white/12 bg-white/5 px-4 py-3"
                onClick={() => onSetConfirmRestart(true)}
              >
                <View className="flex items-center gap-2.5">
                  <RefreshCw size={16} color="#cbd5e1" />
                  <Text className="text-sm font-semibold text-white/80">重新开启四年</Text>
                </View>
                <ChevronRight size={15} color="#94a3b8" />
              </View>
            )
          ) : null}

          <View className="pt-1">
            <View
              className="flex cursor-pointer items-center justify-between rounded-2xl border border-violet-300/30 bg-violet-500/12 px-4 py-3"
              onClick={() => {
                if (typeof window !== 'undefined') {
                  window.open('https://ifdian.net/a/shiyi4411eleven', '_blank', 'noopener,noreferrer');
                }
              }}
            >
              <View className="flex items-center gap-2.5">
                <Heart size={16} color="#c4b5fd" />
                <View>
                  <Text className="block text-sm font-bold text-violet-100">支持作者 · 爱发电</Text>
                  <Text className="block text-xs text-white/60">永久免费开源 · 欢迎自愿请拾一喝罐橘子汽水</Text>
                </View>
              </View>
              <ChevronRight size={15} color="#c4b5fd" />
            </View>
            <View className="mt-2.5 flex items-center justify-between px-1 text-[11px] text-white/45">
              <Text>原创非商业开源 · 拾一</Text>
              <Text
                className="cursor-pointer underline decoration-white/25 underline-offset-2"
                onClick={() => {
                  if (typeof window !== 'undefined') {
                    window.open('https://github.com/shiyi4411eleven/huaqing-four-years', '_blank', 'noopener,noreferrer');
                  }
                }}
              >
                GitHub 开源仓库
              </Text>
            </View>
          </View>
        </View>
      </View>
    </View>
  );
});
