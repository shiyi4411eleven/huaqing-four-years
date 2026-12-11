import { Image, ScrollView, Text, View } from '@/platform/ui';
import { Award, ChevronLeft, Copy, Download, Lock, Sparkles, X } from 'lucide-react';
import { memo, useState } from 'react';
import { getEndingPosterUrl } from '@/game/assets';
import { ENDING_CARD_META } from '@/game/ending-meta';
import { ENDINGS_MAP } from '@/game/story';
import { CHAPTER_REGISTRY, type CompletedTimeline, type EndingId } from '@/game/types';

const ALL_ENDINGS_LIST = Object.values(ENDINGS_MAP);

export interface CollectorEndingCardOpts {
  careerTitle?: string;
  careerBadge?: string;
  partnerName?: string;
  partnerSub?: string;
  epilogueOverride?: string;
  branchLabel?: string;
  playerName?: string;
  galleryIds?: EndingId[];
}

/**
 * 极简典藏结局海报 + 独立结局小结（React.memo）
 */
export const CollectorEndingCard = memo(function CollectorEndingCard({
  endingId,
  opts,
  savingPoster,
  canCopyCurrent,
  onPreviewPoster,
  onSavePoster,
  onCopyEnding,
}: {
  endingId: EndingId;
  opts?: CollectorEndingCardOpts;
  savingPoster: boolean;
  canCopyCurrent?: boolean;
  onPreviewPoster: (endingId: EndingId, galleryIds?: EndingId[]) => void;
  onSavePoster: (endingId: EndingId) => void;
  onCopyEnding?: () => void;
}) {
  const def = ENDINGS_MAP[endingId];
  const meta = ENDING_CARD_META[endingId];
  const posterUrl = getEndingPosterUrl(endingId);

  return (
    <View className="space-y-3">
      {/* 1. 纯净极简典藏海报本体（点一下即刻全屏看大图） */}
      <View
        className="overflow-hidden rounded-2xl border border-white/18 bg-[#0b101e]"
        onClick={(e) => {
          e.stopPropagation();
          onPreviewPoster(endingId, opts?.galleryIds);
        }}
      >
        <Image src={posterUrl} mode="widthFix" className="block w-full" />
      </View>

      {/* 海报操作行（不在海报画面上） */}
      <View className="flex items-center gap-2">
        <View
          className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-white/20 bg-white/8 py-2.5"
          onClick={(e) => {
            e.stopPropagation();
            onPreviewPoster(endingId, opts?.galleryIds);
          }}
        >
          <Sparkles size={13} color="#fde68a" />
          <Text className="text-xs font-semibold text-white/90">点海报全屏查看大图</Text>
        </View>
        <View
          className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2.5 ${
            savingPoster ? 'bg-amber-400/55 opacity-75' : 'bg-amber-400'
          }`}
          style={{
            background: savingPoster
              ? 'rgba(245, 158, 11, 0.55)'
              : 'linear-gradient(90deg, #fde68a 0%, #f59e0b 100%)',
          }}
          onClick={(e) => {
            e.stopPropagation();
            onSavePoster(endingId);
          }}
        >
          <Download size={14} color="#1c1306" />
          <Text className="text-xs font-black tracking-wide text-[#1c1306]">
            {savingPoster ? '正在保存…' : '保存到相册'}
          </Text>
        </View>
        {canCopyCurrent && onCopyEnding ? (
          <View
            className="inline-flex items-center justify-center rounded-xl border border-white/20 bg-white/8 px-3 py-2.5"
            onClick={(e) => {
              e.stopPropagation();
              onCopyEnding();
            }}
          >
            <Copy size={13} color="#fde68a" />
          </View>
        ) : null}
      </View>

      {/* 2. 结局总结卡片（严格位于海报下方，不在海报上） */}
      <View className="rounded-2xl border border-white/15 bg-[#0b1022]/92 p-3.5">
        <View className="flex items-center justify-between gap-2">
          <Text className="text-sm font-bold text-white">
            {meta.serial} · {def.title}
          </Text>
          {opts?.branchLabel ? (
            <Text className="text-xs text-amber-200/80">{opts.branchLabel}</Text>
          ) : null}
        </View>

        {opts?.careerTitle || opts?.partnerName ? (
          <View className="mt-2.5 grid grid-cols-2 gap-2">
            <View className="rounded-xl border border-white/12 bg-white/5 p-2.5">
              <Text className="block text-xs text-white/50">
                毕业去向{opts?.careerBadge ? ` · ${opts.careerBadge}` : ''}
              </Text>
              <Text className="mt-0.5 block text-xs font-bold leading-snug text-amber-100">
                {opts?.careerTitle ?? '华清毕业生'}
              </Text>
            </View>
            <View className="rounded-xl border border-white/12 bg-white/5 p-2.5">
              <Text className="block text-xs text-white/50">身旁归宿</Text>
              <Text className="mt-0.5 block text-xs font-bold leading-snug text-rose-100">
                {opts?.partnerName ?? '独行 / 满堂知己'}
              </Text>
              {opts?.partnerSub ? (
                <Text className="mt-0.5 block text-xs text-white/50">{opts.partnerSub}</Text>
              ) : null}
            </View>
          </View>
        ) : null}

        <Text className="mt-2.5 block text-xs leading-relaxed text-white/84">
          {opts?.epilogueOverride ?? def.desc}
        </Text>
      </View>
    </View>
  );
});

/**
 * 27 张典藏结局录浮层（React.memo + 全部缩略图 lazyLoad，内部自管理 inspectedEndingId 零主树重绘）
 */
export const EndingsGalleryModal = memo(function EndingsGalleryModal({
  unlockedEndings,
  completedTimelines,
  currentEndingId,
  playerName,
  savingPoster,
  onPreviewPoster,
  onSavePoster,
  onCopyEnding,
  onClose,
}: {
  unlockedEndings: EndingId[];
  completedTimelines: CompletedTimeline[];
  currentEndingId: EndingId | null;
  playerName: string;
  savingPoster: boolean;
  onPreviewPoster: (endingId: EndingId, galleryIds?: EndingId[]) => void;
  onSavePoster: (endingId: EndingId) => void;
  onCopyEnding: () => void;
  onClose: () => void;
}) {
  const [inspectedEndingId, setInspectedEndingId] = useState<EndingId | null>(null);

  return (
    <View className="fixed inset-0 z-50 flex flex-col justify-end bg-black/78">
      <View className="flex max-h-[86vh] flex-col rounded-t-3xl border-t border-white/20 bg-[#0d1222]/96 px-4 pb-6 pt-4">
        <View className="flex items-center justify-between">
          <View className="flex items-center gap-2">
            {inspectedEndingId ? (
              <View
                className="flex h-7 w-7 items-center justify-center rounded-full border border-white/20 bg-white/10"
                onClick={() => setInspectedEndingId(null)}
              >
                <ChevronLeft size={15} color="#fde68a" />
              </View>
            ) : (
              <Award size={18} color="#fde68a" />
            )}
            <Text className="text-base font-bold text-white">
              {inspectedEndingId
                ? `典藏毕业海报 · ${ENDING_CARD_META[inspectedEndingId].serial}`
                : `典藏结局录 · 已收录 ${unlockedEndings.length} 幅`}
            </Text>
          </View>
          <View
            className="flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-white/10"
            onClick={() => {
              setInspectedEndingId(null);
              onClose();
            }}
          >
            <X size={16} color="#ffffff" />
          </View>
        </View>

        <ScrollView scrollY className="mt-3 max-h-[68vh]">
          {inspectedEndingId ? (
            <View className="space-y-3 pb-4">
              {(() => {
                const matchedTl = completedTimelines.find((t) => t.endingId === inspectedEndingId);
                return (
                  <CollectorEndingCard
                    endingId={inspectedEndingId}
                    opts={{
                      careerTitle: matchedTl?.careerTitle,
                      partnerName: matchedTl?.partnerName,
                      branchLabel: matchedTl?.branchLabel,
                      playerName: matchedTl?.playerName ?? playerName,
                      galleryIds: unlockedEndings,
                    }}
                    savingPoster={savingPoster}
                    canCopyCurrent={currentEndingId === inspectedEndingId}
                    onPreviewPoster={onPreviewPoster}
                    onSavePoster={onSavePoster}
                    onCopyEnding={onCopyEnding}
                  />
                );
              })()}
              <View
                className="flex items-center justify-center rounded-xl border border-white/20 bg-white/10 py-2.5"
                onClick={() => setInspectedEndingId(null)}
              >
                <Text className="text-xs font-bold text-white">
                  返回 {ALL_ENDINGS_LIST.length} 张典藏图鉴
                </Text>
              </View>
            </View>
          ) : (
            <>
              <View className="mb-3 space-y-2">
                {CHAPTER_REGISTRY.map((ch) => (
                  <View
                    key={ch.id}
                    className={`rounded-2xl border p-3 ${
                      ch.status === 'active'
                        ? 'border-amber-300/45 bg-amber-400/12'
                        : 'border-white/15 bg-white/5'
                    }`}
                  >
                    <View className="flex items-center justify-between">
                      <Text className="text-sm font-bold text-white">
                        {ch.indexLabel} · {ch.status === 'active' ? '华清四年' : '事业篇'}
                      </Text>
                      <Text className="text-xs font-semibold text-amber-200">
                        {ch.status === 'active' ? '已开启' : '敬请期待'}
                      </Text>
                    </View>
                  </View>
                ))}
              </View>

              <View className="space-y-2 pb-4">
                {ALL_ENDINGS_LIST.map((end) => {
                  const unlocked = unlockedEndings.includes(end.id);
                  const meta = ENDING_CARD_META[end.id];
                  const isEx = end.tier === 'EX' || end.tier === 'HIDDEN';
                  const isC = end.tier === 'C';
                  return (
                    <View
                      key={end.id}
                      className={`flex items-center gap-3 rounded-2xl border p-2.5 ${
                        unlocked
                          ? isEx
                            ? 'border-amber-400/75 bg-[#251b08]'
                            : isC
                              ? 'border-rose-300/40 bg-rose-500/10'
                              : 'border-emerald-300/40 bg-emerald-500/12'
                          : 'border-white/10 bg-white/4'
                      }`}
                      onClick={() => {
                        if (unlocked) setInspectedEndingId(end.id);
                      }}
                    >
                      {unlocked ? (
                        <View className="h-14 w-9 shrink-0 overflow-hidden rounded-lg border border-white/20 bg-[#0b1020]">
                          <Image
                            src={getEndingPosterUrl(end.id)}
                            mode="aspectFill"
                            lazyLoad
                            className="h-full w-full"
                          />
                        </View>
                      ) : (
                        <View className="flex h-14 w-9 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/5">
                          <Lock size={13} color="#64748b" />
                        </View>
                      )}
                      <View className="min-w-0 flex-1">
                        <View className="flex items-center justify-between gap-2">
                          <Text
                            className={`truncate text-sm font-bold ${
                              unlocked && isEx
                                ? 'text-amber-300'
                                : unlocked
                                  ? 'text-white'
                                  : 'text-white/45'
                            }`}
                          >
                            {unlocked ? `${meta.serial} · ${end.title}` : `${meta.serial} · ？？？`}
                          </Text>
                          <Text className="shrink-0 text-xs text-amber-200/80">
                            {unlocked ? '查看海报 ›' : '未知'}
                          </Text>
                        </View>
                        <Text className="mt-1 block truncate text-xs text-white/55">
                          {unlocked ? end.desc : '未曾抵达的结局'}
                        </Text>
                      </View>
                    </View>
                  );
                })}
              </View>
            </>
          )}
        </ScrollView>
      </View>
    </View>
  );
});
