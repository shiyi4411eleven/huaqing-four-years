import { Text, View } from '@/platform/ui';
import Taro from '@/platform/runtime';
import { ChevronRight, Gift, GitBranch, Heart, Lock, Settings, X } from 'lucide-react';
import { memo, useEffect, useState } from 'react';
import { CustomNavSpace } from '@/components/custom-nav-space';
import { AffinityHeart } from '@/components/game-modals';
import {
  accentBadgeStyle,
  DirectionGlassPill,
  LiveStageSprite,
  SceneAtmosphere,
} from '@/components/stage-atmosphere';
import { TypewriterText } from '@/components/typewriter-text';
import { getHeroineSpriteUrl } from '@/game/assets';
import { getCharacterDef } from '@/game/characters';
import {
  executeHeroineHangoutChat,
  getAvailableChatForHeroine,
  getHeroineGiftTier,
  giveHeroineFavoriteGift,
  hasChattedWithHeroineThisSemester,
  hasGiftedHeroineThisSemester,
} from '@/game/engine';
import { getHangoutPack } from '@/game/hangouts';
import type { MotionMode } from '@/game/motion';
import type { CharacterId, DirectionHint, SagaState, SpriteMood } from '@/game/types';

/**
 * 校园面对面偶遇聊天与赠礼（React.memo）：
 * - 直接复用根级唯一常驻 <StableStageBg>（由 IndexPage 在 hangout 态把 stageBgUrl 指向该女主场景），
 *   彻底杜绝叠挂第二套全屏双槽背景（峰值全屏纹理显存直降 50%！）；
 * - 内部自管立绘情绪、回应台词与爱心动画，不引发主页面无关状态重绘。
 */
