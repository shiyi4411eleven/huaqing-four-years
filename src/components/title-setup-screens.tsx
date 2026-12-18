import { Image, ScrollView, Text, View } from '@/platform/ui';
import {
  Award,
  ChevronLeft,
  ChevronRight,
  Heart,
  HelpCircle,
  RefreshCw,
  Settings,
  Sparkles,
  X,
} from 'lucide-react';
import { memo, useState } from 'react';
import { GAME_ASSETS, resolveSceneByKey } from '@/game/assets';
import { CHARACTER_REGISTRY } from '@/game/characters';
import {
  pickRandomSafeName,
  SAFE_ALL_GIVEN_NAMES,
  SAFE_DOUBLE_GIVEN_NAMES,
  SAFE_SINGLE_GIVEN_NAMES,
  SAFE_SURNAMES,
  splitSafePlayerName,
} from '@/game/name-picker';
import { DAY1_OPENING_CHOICES, SEMESTER_LABELS } from '@/game/story';
import type {
  CharacterId,
  GlobalCharacterArchive,
  SagaState,
  SavedArchiveSlot,
} from '@/game/types';

/** 电影海报主封面（React.memo） */
export const TitleScreen = memo(function TitleScreen({
  savedArchives,
  savedRun,
  globalCharArchive,
  onStartFresh,
  onOpenArchives,
  onOpenGuide,
  onOpenSettings,
  onOpenRelations,
  onOpenEndings,
}: {
  savedArchives: SavedArchiveSlot[];
  savedRun: SagaState | null;
  globalCharArchive: GlobalCharacterArchive;
  onStartFresh: () => void;
  onOpenArchives: () => void;
  onOpenGuide: () => void;
  onOpenSettings: () => void;
  onOpenRelations: (charId: CharacterId) => void;
  onOpenEndings: () => void;
}) {
  return (
    <View className="pointer-events-auto flex h-full flex-col justify-between px-5 pb-7">
      <View className="shrink-0">
        <View className="mt-2 flex items-center justify-between">
          <View className="rounded-full border border-amber-200/35 bg-[#0a0f1e]/55 px-3 py-1">
            <Text className="text-xs font-medium tracking-widest text-amber-100/95">
              华清大学 · 九月入学季
            </Text>
          </View>
          <View className="flex items-center gap-2">
            <View
              className="inline-flex items-center gap-1 rounded-full border border-white/25 bg-[#0a0f1e]/60 px-2.5 py-1.5"
              onClick={(e) => {
                e.stopPropagation();
                onOpenGuide();
              }}
            >
              <HelpCircle size={13} color="#fde68a" />
              <Text className="text-xs font-semibold text-amber-100">指南</Text>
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

        <View className="vn-sub-in mt-6">
          <Text className="block text-4xl font-black tracking-widest text-white">大学模拟器</Text>
          <View className="mt-2 flex items-center gap-2.5">
            <View className="h-[2px] w-7 rounded-full bg-amber-300/90" />
            <Text className="text-sm font-semibold tracking-widest text-amber-200">华清四年</Text>
          </View>
        </View>
      </View>

      <View className="vn-panel-in space-y-2.5">
        <Text className="mb-1 block text-xs tracking-wide text-white/80">
          九月拖着行李跨过南校门，这一程由你落笔。
        </Text>

        <View
          className="flex items-center justify-between rounded-2xl border border-amber-200/65 bg-amber-400 px-5 py-3.5"
          style={{
            background: 'linear-gradient(90deg, rgba(251,191,36,0.96) 0%, rgba(245,158,11,0.96) 100%)',
          }}
          onClick={onStartFresh}
        >
          <Text className="text-base font-black tracking-widest text-[#1c1306]">
            踏入华清 · 开启四年
          </Text>
          <ChevronRight size={19} color="#1c1306" />
        </View>

        {savedArchives.length > 0 || savedRun ? (
          <View
            className="flex items-center justify-between rounded-2xl border border-white/25 bg-[#0b1122]/78 px-4 py-3"
            onClick={onOpenArchives}
          >
            <View className="min-w-0 flex-1 pr-2">
              <View className="flex items-center gap-1.5">
                <Text className="block text-sm font-bold tracking-wide text-white">继续旅程</Text>
                <View className="rounded-full bg-amber-400/20 px-2 py-0.5">
                  <Text className="text-xs font-semibold text-amber-200">
                    {savedArchives.length > 0 ? `${savedArchives.length} 段存档 · 任意时刻` : '自动存档'}
                  </Text>
                </View>
              </View>
              <Text className="mt-0.5 block truncate text-xs text-amber-100/75">
                {savedArchives[0]
                  ? `${savedArchives[0].playerName} · ${savedArchives[0].semesterLabel} · ${savedArchives[0].latestHighlight}`
                  : savedRun
                    ? `${savedRun.playerName} · ${SEMESTER_LABELS[savedRun.semester] ?? '毕业'}`
                    : ''}
              </Text>
            </View>
            <ChevronRight size={16} color="#fde68a" />
          </View>
        ) : null}

        <View className="flex gap-2.5">
          <View
            className="flex flex-1 items-center justify-center gap-1.5 rounded-2xl border border-white/20 bg-[#0b1122]/68 py-2.5"
            onClick={() => {
              const firstUnlocked = CHARACTER_REGISTRY.find(
                (c) => globalCharArchive[c.id]?.unlocked,
              );
              onOpenRelations(firstUnlocked?.id ?? 'su');
            }}
          >
            <Heart size={14} color="#fda4af" />
            <Text className="text-xs font-semibold tracking-wider text-white">角色档案</Text>
          </View>
          <View
            className="flex flex-1 items-center justify-center gap-1.5 rounded-2xl border border-white/20 bg-[#0b1122]/68 py-2.5"
            onClick={onOpenEndings}
          >
            <Award size={14} color="#fde68a" />
            <Text className="text-xs font-semibold tracking-wider text-white">结局录</Text>
          </View>
        </View>
      </View>
    </View>
  );
});

