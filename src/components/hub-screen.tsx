import { Image, Text, View } from '@/platform/ui';
import {
  Award,
  FileSearch,
  GitBranch,
  Heart,
  MessageCircle,
  Settings,
  Smartphone,
} from 'lucide-react';
import { memo, useMemo } from 'react';
import { GAME_ASSETS, getCharacterAvatarUrl } from '@/game/assets';
import { getAvailablePhaseBEvidenceActions, getVitalStatus } from '@/game/engine';
import { EPISODE_META, SEMESTER_LABELS } from '@/game/story';
import type { CharacterId, SagaState } from '@/game/types';

function vitalPillCls(tone: 'emerald' | 'sky' | 'amber' | 'rose'): string {
  if (tone === 'rose') return 'border-rose-300/65 bg-rose-500/25 text-rose-100';
  if (tone === 'amber') return 'border-amber-300/55 bg-amber-500/20 text-amber-100';
  if (tone === 'emerald') return 'border-emerald-300/45 bg-emerald-500/18 text-emerald-100';
  return 'border-white/20 bg-white/8 text-white/85';
}

/**
 * 校园主舞台 HUD 与 6 地标实景卡（React.memo + useMemo）：
 * 仅在学期、行动日、精力/生活费档位、解锁角色或地标访问数变化时重算卡片数组，大幅降低主舞台开销。
 */