export const HangoutOverlay = memo(function HangoutOverlay({
  state,
  charId,
  motionMode,
  paused,
  onEnsureBgm,
  onUpdateState,
  onOpenSettings,
  onOpenTree,
  onOpenRelations,
  onClose,
}: {
  state: SagaState;
  charId: CharacterId;
  motionMode: MotionMode;
  paused: boolean;
  onEnsureBgm: () => void;
  onUpdateState: (nextState: SagaState) => void;
  onOpenSettings: () => void;
  onOpenTree: () => void;
  onOpenRelations: (charId: CharacterId) => void;
  onClose: () => void;
}) {
  const [mood, setMood] = useState<SpriteMood>('normal');
  const [reaction, setReaction] = useState<{
    badgeText: string;
    reply: string;
    hints: DirectionHint[];
  } | null>(null);
  const [burstSeq, setBurstSeq] = useState<number>(0);

  useEffect(() => {
    setMood('normal');
    setReaction(null);
    setBurstSeq(0);
  }, [charId]);

  const hDef = getCharacterDef(charId);
  const hState = state.characters[charId];
  const isMissed = hState?.windowStatus === 'missed' || hState?.alienated;
  const pack = getHangoutPack(charId);
  const spriteUrl = getHeroineSpriteUrl(charId, mood);
  const isPetite = charId === 'lin';
  const { chat: nextChat, completedCount } = getAvailableChatForHeroine(state, charId);
  const chattedThisSem = hasChattedWithHeroineThisSemester(state, charId);
  const giftedThisSem = hasGiftedHeroineThisSemester(state, charId);
  const moodLine = isMissed
    ? '淡如流水的校友距离'
    : pack.moodLines[(state.semester + completedCount) % pack.moodLines.length];
  const giftTier = getHeroineGiftTier(state, charId);
  const giftLocked =
    giftedThisSem || giftTier.tier === 'locked_missed' || giftTier.tier === 'locked_low';
  const isFavTier = giftTier.tier === 'favorite';

  return (
    <View
      className="fixed inset-0 z-50 flex flex-col overflow-hidden text-white"
      onClick={(e) => {
        e.stopPropagation();
        onEnsureBgm();
      }}
    >
      <LiveStageSprite
        key={`hangout_sprite_${charId}`}
        src={spriteUrl}
        mood={mood}
        motionMode={motionMode}
        paused={paused}
        positionClass={`inset-x-0 flex justify-center ${
          isPetite ? 'bottom-[-8vh] h-[76vh]' : 'bottom-[-12vh] h-[84vh]'
        }`}
      />

      <View
        className="pointer-events-none absolute inset-0 z-[8]"
        style={{
          background:
            'linear-gradient(180deg, rgba(8,11,22,0.52) 0%, rgba(8,11,22,0.02) 34%, rgba(8,11,22,0.34) 56%, rgba(7,10,19,0.92) 82%, rgba(7,10,19,0.98) 100%)',
        }}
      />

      <SceneAtmosphere sceneKey={charId} motionMode={motionMode} paused={paused} />

      {mood === 'happy' && burstSeq > 0 ? (
        <View
          key={`heart_${burstSeq}`}
          className="vn-heart-burst pointer-events-none absolute right-[16%] top-[24vh] z-20 rounded-full border border-rose-300/70 bg-rose-500/35 px-3 py-1"
        >
          <Text className="text-xs font-bold text-rose-100">♥ 关系升温</Text>
        </View>
      ) : null}

      <View className="relative z-20 flex h-full flex-col justify-between px-4 pb-6">
        <View className="shrink-0">
          <CustomNavSpace />
          <View className="mt-1 flex items-center justify-between gap-2">
            <View
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 ${accentBadgeStyle(
                hDef.accentTone,
              )}`}
            >
              <Text className="text-xs font-bold">{hDef.name}</Text>
              <AffinityHeart affinity={hState?.affinity ?? 0} size={16} missed={Boolean(isMissed)} />
            </View>
            <View className="flex items-center gap-2">
              <View
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-amber-200/45 bg-[#0c1122]/82"
                onClick={(e) => {
                  e.stopPropagation();
                  onEnsureBgm();
                  onOpenSettings();
                }}
              >
                <Settings size={15} color="#fde68a" />
              </View>
              <View
                className="flex h-8 w-8 items-center justify-center rounded-full border border-white/25 bg-[#0c1122]/80"
                onClick={onClose}
              >
                <X size={16} color="#ffffff" />
              </View>
            </View>
          </View>
        </View>

        <View className="vn-panel-in space-y-2.5">
          {reaction ? (
            <>
              {reaction.hints.length > 0 ? (
                <View className="flex flex-wrap gap-1.5">
                  {reaction.hints.map((h) => (
                    <DirectionGlassPill key={h.id} hint={h} />
                  ))}
                </View>
              ) : null}
              <View className="rounded-2xl border border-amber-200/45 bg-[#0b1020]/88 p-4">
                <View className="flex items-center gap-2">
                  <View className={`rounded-full border px-2.5 py-0.5 ${accentBadgeStyle(hDef.accentTone)}`}>
                    <Text className="text-xs font-bold">{hDef.name}</Text>
                  </View>
                  <Text className="text-xs font-semibold text-amber-200">{reaction.badgeText}</Text>
                </View>
                <TypewriterText
                  text={`“${reaction.reply}”`}
                  motionMode={motionMode}
                  className="mt-2 block text-sm leading-relaxed text-white"
                />
              </View>
              <View className="flex gap-2.5">
                <View
                  className="flex flex-1 items-center justify-center rounded-xl border border-white/25 bg-[#10172b]/85 py-3"
                  onClick={() => setReaction(null)}
                >
                  <Text className="text-sm font-semibold text-white">再坐一会儿</Text>
                </View>
                <View
                  className="flex flex-1 items-center justify-center rounded-xl bg-amber-400 py-3"
                  style={{ background: 'linear-gradient(90deg, #fbbf24 0%, #f59e0b 100%)' }}
                  onClick={onClose}
                >
                  <Text className="text-sm font-bold text-[#1c1306]">返回校园</Text>
                </View>
              </View>
            </>
          ) : (
            <>
              <View className="rounded-2xl border border-white/25 bg-[#0b1020]/86 p-3.5">
                <View className="flex items-center justify-between gap-2">
                  <View className="flex items-center gap-2">
                    <View className={`rounded-full border px-2.5 py-0.5 ${accentBadgeStyle(hDef.accentTone)}`}>
                      <Text className="text-xs font-bold">{hDef.name}</Text>
                    </View>
                    <Text className="text-xs font-semibold text-amber-200">
                      {isMissed
                        ? '擦肩之后'
                        : !chattedThisSem && nextChat
                          ? nextChat.title
                          : moodLine}
                    </Text>
                  </View>
                </View>

                <TypewriterText
                  text={
                    isMissed
                      ? `“最近课业和项目都挺忙的，${state.playerName}你也多注意休息呀。”她客气地笑了笑，那道曾经敞开过的门已经静静合上了。`
                      : !chattedThisSem && nextChat
                        ? `“${nextChat.opening}”`
                        : `“今天聊得很轻松。${state.playerName}，过阵子有空再一起走走。”`
                  }
                  motionMode={motionMode}
                  className="mt-2 block text-sm leading-relaxed text-white/95"
                />
              </View>

              {isMissed ? (
                <View
                  className="flex items-center justify-center gap-1.5 rounded-xl border border-amber-300/60 bg-amber-500/20 py-3"
                  onClick={onOpenTree}
                >
                  <GitBranch size={14} color="#fde68a" />
                  <Text className="text-xs font-bold text-amber-100">翻开时间树</Text>
                </View>
              ) : !chattedThisSem && nextChat ? (
                <View className="space-y-2">
                  {nextChat.choices.map((opt) => (
                    <View
                      key={opt.id}
                      className="flex items-center justify-between rounded-xl border border-amber-200/45 bg-[#10172b]/88 px-3.5 py-3"
                      onClick={() => {
                        const res = executeHeroineHangoutChat(state, charId, nextChat.id, opt.id);
                        if (res.blockedReason) {
                          Taro.showToast({ title: res.blockedReason, icon: 'none' });
                          return;
                        }
                        onUpdateState(res.nextState);
                        setMood(res.happy ? 'happy' : 'worried');
                        if (res.happy) setBurstSeq((n) => n + 1);
                        setReaction({
                          badgeText: nextChat.title,
                          reply: res.reply,
                          hints: res.hints,
                        });
                      }}
                    >
                      <View className="flex-1 pr-2">
                        <Text className="block text-sm font-bold text-white">{opt.label}</Text>
                      </View>
                      <ChevronRight size={16} color="#fde68a" />
                    </View>
                  ))}
                </View>
              ) : null}

              <View className="flex gap-2">
                <View
                  className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 ${
                    giftLocked
                      ? 'border-white/15 bg-white/8 opacity-60'
                      : isFavTier
                        ? 'border-rose-300/65 bg-[#3b1528]'
                        : 'border-amber-300/65 bg-[#362612]'
                  }`}
                  style={
                    giftLocked
                      ? undefined
                      : isFavTier
                        ? {
                            background:
                              'linear-gradient(90deg, rgba(225,29,72,0.72) 0%, rgba(159,18,57,0.85) 100%)',
                          }
                        : {
                            background:
                              'linear-gradient(90deg, rgba(217,119,6,0.72) 0%, rgba(180,83,9,0.85) 100%)',
                          }
                  }
                  onClick={() => {
                    const res = giveHeroineFavoriteGift(state, charId);
                    if (!res.ok) {
                      Taro.showToast({ title: res.reaction, icon: 'none' });
                      return;
                    }
                    onUpdateState(res.nextState);
                    setMood('happy');
                    setBurstSeq((n) => n + 1);
                    setReaction({
                      badgeText: `送出「${res.giftName}」`,
                      reply: res.reaction,
                      hints: res.hints,
                    });
                  }}
                >
                  {giftTier.tier === 'locked_low' || giftTier.tier === 'locked_missed' ? (
                    <Lock size={13} color="#cbd5e1" />
                  ) : (
                    <Gift size={14} color="#ffe4e6" />
                  )}
                  <Text className="text-xs font-bold text-white">
                    {giftedThisSem ? '本学期已赠礼' : giftTier.buttonLabel}
                  </Text>
                </View>

                <View
                  className="flex items-center justify-center gap-1 rounded-xl border border-white/25 bg-[#0e1528]/85 px-3.5 py-2.5"
                  onClick={() => onOpenRelations(charId)}
                >
                  <Heart size={13} color="#fda4af" />
                  <Text className="text-xs font-semibold text-white">人物志</Text>
                </View>
              </View>
            </>
          )}
        </View>
      </View>
    </View>
  );
});
