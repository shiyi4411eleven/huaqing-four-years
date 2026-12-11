import { Image, ScrollView, Text, View } from '@/platform/ui';
import { Download, Lock, X } from 'lucide-react';
import { memo } from 'react';
import { CustomNavSpace } from '@/components/custom-nav-space';
import { AffinityHeart } from '@/components/game-modals';
import {
  getCharacterAvatarUrl,
  getCharacterPosterUrl,
  getHeroineSpriteUrl,
} from '@/game/assets';
import { CHARACTER_REGISTRY, getCharacterDef, getRelationStage } from '@/game/characters';
import type { CharacterId, GlobalCharacterArchive, SagaState } from '@/game/types';

const CN_NUMERALS = ['壹', '贰', '叁', '肆', '伍'];

/**
 * 画册折页式双模「人物档案」（React.memo）：
 * - 首屏完整展示 900×1500 典藏人物海报（点开全屏看大图 / 保存到手机相册）；
 * - 向下滑动进入纸质人物小传排版：极简无框留白、细金线分隔、中文序数旧物清单，彻底去除堆叠圆角卡片与彩色胶囊标签的 AI 味。
 */
export const CharacterCodexModal = memo(function CharacterCodexModal({
  mode,
  state,
  globalArchive,
  selectedCharId,
  savingPoster = false,
  onSelectChar,
  onPreviewPoster,
  onSavePoster,
  onClose,
}: {
  mode: 'archive' | 'run';
  state: SagaState;
  globalArchive: GlobalCharacterArchive;
  selectedCharId: CharacterId;
  savingPoster?: boolean;
  onSelectChar: (id: CharacterId) => void;
  onPreviewPoster: (charId: CharacterId, unlockedIds: CharacterId[]) => void;
  onSavePoster: (charId: CharacterId) => void;
  onClose: () => void;
}) {
  const isArchiveMode = mode === 'archive';
  const activeDef = getCharacterDef(selectedCharId);

  const runCs = state.characters[activeDef.id];
  const archEntry = globalArchive[activeDef.id];

  const isMet = isArchiveMode ? Boolean(archEntry?.unlocked) : Boolean(runCs?.unlocked);
  const unlockedCharIds = CHARACTER_REGISTRY.filter((c) =>
    isArchiveMode ? Boolean(globalArchive[c.id]?.unlocked) : Boolean(state.characters[c.id]?.unlocked),
  ).map((c) => c.id);

  const secretRevealed = isArchiveMode
    ? Boolean(archEntry?.secretRevealed)
    : Boolean(
        runCs?.unlocked &&
          (runCs.windowStatus !== 'pending' ||
            runCs.affinity >= 45 ||
            (activeDef.id === 'su' && state.flags.includes('su_secret_seen'))),
      );
  const ownedKeepsakes = isArchiveMode ? archEntry?.keepsakes ?? [] : runCs?.keepsakes ?? [];
  const keepsakeNotes = isArchiveMode
    ? archEntry?.keepsakeNotes ?? {}
    : runCs?.keepsakeNotes ?? {};
  const displayAffinity = isArchiveMode ? archEntry?.maxAffinity ?? 0 : runCs?.affinity ?? 0;
  const displayStageLabel = isArchiveMode
    ? archEntry?.bestStageLabel ?? '尚未相遇'
    : runCs
      ? getRelationStage(runCs).label
      : '尚未相遇';
  const isMissed = isArchiveMode
    ? false
    : Boolean(runCs?.windowStatus === 'missed' || runCs?.alienated);

  const posterUrl = getCharacterPosterUrl(activeDef.id);
  const spriteUrl = getHeroineSpriteUrl(activeDef.id, 'normal');

  const archiveMilestoneText = isArchiveMode
    ? archEntry?.everPartner
      ? '曾携手走到毕业'
      : archEntry?.everSaved
        ? '曾共渡关键风波'
        : ''
    : '';

  return (
    <View
      className="fixed inset-0 z-50 flex flex-col overflow-hidden bg-[#090b12] text-[#f5f0e6]"
      onClick={(e) => e.stopPropagation()}
    >
      {/* 零显存开销的轻墨暖金顶光晕（取代冗余 5MB 不可见背景图解码） */}
      <View
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 85% 36% at 50% 0%, rgba(212,175,55,0.1) 0%, rgba(9,11,18,0) 70%)',
        }}
      />

      <View className="relative z-10 flex h-full flex-col overflow-hidden">
        {/* 顶部极简展册索引条（无臃肿胶囊边框，底部细金线指示当前角色） */}
        <View className="shrink-0 border-b border-white/8 px-4 pb-2">
          <CustomNavSpace />
          <View className="mt-1 flex items-center justify-between gap-2">
            <View className="flex items-center gap-2">
              <View className="h-3.5 w-[2px] bg-[#d4af37]" />
              <Text className="whitespace-nowrap text-sm font-semibold tracking-[0.22em] text-[#f4ead5]">
                {isArchiveMode ? '华清人物志' : '本轮人物志'}
              </Text>
            </View>
            <View
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/6"
              onClick={onClose}
            >
              <X size={16} color="#e5dcc8" />
            </View>
          </View>

          <ScrollView scrollX enableFlex className="mt-2.5 w-full">
            <View className="flex flex-nowrap items-center gap-5 pb-0.5">
              {CHARACTER_REGISTRY.map((c) => {
                const active = c.id === selectedCharId;
                const unlocked = isArchiveMode
                  ? Boolean(globalArchive[c.id]?.unlocked)
                  : Boolean(state.characters[c.id]?.unlocked);
                return (
                  <View
                    key={c.id}
                    className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap border-b-2 pb-1.5 ${
                      active ? 'border-[#d4af37]' : 'border-transparent opacity-55'
                    }`}
                    onClick={() => onSelectChar(c.id)}
                  >
                    {unlocked ? (
                      <View className="h-5 w-5 shrink-0 overflow-hidden rounded-full border border-[#d4af37]/45">
                        <Image
                          src={getCharacterAvatarUrl(c.id)}
                          mode="aspectFill"
                          className="h-full w-full"
                        />
                      </View>
                    ) : (
                      <View className="shrink-0">
                        <Lock size={11} color="#94a3b8" />
                      </View>
                    )}
                    <Text
                      className={`whitespace-nowrap text-xs tracking-wider ${
                        active ? 'font-bold text-[#f8f1e2]' : 'font-normal text-white/75'
                      }`}
                    >
                      {unlocked ? c.name : '未遇'}
                    </Text>
                  </View>
                );
              })}
            </View>
          </ScrollView>
        </View>

        {/* 主体垂直滚动区：首屏完整呈现典藏海报，下滑自然过渡至纸质画册小传 */}
        <ScrollView key={`codex_scroll_${selectedCharId}`} scrollY className="min-h-0 flex-1">
          <View className="px-4 pb-12 pt-3">
            {!isMet ? (
              <View className="vn-panel-in">
                <View className="relative overflow-hidden rounded-xl border border-white/10 bg-[#0d1019]">
                  <View className="relative flex h-[62vh] w-full items-center justify-center overflow-hidden">
                    <Image
                      src={spriteUrl}
                      mode="aspectFit"
                      className="h-[88%] w-[88%] opacity-15"
                    />
                    <View
                      className="pointer-events-none absolute inset-0"
                      style={{
                        background:
                          'linear-gradient(180deg, rgba(9,11,18,0.68) 0%, rgba(9,11,18,0.52) 45%, rgba(9,11,18,0.98) 100%)',
                      }}
                    />
                    <View className="absolute inset-x-0 bottom-8 flex flex-col items-center px-6 text-center">
                      <Text className="block text-xl font-semibold tracking-[0.35em] text-[#e7decb]/75">
                        尚未相遇
                      </Text>
                      <Text className="mt-2 block text-xs leading-relaxed text-white/45">
                        {isArchiveMode
                          ? '在新的华清四年里，或许会在某个转角遇见。'
                          : '随着学期推进或造访校园地标，你们会自然产生交集。'}
                      </Text>
                    </View>
                  </View>
                </View>
              </View>
            ) : (
              <View className="vn-panel-in">
                {/* 1. 纯净典藏人物海报（点一下全屏看大图，画幅零遮挡） */}
                <View
                  className="overflow-hidden rounded-xl border border-[#d4af37]/30 bg-[#0d1019]"
                  onClick={() => onPreviewPoster(activeDef.id, unlockedCharIds)}
                >
                  <Image src={posterUrl} mode="widthFix" className="block w-full" />
                </View>

                {/* 极简画廊题注栏：左轻提示，右克制细金线保存按钮 */}
                <View className="mt-2.5 flex items-center justify-between px-1">
                  <Text
                    className="text-xs tracking-wider text-white/42"
                    onClick={() => onPreviewPoster(activeDef.id, unlockedCharIds)}
                  >
                    轻触画幅全屏观赏 · 下滑读小传
                  </Text>
                  <View
                    className={`inline-flex items-center gap-1.5 rounded-full border border-[#d4af37]/45 px-3 py-1 ${
                      savingPoster ? 'opacity-50' : ''
                    }`}
                    onClick={() => onSavePoster(activeDef.id)}
                  >
                    <Download size={12} color="#e5c882" />
                    <Text className="whitespace-nowrap text-xs tracking-wider text-[#f0dca8]">
                      {savingPoster ? '保存中…' : '保存海报'}
                    </Text>
                  </View>
                </View>

                {/* 细金线分隔：由海报画幅自然落入纸质人物小传 */}
                <View
                  className="my-6 h-[1px] w-full"
                  style={{
                    background:
                      'linear-gradient(90deg, rgba(212,175,55,0) 0%, rgba(212,175,55,0.48) 50%, rgba(212,175,55,0) 100%)',
                  }}
                />

                {/* 2. 人物小传正文区（零圆角盒框、零彩色标签堆砌） */}
                <View className="px-1.5">
                  {/* 姓名与关系眉标 */}
                  <View className="flex items-end justify-between gap-3">
                    <View className="min-w-0 flex-1">
                      <Text className="block text-2xl font-bold tracking-[0.16em] text-[#faf5ea]">
                        {activeDef.name}
                      </Text>
                      <Text className="mt-1 block text-xs tracking-[0.12em] text-[#d6be8a]/85">
                        {`${activeDef.dept} · ${activeDef.title}`}
                      </Text>
                    </View>
                    <View className="flex shrink-0 items-center gap-1.5 pb-0.5">
                      <AffinityHeart affinity={displayAffinity} size={17} missed={isMissed} />
                      <Text className="whitespace-nowrap text-xs tracking-wider text-[#efe2c2]/88">
                        {displayStageLabel}
                      </Text>
                    </View>
                  </View>

                  {/* 竖线引言式生平简介 */}
                  <View className="mt-5 border-l-2 border-[#d4af37]/40 pl-3.5">
                    <Text className="block text-sm leading-7 tracking-wide text-white/84">
                      {activeDef.bio}
                    </Text>
                  </View>

                  {/* 毕业志向与过往印记（纯排印行，无灰色圆角框） */}
                  {isArchiveMode ? (
                    <View className="mt-5 space-y-2 border-t border-white/8 pt-4">
                      <View className="flex items-baseline justify-between gap-4">
                        <Text className="shrink-0 text-xs tracking-[0.18em] text-white/40">
                          去向志向
                        </Text>
                        <Text className="text-right text-xs leading-relaxed text-[#ece2ce]/85">
                          {activeDef.graduationGoal}
                        </Text>
                      </View>
                      {archiveMilestoneText ? (
                        <View className="flex items-baseline justify-between gap-4">
                          <Text className="shrink-0 text-xs tracking-[0.18em] text-white/40">
                            往事印记
                          </Text>
                          <Text className="text-right text-xs text-[#e5c882]">
                            {archiveMilestoneText}
                          </Text>
                        </View>
                      ) : null}
                    </View>
                  ) : null}

                  {/* 3. 心事 */}
                  <View className="mt-7 border-t border-white/10 pt-5">
                    <Text className="block text-xs tracking-[0.28em] text-[#d4af37]/80">
                      心事
                    </Text>
                    {secretRevealed ? (
                      <Text className="mt-3 block text-sm leading-7 text-white/82">
                        {`“${activeDef.secretHook}”`}
                      </Text>
                    ) : (
                      <Text className="mt-3 block text-xs leading-relaxed tracking-wider text-white/36">
                        尚未聊到这里。
                      </Text>
                    )}
                  </View>

                  {/* 4. 留存旧物（中式目录体，壹/贰/叁竖排留白，零方框卡片） */}
                  <View className="mt-7 border-t border-white/10 pt-5">
                    <Text className="block text-xs tracking-[0.28em] text-[#d4af37]/80">
                      {isArchiveMode ? '留存旧物' : '本轮旧物'}
                    </Text>

                    <View className="mt-3 divide-y divide-white/8">
                      {activeDef.keepsakes.map((k, idx) => {
                        const owned = ownedKeepsakes.includes(k.id);
                        const num = CN_NUMERALS[idx] ?? `${idx + 1}`;
                        return (
                          <View key={k.id} className="py-3.5">
                            {owned ? (
                              <View className="flex items-start gap-3">
                                <Text className="mt-0.5 shrink-0 text-xs font-semibold text-[#d4af37]/85">
                                  {num}
                                </Text>
                                <View className="min-w-0 flex-1">
                                  <View className="flex items-baseline justify-between gap-2">
                                    <Text className="text-sm font-semibold tracking-wider text-[#f8f1e2]">
                                      {k.name}
                                    </Text>
                                    <Text className="shrink-0 text-xs tracking-wider text-[#d4af37]/65">
                                      {k.termHint}
                                    </Text>
                                  </View>
                                  <Text className="mt-1.5 block text-xs leading-6 text-white/68">
                                    {keepsakeNotes[k.id] || k.desc}
                                  </Text>
                                </View>
                              </View>
                            ) : (
                              <View className="flex items-center gap-3">
                                <Text className="shrink-0 text-xs text-white/25">{num}</Text>
                                <Text className="text-xs tracking-[0.18em] text-white/28">
                                  尚未留存
                                </Text>
                              </View>
                            )}
                          </View>
                        );
                      })}
                    </View>
                  </View>

                  {/* 书末尾记 */}
                  <View className="mt-8 pb-2 text-center">
                    <Text className="text-xs tracking-[0.32em] text-white/22">
                      — 华清四年 · 人物志 —
                    </Text>
                  </View>
                </View>
              </View>
            )}
          </View>
        </ScrollView>
      </View>
    </View>
  );
});