/** 入学建档页（React.memo） */
export const SetupScreen = memo(function SetupScreen({
  state,
  selectedOpeningId,
  onSelectOpening,
  onChangeName,
  onReroll,
  onStartFromSetup,
  onReturnTitle,
  onOpenSettings,
}: {
  state: SagaState;
  selectedOpeningId: string;
  onSelectOpening: (id: string) => void;
  onChangeName: (name: string) => void;
  onReroll: () => void;
  onStartFromSetup: () => void;
  onReturnTitle: () => void;
  onOpenSettings: () => void;
}) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const [givenFilter, setGivenFilter] = useState<'all' | 'single' | 'double'>('all');
  const { surname, givenName } = splitSafePlayerName(state.playerName);
  const displayName = `${surname}${givenName}`;
  const visibleGivenNames =
    givenFilter === 'single'
      ? SAFE_SINGLE_GIVEN_NAMES
      : givenFilter === 'double'
        ? SAFE_DOUBLE_GIVEN_NAMES
        : SAFE_ALL_GIVEN_NAMES;

  return (
    <>
      <View className="pointer-events-auto flex h-full flex-col justify-between px-4 pb-5">
        <View className="shrink-0">
          <View className="mt-1 flex items-center justify-between">
            <View
              className="inline-flex items-center gap-1 rounded-full border border-white/25 bg-[#0c1122]/75 px-3 py-1"
              onClick={onReturnTitle}
            >
              <ChevronLeft size={14} color="#ffffff" />
              <Text className="text-xs text-white">返回</Text>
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

          <View className="mt-3 w-[58%] rounded-2xl border border-white/15 bg-[#0b1020]/70 p-3">
            <Text className="block text-xl font-bold text-white">九月 · 华清</Text>
            <Text className="mt-1 block text-xs leading-relaxed text-white/85">
              拖着行李箱跨过南校门的那一天，你的大学开始了。
            </Text>
          </View>
        </View>

        <View className="space-y-2.5 rounded-2xl border border-white/22 bg-[#0c1224]/90 p-3.5">
          <View>
            <View className="flex items-center justify-between">
              <Text className="text-xs font-semibold text-amber-100">入学姓名</Text>
              <View
                className="inline-flex items-center gap-1 rounded-full border border-white/20 bg-white/10 px-2.5 py-0.5"
                onClick={() => onChangeName(pickRandomSafeName(displayName))}
              >
                <RefreshCw size={10} color="#fde68a" />
                <Text className="text-xs text-amber-100">换一个</Text>
              </View>
            </View>
            <View
              className="mt-1.5 flex items-center justify-between rounded-xl border border-amber-300/55 bg-[#121a30]/95 px-3.5 py-2.5"
              onClick={() => setPickerOpen(true)}
            >
              <View className="flex items-center gap-2.5">
                <Text className="text-base font-black tracking-widest text-white">
                  {displayName}
                </Text>
                <View className="flex items-center gap-1 rounded-full border border-white/15 bg-white/8 px-2 py-0.5">
                  <Text className="text-xs font-semibold text-amber-200">{surname}</Text>
                  <Text className="text-xs text-white/40">·</Text>
                  <Text className="text-xs text-white/80">{givenName}</Text>
                </View>
              </View>
              <View className="inline-flex items-center gap-1 rounded-full border border-amber-300/45 bg-amber-400/18 px-2.5 py-1">
                <Sparkles size={11} color="#fde68a" />
                <Text className="text-xs font-semibold text-amber-100">自选拼字</Text>
                <ChevronRight size={12} color="#fde68a" />
              </View>
            </View>
          </View>

          <View className="rounded-xl border border-amber-200/20 bg-white/6 p-2.5">
            <View className="flex items-center justify-between">
              <View className="flex flex-wrap gap-1.5">
                {state.bioTags.map((tag) => (
                  <View key={tag} className="rounded-full bg-amber-400/20 px-2 py-0.5">
                    <Text className="text-xs font-semibold text-amber-100">{tag}</Text>
                  </View>
                ))}
              </View>
              <View
                className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-1 ${
                  state.rerollLeft > 0
                    ? 'border-amber-300/60 bg-amber-400/25'
                    : 'border-white/15 bg-white/5 opacity-50'
                }`}
                onClick={() => {
                  if (state.rerollLeft > 0) onReroll();
                }}
              >
                <RefreshCw size={10} color="#fde68a" />
                <Text className="text-xs text-amber-100">重随({state.rerollLeft})</Text>
              </View>
            </View>
            <Text className="mt-1.5 block text-xs leading-relaxed text-white/80">
              {state.bioSummary}
            </Text>
          </View>

          <View>
            <Text className="mb-1.5 block text-xs font-semibold text-amber-100">
              报到日午后，你先去哪儿？
            </Text>
            <View className="grid grid-cols-2 gap-2">
              {DAY1_OPENING_CHOICES.map((opt) => {
                const active = selectedOpeningId === opt.id;
                const sceneImg = resolveSceneByKey(opt.sceneKey) ?? GAME_ASSETS.scenes.titleCampus;
                return (
                  <View
                    key={opt.id}
                    className={`relative h-[66px] overflow-hidden rounded-xl border ${
                      active ? 'border-amber-300 ring-1 ring-amber-300' : 'border-white/20 opacity-80'
                    }`}
                    onClick={() => onSelectOpening(opt.id)}
                  >
                    <Image
                      src={sceneImg}
                      mode="aspectFill"
                      className="absolute inset-0 h-full w-full"
                    />
                    <View
                      className="absolute inset-0"
                      style={{
                        background:
                          'linear-gradient(180deg, rgba(0,0,0,0.12) 0%, rgba(0,0,0,0.52) 55%, rgba(0,0,0,0.9) 100%)',
                      }}
                    />
                    <View className="relative z-10 flex h-full flex-col justify-end p-2">
                      <Text className="block text-xs font-bold text-white">{opt.shortLabel}</Text>
                    </View>
                  </View>
                );
              })}
            </View>
          </View>

          <View
            className="flex items-center justify-center gap-1.5 rounded-xl bg-amber-400 py-3"
            style={{ background: 'linear-gradient(90deg, #fbbf24 0%, #f59e0b 100%)' }}
            onClick={onStartFromSetup}
          >
            <Text className="text-base font-bold text-[#1c1306]">踏入华清大学</Text>
            <ChevronRight size={16} color="#1c1306" />
          </View>
        </View>
      </View>

      {pickerOpen ? (
        <View
          className="pointer-events-auto fixed inset-0 z-50 flex flex-col justify-end bg-black/78"
          onClick={() => setPickerOpen(false)}
        >
          <View
            className="vn-panel-in flex max-h-[84vh] flex-col rounded-t-3xl border-t border-amber-200/35 bg-[#0c1222]/98 px-4 pb-6 pt-4 text-white"
            onClick={(e) => e.stopPropagation()}
          >
            <View className="flex items-center justify-between">
              <View className="flex items-center gap-2">
                <Sparkles size={16} color="#fde68a" />
                <View>
                  <Text className="block text-base font-bold text-white">选择你的名字</Text>
                  <Text className="block text-xs text-white/55">
                    自由搭配姓氏与名字，随时可换
                  </Text>
                </View>
              </View>
              <View
                className="flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-white/10"
                onClick={() => setPickerOpen(false)}
              >
                <X size={16} color="#ffffff" />
              </View>
            </View>

            <View className="mt-3 flex items-center justify-between rounded-2xl border border-amber-300/35 bg-amber-400/10 px-3.5 py-2.5">
              <View className="flex items-center gap-2">
                <View className="rounded-lg border border-amber-300/45 bg-amber-400/20 px-2 py-0.5">
                  <Text className="text-sm font-bold text-amber-100">{surname}</Text>
                </View>
                <Text className="text-xs text-white/45">+</Text>
                <View className="rounded-lg border border-white/20 bg-white/10 px-2 py-0.5">
                  <Text className="text-sm font-bold text-white">{givenName}</Text>
                </View>
                <Text className="text-xs text-white/45">→</Text>
                <Text className="text-lg font-black tracking-widest text-white">
                  {displayName}
                </Text>
              </View>
              <View className="flex items-center gap-1.5">
                <View
                  className="inline-flex items-center gap-1 rounded-full border border-white/20 bg-white/10 px-2.5 py-1"
                  onClick={() => onChangeName(pickRandomSafeName(displayName))}
                >
                  <RefreshCw size={11} color="#fde68a" />
                  <Text className="text-xs text-amber-100">随机</Text>
                </View>
                <View
                  className="rounded-full bg-amber-400 px-3 py-1"
                  style={{ background: 'linear-gradient(90deg, #fbbf24 0%, #f59e0b 100%)' }}
                  onClick={() => setPickerOpen(false)}
                >
                  <Text className="text-xs font-bold text-[#1c1306]">选好了</Text>
                </View>
              </View>
            </View>

            <ScrollView scrollY className="mt-3 max-h-[54vh]">
              <View className="space-y-4 pb-4">
                <View>
                  <View className="mb-2 flex items-center justify-between">
                    <Text className="text-xs font-semibold tracking-wider text-amber-200">
                      选姓氏
                    </Text>
                    <Text className="text-xs text-white/45">{SAFE_SURNAMES.length} 个常用姓</Text>
                  </View>
                  <View className="grid grid-cols-8 gap-1.5">
                    {SAFE_SURNAMES.map((item) => {
                      const active = item === surname;
                      return (
                        <View
                          key={item}
                          className={`flex h-9 items-center justify-center rounded-xl border ${
                            active
                              ? 'border-amber-300 bg-amber-400/28'
                              : 'border-white/12 bg-white/6'
                          }`}
                          onClick={() => onChangeName(`${item}${givenName}`)}
                        >
                          <Text
                            className={`text-sm ${
                              active ? 'font-bold text-amber-100' : 'font-medium text-white/85'
                            }`}
                          >
                            {item}
                          </Text>
                        </View>
                      );
                    })}
                  </View>
                </View>

                <View>
                  <View className="mb-2 flex items-center justify-between">
                    <Text className="text-xs font-semibold tracking-wider text-amber-200">
                      选名字
                    </Text>
                    <View className="flex items-center gap-1.5">
                      {(
                        [
                          { id: 'all', label: `全部 ${SAFE_ALL_GIVEN_NAMES.length}` },
                          { id: 'single', label: `单字 ${SAFE_SINGLE_GIVEN_NAMES.length}` },
                          { id: 'double', label: `双字 ${SAFE_DOUBLE_GIVEN_NAMES.length}` },
                        ] as const
                      ).map((tab) => {
                        const active = givenFilter === tab.id;
                        return (
                          <View
                            key={tab.id}
                            className={`rounded-full border px-2.5 py-0.5 ${
                              active
                                ? 'border-amber-300/70 bg-amber-400/25'
                                : 'border-white/15 bg-white/5'
                            }`}
                            onClick={() => setGivenFilter(tab.id)}
                          >
                            <Text
                              className={`text-xs ${
                                active ? 'font-semibold text-amber-100' : 'text-white/65'
                              }`}
                            >
                              {tab.label}
                            </Text>
                          </View>
                        );
                      })}
                    </View>
                  </View>
                  <View className="grid grid-cols-4 gap-1.5">
                    {visibleGivenNames.map((item) => {
                      const active = item === givenName;
                      return (
                        <View
                          key={item}
                          className={`flex h-9 items-center justify-center rounded-xl border ${
                            active
                              ? 'border-amber-300 bg-amber-400/28'
                              : 'border-white/12 bg-white/6'
                          }`}
                          onClick={() => onChangeName(`${surname}${item}`)}
                        >
                          <Text
                            className={`text-sm ${
                              active ? 'font-bold text-amber-100' : 'font-medium text-white/85'
                            }`}
                          >
                            {item}
                          </Text>
                        </View>
                      );
                    })}
                  </View>
                </View>
              </View>
            </ScrollView>
          </View>
        </View>
      ) : null}
    </>
  );
});
