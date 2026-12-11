import { Image, ScrollView, Text, View } from '@/platform/ui';
import { Button } from '@/platform/ui';
import { Check, MessageCircle, Smartphone, User, X } from 'lucide-react';
import { memo, useState } from 'react';
import { DirectionGlassPill } from '@/components/stage-atmosphere';
import { getCharacterAvatarUrl } from '@/game/assets';
import { getCharacterDef } from '@/game/characters';
import {
  getQualitativeStatTier,
  handlePhoneMessageChoice,
  handlePhoneMomentChoice,
  setLifestyleTier,
} from '@/game/engine';
import type { DirectionHint, LifestyleTier, SagaState, SceneBeat, StatKey } from '@/game/types';

type PhoneTab = 'messages' | 'moments' | 'lifestyle';

const STAT_META: { key: StatKey; name: string }[] = [
  { key: 'academic', name: '学业' },
  { key: 'career', name: '履历' },
  { key: 'charm', name: '魅力' },
  { key: 'wealth', name: '财力' },
  { key: 'network', name: '人脉' },
  { key: 'energy', name: '精力' },
];

function isNarratorLabel(name?: string): boolean {
  if (!name) return false;
  return name.trim().startsWith('旁白');
}

function cleanSpeakerLabel(name?: string): string {
  if (!name) return '';
  return name.replace(/（[^）]*）/g, '').replace(/\([^)]*\)/g, '').trim();
}