export const HubScreen = memo(function HubScreen({
  state,
  topBondedHeroineId,
  onEnterLocation,
  onOpenStats,
  onOpenRelations,
  onOpenTree,
  onOpenEndings,
  onOpenSettings,
  onOpenEncounters,
  onOpenPhone,
  onOpenEvidenceBoard,
  onPerformPhaseBEvidence,
}: {
  state: SagaState;
  topBondedHeroineId?: CharacterId;
  onEnterLocation: (locId: string) => void;
  onOpenStats: () => void;
  onOpenRelations: (charId: CharacterId) => void;
  onOpenTree: () => void;
  onOpenEndings: () => void;
  onOpenSettings: () => void;
  onOpenEncounters: () => void;
  onOpenPhone: () => void;
  onOpenEvidenceBoard?: () => void;
  onPerformPhaseBEvidence?: (l2Id: string) => void;
}) {
  const turnsLeft = Math.max(0, state.maxTurnsThisSemester - state.turnInSemester + 1);
  const epMeta = EPISODE_META[state.semester] ?? EPISODE_META[1];
  const vitals = useMemo(() => getVitalStatus(state), [state]);
  const phaseBEvidenceActions = useMemo(() => getAvailablePhaseBEvidenceActions(state), [state]);

  const visualLocations = useMemo(() => {
    const nextVisitMod = (locId: string) => (state.locationVisits?.[locId] ?? 0) % 3;
    const list: {
      id: string;
      title: string;
      sub: string;
      sceneUrl: string;
      charId?: CharacterId | 'mc' | 'zhou';
    }[] = [
      {
        id: 'dorm',
        title: '梧桐 404',
        sub: nextVisitMod('dorm') === 1 ? '落日阳台' : nextVisitMod('dorm') === 2 ? '清晨宿舍' : '梧桐 0 号楼',
        charId: 'zhou',
        sceneUrl:
          nextVisitMod('dorm') === 1
            ? GAME_ASSETS.scenes.dormBalconyDusk
            : nextVisitMod('dorm') === 2
              ? GAME_ASSETS.scenes.dormSunrise
              : state.semester >= 5
                ? GAME_ASSETS.scenes.dormDeskCoding
                : GAME_ASSETS.scenes.dormNight,
      },
      {
        id: 'library',
        title: '图书馆',
        sub: nextVisitMod('library') === 1 ? '四楼旧书库' : nextVisitMod('library') === 2 ? '雨夜自习桌' : '三楼窗边',
        charId: state.characters.su?.unlocked ? 'su' : undefined,
        sceneUrl:
          nextVisitMod('library') === 1
            ? GAME_ASSETS.scenes.libStacksQuiet
            : nextVisitMod('library') === 2
              ? GAME_ASSETS.scenes.libRainNightDesk
              : state.semester >= 3
                ? GAME_ASSETS.scenes.librarySunset
                : GAME_ASSETS.scenes.library,
      },
      {
        id: 'art',
        title: '红砖老街',
        sub: nextVisitMod('art') === 1 ? '胶片暗房' : nextVisitMod('art') === 2 ? '二楼露台' : '画室与橘猫',
        charId: state.characters.lin?.unlocked ? 'lin' : undefined,
        sceneUrl:
          nextVisitMod('art') === 1
            ? GAME_ASSETS.scenes.artDarkroomFilm
            : nextVisitMod('art') === 2
              ? GAME_ASSETS.scenes.artCatTerrace
              : state.semester === 4
                ? GAME_ASSETS.scenes.artStudioInside
                : state.semester % 2 === 0
                  ? GAME_ASSETS.scenes.springAlley
                  : GAME_ASSETS.scenes.artAlley,
      },
      {
        id: 'venture',
        title: '创协路演厅',
        sub: nextVisitMod('venture') === 1 ? '玻璃白板室' : nextVisitMod('venture') === 2 ? '路演后台' : '商赛与金融',
        charId: state.characters.gu?.unlocked ? 'gu' : undefined,
        sceneUrl:
          nextVisitMod('venture') === 1
            ? GAME_ASSETS.scenes.ventureWhiteboard
            : nextVisitMod('venture') === 2
              ? GAME_ASSETS.scenes.ventureBackstage
              : state.semester === 4
                ? GAME_ASSETS.scenes.meeting4am
                : GAME_ASSETS.scenes.ventureHall,
      },
      {
        id: 'live',
        title: '南苑剧场',
        sub: nextVisitMod('live') === 1 ? '后台黑胶角' : nextVisitMod('live') === 2 ? '琴行巷口' : '乐队排练室',
        charId: state.characters.jiang?.unlocked ? 'jiang' : undefined,
        sceneUrl:
          nextVisitMod('live') === 1
            ? GAME_ASSETS.scenes.liveVinylCorner
            : nextVisitMod('live') === 2
              ? GAME_ASSETS.scenes.musicShopAlley
              : state.semester >= 5
                ? GAME_ASSETS.scenes.rainRehearsal
                : GAME_ASSETS.scenes.backstageGuitar,
      },
      {
        id: 'career',
        title: state.internUnlocked ? '高楼天台' : '科研实训',
        sub: state.internUnlocked
          ? nextVisitMod('career') === 1
            ? '深夜工区'
            : nextVisitMod('career') === 2
              ? '末班地铁'
              : '职场与夜风'
          : nextVisitMod('career') === 1
            ? '深夜机柜'
            : nextVisitMod('career') === 2
              ? '学长咖啡局'
              : '实训机房',
        charId: state.internUnlocked && state.characters.xia?.unlocked ? 'xia' : undefined,
        sceneUrl: state.internUnlocked
          ? nextVisitMod('career') === 1
            ? GAME_ASSETS.scenes.officeNightOvertime
            : nextVisitMod('career') === 2
              ? GAME_ASSETS.scenes.subwayNightHome
              : GAME_ASSETS.scenes.rooftopNight
          : nextVisitMod('career') === 1
            ? GAME_ASSETS.scenes.labServerNight
            : nextVisitMod('career') === 2
              ? GAME_ASSETS.scenes.coffeeShopWindow
              : GAME_ASSETS.scenes.labMidnight,
      },
    ];
    return list;
  }, [state.locationVisits, state.semester, state.internUnlocked, state.characters]);

  return (
    <View className="pointer-events-auto flex h-full flex-col justify-between px-4 pb-5">
      <View className="shrink-0">
        {/* 顶栏 Row 1 */}
        <View className="mt-1 flex items-center justify-between gap-2">
          <View
            className="inline-flex items-center gap-2 rounded-full border border-white/18 bg-black/38 px-3 py-1"
            onClick={onOpenStats}
          >
            <Text className="text-xs font-semibold tracking-wider text-white/95">
              {SEMESTER_LABELS[state.semester]}
            </Text>
            <View className="h-3 w-[1px] bg-white/25" />
            <Text className="text-xs font-medium text-amber-200/90">余 {turnsLeft} 日</Text>
          </View>

          <View className="flex items-center gap-1.5">
            <View
              className="flex h-8 w-8 items-center justify-center rounded-full border border-white/22 bg-[#0c1122]/76"
              onClick={() => onOpenRelations(topBondedHeroineId ?? 'su')}
            >
              <Heart size={13} color="#fda4af" />
            </View>
            <View
              className="flex h-8 w-8 items-center justify-center rounded-full border border-white/22 bg-[#0c1122]/76"
              onClick={onOpenTree}
            >
              <GitBranch size={13} color="#fde68a" />
            </View>
            <View
              className="flex h-8 w-8 items-center justify-center rounded-full border border-white/22 bg-[#0c1122]/76"
              onClick={onOpenEndings}
            >
              <Award size={13} color="#fde68a" />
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

        {/* 次栏 Row 2 */}
        <View className="mt-2 flex items-center justify-between gap-2">
          <View className="min-w-0 flex-1 pl-1" onClick={onOpenStats}>
            <Text className="block truncate text-xs tracking-wider text-white/78">
              {epMeta.ep} · {epMeta.title}
            </Text>
          </View>
          <View className="flex shrink-0 items-center gap-1.5">
            {onOpenEvidenceBoard ? (
              <View
                className="flex h-7 items-center gap-1 rounded-full border border-white/20 bg-black/42 px-2.5"
                onClick={onOpenEvidenceBoard}
              >
                <FileSearch size={12} color="#fde68a" />
                <Text className="text-xs font-medium text-white/95">卷宗</Text>
              </View>
            ) : null}
            <View
              className="flex h-7 items-center gap-1 rounded-full border border-white/20 bg-black/42 px-2.5"
              onClick={onOpenEncounters}
            >
              <MessageCircle size={12} color="#fde68a" />
              <Text className="text-xs font-medium text-white/95">偶遇</Text>
            </View>
            <View
              className="flex h-7 items-center gap-1 rounded-full border border-white/20 bg-black/42 px-2.5"
              onClick={onOpenPhone}
            >
              <Smartphone size={12} color="#fde68a" />
              <Text className="text-xs font-medium text-white/95">手机</Text>
            </View>
          </View>
        </View>
      </View>

      <View className="space-y-2">
        {phaseBEvidenceActions.length > 0 && onPerformPhaseBEvidence ? (
          <View className="rounded-2xl border border-amber-300/32 bg-[#0c1224]/88 px-3 py-2">
            <Text className="block text-xs font-bold text-amber-200">
              本学期可合规调档（占 1 日程）
            </Text>
            <View className="mt-1.5 space-y-1.5">
              {phaseBEvidenceActions.map((act) => (
                <View
                  key={act.id}
                  className={`flex items-center justify-between gap-2 rounded-xl border px-2.5 py-1.5 ${
                    act.available
                      ? 'border-amber-200/35 bg-amber-400/12'
                      : 'border-white/10 bg-black/30 opacity-55'
                  }`}
                  onClick={() => {
                    if (act.available && act.l2Id) onPerformPhaseBEvidence(act.l2Id);
                  }}
                >
                  <Text className="flex-1 truncate text-xs font-semibold text-white">
                    {act.title}
                  </Text>
                  <Text className="shrink-0 text-xs text-amber-200/90">
                    {act.available ? '调取 ›' : '资源不足'}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        ) : null}

        <View className="rounded-2xl border border-white/18 bg-[#0b1020]/84 p-2.5">
          <View className="mb-1.5 flex items-center justify-between gap-2 px-0.5">
            <Text className="text-xs font-bold text-amber-100">前往校园地标</Text>
            <View className="flex items-center gap-1.5" onClick={onOpenStats}>
              <View className={`rounded-full border px-2 py-0.5 ${vitalPillCls(vitals.energyTone)}`}>
                <Text className="text-xs font-semibold">精力 · {vitals.energyLabel}</Text>
              </View>
              <View className={`rounded-full border px-2 py-0.5 ${vitalPillCls(vitals.wealthTone)}`}>
                <Text className="text-xs font-semibold">生活费 · {vitals.wealthLabel}</Text>
              </View>
            </View>
          </View>

          <View className="grid grid-cols-3 gap-2">
            {visualLocations.map((loc) => (
              <View
                key={loc.id}
                className="relative h-[80px] overflow-hidden rounded-xl border border-white/22"
                onClick={() => onEnterLocation(loc.id)}
              >
                <Image src={loc.sceneUrl} mode="aspectFill" className="absolute inset-0 h-full w-full" />
                <View
                  className="absolute inset-0"
                  style={{
                    background:
                      'linear-gradient(180deg, rgba(0,0,0,0.16) 0%, rgba(0,0,0,0.44) 50%, rgba(0,0,0,0.92) 100%)',
                  }}
                />
                <View className="relative z-10 flex h-full flex-col justify-between p-1.5">
                  <View className="flex items-start justify-between">
                    {loc.charId ? (
                      <View className="h-6 w-6 overflow-hidden rounded-full border border-white/60 bg-[#0f172a]">
                        <Image
                          src={getCharacterAvatarUrl(loc.charId)}
                          mode="aspectFill"
                          className="h-full w-full"
                        />
                      </View>
                    ) : (
                      <View />
                    )}
                  </View>
                  <View className="px-0.5">
                    <Text className="block text-xs font-bold text-white">{loc.title}</Text>
                    <Text className="block truncate text-xs text-white/75">{loc.sub}</Text>
                  </View>
                </View>
              </View>
            ))}
          </View>
        </View>
      </View>
    </View>
  );
});
