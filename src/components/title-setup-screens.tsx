import { Image, Text, View } from '@/platform/ui';
import { Input } from '@/platform/ui';
import {
  Award,
  ChevronLeft,
  ChevronRight,
  Heart,
  HelpCircle,
  RefreshCw,
  Settings,
} from 'lucide-react';
import { memo } from 'react';
import { GAME_ASSETS, resolveSceneByKey } from '@/game/assets';
import { CHARACTER_REGISTRY } from '@/game/characters';
import { DAY1_OPENING_CHOICES, SEMESTER_LABELS } from '@/game/story';
import type {
  CharacterId,
  GlobalCharacterArchive,
  SagaState,
  SavedArchiveSlot,
} from '@/game/types';

const RANDOM_NAMES = ['林晨', '周屿', '沈清川', '陆明轩', '江叙白', '陈景安', '许知远'];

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
  return (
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
            <Text className="text-xs font-semibold text-amber-100">写下你的名字</Text>
            <View
              className="inline-flex items-center gap-1 rounded-full border border-white/20 bg-white/10 px-2.5 py-0.5"
              onClick={() => {
                const pick = RANDOM_NAMES[Math.floor(Math.random() * RANDOM_NAMES.length)];
                onChangeName(pick);
              }}
            >
              <RefreshCw size={10} color="#fde68a" />
              <Text className="text-xs text-amber-100">换一个</Text>
            </View>
          </View>
          <View className="mt-1.5 rounded-xl border border-amber-300/60 bg-white px-3 py-1.5">
            <Input
              value={state.playerName}
              maxlength={8}
              placeholder="林晨"
              placeholderStyle="color:#94a3b8;"
              className="w-full text-sm font-semibold text-slate-900"
              style={{ color: '#0f172a', backgroundColor: '#ffffff' }}
              onInput={(e) => {
                const val = (e as { detail?: { value?: string } })?.detail?.value ?? '';
                onChangeName(val);
              }}
            />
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
          <Text className="mt-1.5 block text-xs leading-relaxed text-white/80">{state.bioSummary}</Text>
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
                  <Image src={sceneImg} mode="aspectFill" className="absolute inset-0 h-full w-full" />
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
  );
});