/** 校园手机浮层（独立管理页签与轻提示状态，切页不触发主舞台重绘，头像 lazyLoad） */
export const PhoneModal = memo(function PhoneModal({
  state,
  onUpdateState,
  onClose,
}: {
  state: SagaState;
  onUpdateState: (updater: SagaState | ((prev: SagaState) => SagaState)) => void;
  onClose: () => void;
}) {
  const [phoneTab, setPhoneTab] = useState<PhoneTab>('messages');
  const [phoneToast, setPhoneToast] = useState<{ text: string; hints: DirectionHint[] } | null>(
    null,
  );

  return (
    <View className="fixed inset-0 z-50 flex flex-col justify-end bg-black/70">
      <View className="flex max-h-[84vh] flex-col rounded-t-3xl border-t border-white/20 bg-[#101628]/96 px-4 pb-6 pt-4">
        <View className="flex items-center justify-between">
          <View className="flex items-center gap-2">
            <Smartphone size={18} color="#fde68a" />
            <Text className="text-base font-bold text-white">校园手机</Text>
          </View>
          <View
            className="flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-white/10"
            onClick={onClose}
          >
            <X size={16} color="#ffffff" />
          </View>
        </View>

        <View className="mt-3 flex gap-2 rounded-xl border border-white/12 bg-white/5 p-1">
          {(
            [
              { id: 'messages', label: '消息' },
              { id: 'moments', label: '动态' },
              { id: 'lifestyle', label: '生活' },
            ] as const
          ).map((tab) => (
            <View
              key={tab.id}
              className={`flex-1 rounded-lg py-1.5 text-center ${
                phoneTab === tab.id ? 'border border-amber-300/50 bg-amber-400/25' : ''
              }`}
              onClick={() => setPhoneTab(tab.id)}
            >
              <Text
                className={`text-xs font-semibold ${
                  phoneTab === tab.id ? 'text-amber-100' : 'text-white/65'
                }`}
              >
                {tab.label}
              </Text>
            </View>
          ))}
        </View>

        {phoneToast ? (
          <View className="mt-2.5 rounded-xl border border-amber-300/40 bg-amber-400/15 p-2.5">
            <Text className="block text-xs text-amber-50">{phoneToast.text}</Text>
            <View className="mt-1.5 flex flex-wrap gap-1.5">
              {phoneToast.hints.map((h) => (
                <DirectionGlassPill key={h.id} hint={h} />
              ))}
            </View>
          </View>
        ) : null}

        <ScrollView scrollY className="mt-3 max-h-[54vh]">
          {phoneTab === 'messages' ? (
            <View className="space-y-3 pb-4">
              {state.phoneMessages.length === 0 ? (
                <View className="rounded-xl border border-white/10 bg-white/5 py-8 text-center">
                  <Text className="text-sm text-white/55">暂无新消息</Text>
                </View>
              ) : (
                state.phoneMessages.map((msg) => {
                  const sender = getCharacterDef(msg.fromId);
                  return (
                    <View key={msg.id} className="rounded-2xl border border-white/15 bg-white/8 p-3.5">
                      <View className="flex items-center gap-2.5">
                        <View className="h-10 w-10 overflow-hidden rounded-full border border-amber-200/40 bg-[#1a2238]">
                          <Image
                            src={getCharacterAvatarUrl(msg.fromId)}
                            mode="aspectFill"
                            lazyLoad
                            className="h-full w-full"
                          />
                        </View>
                        <View className="flex-1">
                          <Text className="block text-sm font-bold text-amber-100">{sender.name}</Text>
                          <Text className="block text-xs text-white/55">{sender.dept}</Text>
                        </View>
                        {msg.handled ? (
                          <View className="rounded-full bg-emerald-500/20 px-2 py-0.5">
                            <Text className="text-xs text-emerald-200">已回复</Text>
                          </View>
                        ) : null}
                      </View>
                      <Text className="mt-2.5 block rounded-xl bg-black/25 px-3 py-2 text-sm leading-relaxed text-white/90">
                        “{msg.preview}”
                      </Text>
                      {!msg.handled ? (
                        <View className="mt-2.5 space-y-2">
                          {msg.options.map((opt) => (
                            <View
                              key={opt.id}
                              className="rounded-xl border border-amber-200/30 bg-[#18213a] px-3 py-2"
                              onClick={() => {
                                const res = handlePhoneMessageChoice(state, msg.id, opt.id);
                                onUpdateState(res.nextState);
                                const replyDisplay = opt.replyText.includes('：')
                                  ? opt.replyText
                                  : `${sender.name}：${opt.replyText}`;
                                setPhoneToast({
                                  text: replyDisplay,
                                  hints: res.hints,
                                });
                              }}
                            >
                              <Text className="text-xs font-semibold text-white">{opt.label}</Text>
                            </View>
                          ))}
                        </View>
                      ) : null}
                    </View>
                  );
                })
              )}
            </View>
          ) : null}

          {phoneTab === 'moments' ? (
            <View className="space-y-3 pb-4">
              {state.phoneMoments.length === 0 ? (
                <View className="rounded-xl border border-white/10 bg-white/5 py-8 text-center">
                  <Text className="text-sm text-white/55">朋友圈很安静</Text>
                </View>
              ) : (
                state.phoneMoments.map((mom) => {
                  const author = getCharacterDef(mom.authorId);
                  return (
                    <View key={mom.id} className="rounded-2xl border border-white/15 bg-white/8 p-3.5">
                      <View className="flex items-center justify-between">
                        <View className="flex items-center gap-2">
                          <View className="h-9 w-9 overflow-hidden rounded-full border border-white/25 bg-[#1a2238]">
                            <Image
                              src={getCharacterAvatarUrl(mom.authorId)}
                              mode="aspectFill"
                              lazyLoad
                              className="h-full w-full"
                            />
                          </View>
                          <View>
                            <Text className="block text-sm font-bold text-white">{author.name}</Text>
                            <Text className="block text-xs text-white/50">{mom.location}</Text>
                          </View>
                        </View>
                        {mom.handled ? <Text className="text-xs text-emerald-300">已互动</Text> : null}
                      </View>
                      <Text className="mt-2 block text-sm leading-relaxed text-white/90">{mom.content}</Text>
                      {!mom.handled ? (
                        <View className="mt-2.5 flex flex-wrap gap-2">
                          {mom.options.map((opt) => (
                            <View
                              key={opt.id}
                              className="rounded-full border border-amber-200/35 bg-[#18213a] px-3 py-1.5"
                              onClick={() => {
                                const res = handlePhoneMomentChoice(state, mom.id, opt.id);
                                onUpdateState(res.nextState);
                                setPhoneToast({ text: opt.replyPreview, hints: res.hints });
                              }}
                            >
                              <Text className="text-xs font-semibold text-amber-100">{opt.label}</Text>
                            </View>
                          ))}
                        </View>
                      ) : null}
                    </View>
                  );
                })
              )}
            </View>
          ) : null}

          {phoneTab === 'lifestyle' ? (
            <View className="space-y-2.5 pb-4">
              {(
                [
                  { id: 'frugal', name: '简朴自律', desc: '省下生活费攒下底气，日常素雅节制。' },
                  { id: 'balanced', name: '从容均衡', desc: '开销适中，学习与生活张弛有度。' },
                  { id: 'refined', name: '讲究格调', desc: '穿搭与社交从容体面，开销相对更高。' },
                ] as { id: LifestyleTier; name: string; desc: string }[]
              ).map((tier) => {
                const active = state.lifestyle === tier.id;
                return (
                  <View
                    key={tier.id}
                    className={`rounded-2xl border p-3.5 ${
                      active ? 'border-amber-300 bg-amber-400/20' : 'border-white/15 bg-white/6'
                    }`}
                    onClick={() => onUpdateState((prev) => setLifestyleTier(prev, tier.id))}
                  >
                    <View className="flex items-center justify-between">
                      <Text className="text-sm font-bold text-white">{tier.name}</Text>
                      {active ? <Check size={16} color="#fde68a" /> : null}
                    </View>
                    <Text className="mt-1 block text-xs text-white/70">{tier.desc}</Text>
                  </View>
                );
              })}
            </View>
          ) : null}
        </ScrollView>
      </View>
    </View>
  );
});

