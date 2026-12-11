import { ScrollView, Text, View } from '@/platform/ui';
import { Clock, MapPin, ShieldCheck, Users } from 'lucide-react';
import { memo, useMemo } from 'react';
import {
  buildSchedule48Context,
  getAvailableSchedule48Actions,
  getHelperAvailability48,
} from '@/game/engine';
import { AREA_LABELS_48, computeSchedule48Outcomes, isDualSaveAchieved } from '@/game/scheduler48';
import type { SagaState } from '@/game/types';
import type { Schedule48TaskId } from '@/game/v27-types';

/**
 * EP.04 48 小时连续时间轴调度面板（直接驱动 scheduler48.ts 同一套规则引擎）
 * 极简深墨排版，无花哨霓虹框与剧透分数。
 */
export const Scheduler48hPanel = memo(function Scheduler48hPanel({
  state,
  onStepTask,
  onComplete,
}: {
  state: SagaState;
  onStepTask: (taskId: Schedule48TaskId) => void;
  onComplete: () => void;
}) {
  const v27 = state.v27;
  const sched = v27?.schedule48;

  const { cfg, helpers, actions, outcomes, dualSaved } = useMemo(() => {
    if (!v27 || !sched) {
      return {
        cfg: null,
        helpers: null,
        actions: [],
        outcomes: { guOutcome: 'NONE' as const, linOutcome: 'NONE' as const },
        dualSaved: false,
      };
    }
    const c = buildSchedule48Context(state);
    const h = getHelperAvailability48(v27);
    const a = getAvailableSchedule48Actions(sched, c);
    const o = computeSchedule48Outcomes(sched);
    return {
      cfg: c,
      helpers: h,
      actions: a,
      outcomes: o,
      dualSaved: isDualSaveAchieved(sched),
    };
  }, [state, v27, sched]);

  if (!sched || !cfg || !helpers) return null;

  const pct = Math.min(100, Math.round((sched.timeH / 48) * 100));
  const fatigued = sched.awakeHours > 20 || sched.energy < 20;
  const finished = sched.completed || sched.blackout || sched.timeH >= 48 || actions.length === 0;

  return (
    <View className="pointer-events-auto flex h-full flex-col justify-between px-4 pb-5 pt-2">
      <View className="shrink-0 rounded-2xl border border-amber-200/30 bg-[#0b1020]/92 p-3.5">
        <View className="flex items-center justify-between gap-2">
          <View className="flex items-center gap-1.5">
            <Clock size={14} color="#fde68a" />
            <Text className="text-sm font-bold text-amber-100">
              撞期的四十八小时 · 第 {sched.timeH} 小时
            </Text>
          </View>
          <View className="inline-flex items-center gap-1 rounded-full border border-white/18 bg-white/8 px-2.5 py-0.5">
            <MapPin size={11} color="#fde68a" />
            <Text className="text-xs text-white/90">{AREA_LABELS_48[sched.location]}</Text>
          </View>
        </View>

        <View className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-white/12">
          <View
            className="h-full rounded-full bg-amber-300"
            style={{ width: `${pct}%` }}
          />
        </View>

        <View className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          <Text className={fatigued ? 'font-semibold text-rose-300' : 'text-white/78'}>
            精力 {sched.energy} · 连续清醒 {sched.awakeHours}h{fatigued ? '（疲劳加倍）' : ''}
          </Text>
          <Text className="text-amber-200/90">手头资金 {sched.wealth}</Text>
        </View>

        <View className="mt-2.5 border-t border-white/10 pt-2">
          <View className="flex items-center gap-1.5">
            <Users size={12} color="#fde68a" />
            <Text className="text-xs font-semibold text-amber-200/90">可联动外援</Text>
          </View>
          <View className="mt-1.5 flex flex-wrap gap-1.5">
            <View
              className={`rounded-full border px-2.5 py-0.5 ${
                helpers.hasSu
                  ? 'border-emerald-300/50 bg-emerald-500/18 text-emerald-100'
                  : 'border-white/12 bg-white/5 text-white/45'
              }`}
            >
              <Text className="text-xs">苏晚晴：{helpers.hasSu ? '可接管模型' : '暂未就位'}</Text>
            </View>
            <View
              className={`rounded-full border px-2.5 py-0.5 ${
                helpers.hasJiang
                  ? 'border-emerald-300/50 bg-emerald-500/18 text-emerald-100'
                  : 'border-white/12 bg-white/5 text-white/45'
              }`}
            >
              <Text className="text-xs">江映月：{helpers.hasJiang ? '可接管破冰' : '暂未就位'}</Text>
            </View>
            <View
              className={`rounded-full border px-2.5 py-0.5 ${
                helpers.hasZhou
                  ? 'border-sky-300/45 bg-sky-500/16 text-sky-100'
                  : 'border-white/12 bg-white/5 text-white/45'
              }`}
            >
              <Text className="text-xs">周子昂：{helpers.hasZhou ? '校内可协作' : '暂不可用'}</Text>
            </View>
          </View>
        </View>

        <View className="mt-2 flex items-center justify-between border-t border-white/10 pt-2 text-xs">
          <Text className="text-white/75">
            商赛进度：{outcomes.guOutcome === 'GOLD' ? '冲击金奖' : outcomes.guOutcome === 'PASS' ? '稳保晋级' : '进行中'}
          </Text>
          <Text className="text-white/75">
            画展进度：{outcomes.linOutcome === 'HIT' ? '人气破冰' : outcomes.linOutcome === 'SAVED' ? '已守住展位' : '进行中'}
          </Text>
        </View>
      </View>

      <ScrollView scrollY className="my-2.5 min-h-0 flex-1">
        <View className="space-y-2 pb-2">
          {sched.blackout ? (
            <View className="rounded-2xl border border-rose-300/45 bg-rose-950/60 p-3.5">
              <Text className="block text-sm font-bold text-rose-100">体力透支昏倒</Text>
              <Text className="mt-1 block text-xs leading-relaxed text-white/80">
                连轴转耗空了最后一点精力，室友连夜把你送进了校医院，剩余日程被迫中断。
              </Text>
            </View>
          ) : null}

          {!finished ? (
            actions.map((act) => (
              <View
                key={act.taskId}
                className="rounded-2xl border border-white/18 bg-[#0c1224]/92 px-3.5 py-3 active:bg-white/12"
                onClick={() => onStepTask(act.taskId)}
              >
                <View className="flex items-center justify-between gap-2">
                  <Text className="text-xs font-bold text-white">{act.label}</Text>
                  <Text className="shrink-0 text-xs font-semibold text-amber-200">
                    {act.travelH > 0 ? `路途${act.travelH}h + ` : ''}
                    {act.durationH > 0 ? `${act.durationH}h` : '并行委派'}
                  </Text>
                </View>
                <Text className="mt-1 block text-xs leading-relaxed text-white/68">
                  {act.summary}
                </Text>
                <View className="mt-1.5 flex items-center justify-between text-xs text-white/52">
                  <Text>
                    {AREA_LABELS_48[act.area]} · H{String(act.startH).padStart(2, '0')}–H{String(act.endH).padStart(2, '0')}
                  </Text>
                  <Text>
                    精力 {act.energyDelta >= 0 ? `+${act.energyDelta}` : act.energyDelta}
                    {act.wealthDelta !== 0 ? ` · 资金 ${act.wealthDelta}` : ''}
                  </Text>
                </View>
              </View>
            ))
          ) : (
            <View className="rounded-2xl border border-emerald-300/40 bg-[#0d1d1c]/92 p-3.5">
              <View className="flex items-center gap-1.5">
                <ShieldCheck size={15} color="#a7f3d0" />
                <Text className="text-sm font-bold text-emerald-100">
                  {dualSaved ? '双线全部守住！' : '四十八小时日程已收官'}
                </Text>
              </View>
              <Text className="mt-1.5 block text-xs leading-relaxed text-white/80">
                已完成 {sched.completedTasks.length} 项调度
                {sched.invTraceLocked ? '，并成功锁定对公转账溯源回单。' : '。'}
              </Text>
            </View>
          )}

          {sched.log.length > 0 ? (
            <View className="rounded-2xl border border-white/12 bg-black/35 p-3">
              <Text className="block text-xs font-semibold text-white/60">已执行时间轴</Text>
              <View className="mt-1.5 space-y-1">
                {sched.log.slice(-6).map((item, idx) => (
                  <Text key={`slog_${idx}`} className="block text-xs text-white/75">
                    H{String(item.startH).padStart(2, '0')}–H{String(item.endH).padStart(2, '0')} · {item.label}
                  </Text>
                ))}
              </View>
            </View>
          ) : null}
        </View>
      </ScrollView>

      <View className="shrink-0">
        <View
          className={`flex items-center justify-center rounded-2xl py-3 ${
            finished || dualSaved ? 'bg-amber-300' : 'bg-white/12'
          }`}
          style={{
            background:
              finished || dualSaved
                ? 'linear-gradient(90deg, #fde68a 0%, #f59e0b 100%)'
                : 'rgba(255,255,255,0.12)',
          }}
          onClick={onComplete}
        >
          <Text
            className={`text-sm font-bold ${
              finished || dualSaved ? 'text-[#1c1306]' : 'text-white/90'
            }`}
          >
            {finished || dualSaved ? '结算四十八小时 · 进入善后窗口' : '提前结束调度并结算当前成果'}
          </Text>
        </View>
      </View>
    </View>
  );
});