/** 个人近况侧写浮层 */
export const StatsModal = memo(function StatsModal({
  state,
  onClose,
}: {
  state: SagaState;
  onClose: () => void;
}) {
  return (
    <View className="fixed inset-0 z-50 flex flex-col justify-end bg-black/75">
      <View className="flex max-h-[82vh] flex-col rounded-t-3xl border-t border-white/20 bg-[#0e1424]/96 px-4 pb-6 pt-4">
        <View className="flex items-center justify-between">
          <View className="flex items-center gap-2">
            <User size={18} color="#fde68a" />
            <Text className="text-base font-bold text-white">{state.playerName} · 近况</Text>
          </View>
          <View
            className="flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-white/10"
            onClick={onClose}
          >
            <X size={16} color="#ffffff" />
          </View>
        </View>

        <View className="mt-3 grid grid-cols-2 gap-2.5">
          {STAT_META.map((item) => {
            const tier = getQualitativeStatTier(item.key, state.stats[item.key]);
            return (
              <View key={item.key} className="rounded-xl border border-white/12 bg-white/8 p-3">
                <Text className="block text-xs text-white/60">{item.name}</Text>
                <Text className="mt-1 block text-sm font-bold text-amber-100">{tier.label}</Text>
                <View className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                  <View className="h-full rounded-full bg-amber-300" style={{ width: `${tier.fillPercent}%` }} />
                </View>
              </View>
            );
          })}
        </View>

        <View className="mt-3 rounded-xl border border-white/12 bg-white/5 p-3">
          <Text className="block text-xs font-semibold text-white/70">校园足迹</Text>
          <View className="mt-1.5 flex flex-wrap gap-2">
            <Text className="rounded-full bg-white/10 px-2.5 py-0.5 text-xs text-white/85">
              补考：{state.failCount} 次
            </Text>
            <Text className="rounded-full bg-white/10 px-2.5 py-0.5 text-xs text-white/85">
              就医：{state.hospitalCount} 次
            </Text>
            <Text className="rounded-full bg-white/10 px-2.5 py-0.5 text-xs text-white/85">
              失约：{state.brokenPromiseCount} 次
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
});

/** 对话记录回看浮层 */
export const BacklogModal = memo(function BacklogModal({
  beats,
  beatIndex,
  onJumpBeat,
  onClose,
}: {
  beats: SceneBeat[];
  beatIndex: number;
  onJumpBeat: (idx: number) => void;
  onClose: () => void;
}) {
  const shownCount = Math.min(beats.length, Math.max(1, beatIndex + 1));
  const visibleBeats = beats.slice(0, shownCount);

  return (
    <View
      className="fixed inset-0 z-50 flex flex-col justify-end bg-black/78"
      onClick={onClose}
    >
      <View
        className="flex max-h-[80vh] flex-col rounded-t-3xl border-t border-white/20 bg-[#0d1222]/96 px-4 pb-6 pt-4"
        onClick={(e) => e.stopPropagation()}
      >
        <View className="flex items-center justify-between">
          <View className="flex items-center gap-2">
            <MessageCircle size={17} color="#fde68a" />
            <Text className="text-base font-bold text-white">本幕对话记录</Text>
          </View>
          <View
            className="flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-white/10"
            onClick={onClose}
          >
            <X size={16} color="#ffffff" />
          </View>
        </View>
        <Text className="mt-1 block text-xs text-white/55">
          轻点任意一条，可直接回到那一句画面重新看
        </Text>
        <ScrollView scrollY className="mt-3 max-h-[60vh]">
          <View className="space-y-2 pb-3">
            {visibleBeats.map((b, idx) => (
              <View
                key={`backlog_${idx}`}
                className={`rounded-2xl border p-3 ${
                  idx === beatIndex
                    ? 'border-amber-300/70 bg-amber-400/14'
                    : 'border-white/12 bg-white/6'
                }`}
                onClick={() => onJumpBeat(idx)}
              >
                <View className="flex items-center justify-between gap-2">
                  <Text
                    className={`text-xs font-bold ${
                      isNarratorLabel(b.speakerName) ? 'text-white/45' : 'text-amber-200'
                    }`}
                  >
                    {isNarratorLabel(b.speakerName) ? '场景' : cleanSpeakerLabel(b.speakerName)}
                  </Text>
                  <Text className="text-xs text-white/50">跳回这句 ›</Text>
                </View>
                <Text className="mt-1 block text-xs leading-relaxed text-white/90">{b.text}</Text>
              </View>
            ))}
          </View>
        </ScrollView>
      </View>
    </View>
  );
});

/** 相册保存所需的平台隐私确认弹窗 */
export const PrivacyAuthModal = memo(function PrivacyAuthModal({
  onDisagree,
  onAgree,
}: {
  onDisagree: () => void;
  onAgree: () => void;
}) {
  return (
    <View
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 px-5"
      onClick={(e) => e.stopPropagation()}
    >
      <View className="w-full rounded-3xl border border-amber-200/45 bg-[#0e1426]/98 p-5 text-white">
        <Text className="block text-base font-bold text-amber-100">相册保存授权提示</Text>
        <Text className="mt-2 block text-xs leading-relaxed text-white/80">
          保存你的华清典藏海报图片需要使用系统相册写入能力。点击「同意并保存」后，海报会直接存入你的手机相册。
        </Text>
        <View className="mt-4 flex gap-2.5">
          <Button
            className="flex-1 rounded-xl border border-white/25 bg-white/10 py-2 text-xs font-semibold text-white"
            onClick={onDisagree}
          >
            暂不授权
          </Button>
          <Button
            id="privacy-agree"
            openType="agreePrivacyAuthorization"
            className="flex-1 rounded-xl bg-amber-400 py-2 text-xs font-bold text-[#1c1306]"
            onAgreePrivacyAuthorization={onAgree}
          >
            同意并保存
          </Button>
        </View>
      </View>
    </View>
  );
});
