import assert from 'node:assert/strict';
import test from 'node:test';
import { ENDING_CARD_META } from '../src/game/ending-meta.ts';
import {
  continueFromFeedback,
  continueFromHearingSliceToNextSemester,
  createInitialSagaState,
  executeSceneChoice,
  finishPhaseDAndAdvanceSemester,
  openLocationInHub,
  rerollSetupState,
  startUniversityWithOpening,
  submitHearingPanel,
  updateHearingDraftSubmission,
} from '../src/game/engine.ts';
import { buildHearingSceneForNode, HEARING_EVIDENCE_DOCS } from '../src/game/hearing.ts';
import { getHotspotsForScene } from '../src/game/hotspots.ts';
import { buildPhoneFeedForSemester } from '../src/game/phone-feed.ts';
import {
  buildLocationScene,
  buildSemesterMilestone,
  ENDINGS_MAP,
  resolveCareerEnding,
  resolveGraduationEnding,
} from '../src/game/story.ts';
import type { EndingId, SagaState } from '../src/game/types.ts';

test('1. 离开地标不换事件：仅执行地标选项后才递增 locationVisits', () => {
  let state = createInitialSagaState('林晨');
  state = startUniversityWithOpening(state, 'open_solo');
  // 序章完成进入大一上 Hub
  state = executeSceneChoice(state, state.activeScene!.options[0].id);
  state = continueFromFeedback(state);
  assert.equal(state.phase, 'hub');
  assert.equal(state.locationVisits.dorm ?? 0, 0);

  // 第一次进宿舍，不选直接离开
  const opened1 = openLocationInHub(state, 'dorm');
  assert.equal(opened1.locationVisits.dorm ?? 0, 0);
  const firstSceneId = opened1.activeScene!.id;
  const firstLocation = opened1.activeScene!.location;

  // 模拟点「离开」回 Hub，再次进入宿舍，应仍是完全相同的首访事件
  const leftToHub: SagaState = {
    ...opened1,
    phase: 'hub',
    activeNodeId: null,
    activeScene: null,
  };
  const opened2 = openLocationInHub(leftToHub, 'dorm');
  assert.equal(opened2.activeScene!.id, firstSceneId);
  assert.equal(opened2.activeScene!.location, firstLocation);

  // 真正选择一个选项后，locationVisits 递增为 1，下一次进宿舍才会轮换到落日阳台
  const afterChoice = executeSceneChoice(opened2, opened2.activeScene!.options[0].id);
  assert.equal(afterChoice.locationVisits.dorm, 1);
  const backHub = continueFromFeedback(afterChoice);
  const opened3 = openLocationInHub(backHub, 'dorm');
  assert.notEqual(opened3.activeScene!.id, firstSceneId);
});

test('2. 28 个结局严格按 NO.00–NO.27 顺排，且 A_SLASH / C_SLIP 职业与海报一致', () => {
  const keys = Object.keys(ENDINGS_MAP) as EndingId[];
  assert.equal(keys.length, 28);
  keys.forEach((id, idx) => {
    const expectedSerial = `NO.${String(idx).padStart(2, '0')}`;
    assert.equal(
      ENDING_CARD_META[id].serial,
      expectedSerial,
      `ENDINGS_MAP index ${idx} (${id}) expected ${expectedSerial} but got ${ENDING_CARD_META[id].serial}`,
    );
  });

  // A_SLASH 即使同时勾选过 route_steady，职业去向也应匹配 CAREER_SLASH 而非 CAREER_STABLE
  const slashState = createInitialSagaState('测试');
  slashState.sideIncomeActive = true;
  slashState.stats.wealth = 72;
  slashState.stats.charm = 60;
  slashState.stats.academic = 60;
  slashState.stats.career = 55;
  slashState.flags.push('route_steady');
  assert.equal(resolveGraduationEnding(slashState), 'A_SLASH');
  assert.equal(resolveCareerEnding(slashState), 'CAREER_SLASH');

  // C_SLIP 毕业职业应为 CAREER_REBUILD，而非「安稳上岸」
  const slipState = createInitialSagaState('测试');
  slipState.stats.academic = 45;
  slipState.stats.career = 40;
  assert.equal(resolveGraduationEnding(slipState), 'C_SLIP');
  assert.equal(resolveCareerEnding(slipState), 'CAREER_REBUILD');
});

test('3. 说话人、画面对应、热区安全坐标与大三下夏夜文案一致性', () => {
  // 书桌与场景热区坐标严格位于 36%–68% 安全区间内
  for (const doc of Object.values(HEARING_EVIDENCE_DOCS)) {
    assert.ok(doc.xPercent >= 36 && doc.xPercent <= 68, `${doc.id} xPercent=${doc.xPercent} out of safe range`);
  }
  for (const [sid, skey] of [
    ['ms_sem5_intern', 'officeNightOvertime'],
    ['loc_art_1', 'artAlley'],
    ['loc_lib_1', 'library'],
  ] as const) {
    for (const hs of getHotspotsForScene(sid, 1, skey)) {
      assert.ok(hs.xPercent >= 34 && hs.xPercent <= 68, `${hs.id} xPercent=${hs.xPercent} out of safe range`);
    }
  }

  // 图书馆首访雨天分镜匹配雨夜书桌图
  const s1 = createInitialSagaState('林晨');
  s1.semester = 1;
  const libScene = buildLocationScene('library', s1);
  assert.equal(libScene.beats?.[1]?.sceneKey, 'libRainNightDesk');

  // 大一上公开课：陈思远隐藏立绘，脱稿最高分保留阶梯教室图
  const ms1 = buildSemesterMilestone(s1);
  assert.equal(ms1.beats?.[0]?.speakerName, '陈思远');
  assert.equal(ms1.beats?.[0]?.hideSprite, true);
  const shineOpt = ms1.options.find((o) => o.id === 'ms1_solo_shine')!;
  assert.equal(shineOpt.resolve!(s1).sceneKey, 'lectureHallMorning');

  // 大一下周五夜微信邀约明确标注「微信」附照
  const s2 = createInitialSagaState('林晨');
  s2.semester = 2;
  const coldOpen = buildHearingSceneForNode('hearing_cold_open', s2)!;
  assert.ok(coldOpen.beats?.[0]?.location?.includes('微信'));
  assert.ok(coldOpen.beats?.[0]?.sfxTag?.includes('微信'));

  // 大二上南苑剧场后台第 2 句使用 backstageGuitar 而非街边琴行
  const s3 = createInitialSagaState('林晨');
  s3.semester = 3;
  const liveScene = buildLocationScene('live', s3);
  assert.equal(liveScene.beats?.[1]?.sceneKey, 'backstageGuitar');

  // 大三上实习王主管隐藏夏柠立绘
  const s5 = createInitialSagaState('林晨');
  s5.semester = 5;
  s5.stats.career = 60;
  const ms5 = buildSemesterMilestone(s5);
  const wangBeat = ms5.beats?.find((b) => b.speakerName.includes('王主管'));
  assert.ok(wangBeat);
  assert.equal(wangBeat.hideSprite, true);

  // 大三下春学期不再错标「跨年」
  const s6 = createInitialSagaState('林晨');
  s6.semester = 6;
  const ms6 = buildSemesterMilestone(s6);
  assert.ok(!ms6.tag.includes('跨年') && !ms6.story.includes('跨年'));
  const feed6 = buildPhoneFeedForSemester(6, s6);
  for (const m of feed6.messages) {
    assert.ok(!m.preview.includes('跨年'), `Sem 6 phone msg still mentions 跨年: ${m.preview}`);
  }

  // 大四上创业止损文案衔接雨夜长街
  const s7 = createInitialSagaState('林晨');
  s7.semester = 7;
  s7.stats.career = 30;
  s7.stats.wealth = 20;
  const ms7 = buildSemesterMilestone(s7);
  const startupOpt = ms7.options.find((o) => o.id === 'ms7_startup_allin')!;
  const failRes = startupOpt.resolve!(s7);
  assert.equal(failRes.sceneKey, 'rainStreetRegret');
  assert.ok(failRes.story.includes('走出写字楼'));
});

test('4. 原引擎全八学期真实回放：NO.19 B_LONE《孤勇试炼场》、NO.23 C_SLIP《仓促的答卷》、B_BRUSH、C_ISLAND 均自然可达', () => {
  const runSmart = (seed: number, openId: string, mode: 'lone' | 'slip'): SagaState => {
    const subMode = mode === 'slip' ? 'slip' : seed % 3 === 0 ? 'lone' : seed % 3 === 1 ? 'island' : 'brush';
    let s = createInitialSagaState('林晨');
    for (let i = 0; i < seed % 4; i++) s = rerollSetupState(s);
    s = startUniversityWithOpening(s, '林晨', subMode === 'lone' ? 'open_club' : openId);
    s = executeSceneChoice(s, s.activeScene!.options[0].id);
    s = continueFromFeedback(s);

    for (let g = 0; g < 160 && s.phase !== 'ending'; g++) {
      if (s.phase === 'hub' && s.v27?.phase === 'D') {
        s = finishPhaseDAndAdvanceSemester(s).nextState;
        continue;
      }
      if (s.phase === 'hub') {
        const pass = [0, 36, 42, 48, 54, 58, 62, 66, 66][s.semester];
        const needAcad =
          subMode === 'slip'
            ? s.semester <= 6 && s.stats.academic < pass && s.stats.academic < 60
            : subMode === 'lone'
              ? s.semester <= 6 && s.stats.academic < Math.min(pass, 58)
              : subMode === 'island'
                ? s.stats.academic < 76
                : s.stats.academic < pass && s.stats.academic < 67;
        const locs = subMode === 'lone' || subMode === 'island' ? ['dorm', 'library', 'art', 'live'] : ['library', 'art', 'live', 'dorm'];
        let chosen: { opened: SagaState; optId: string } | null = null;
        let bestScore = -1e9;
        for (const loc of locs) {
          const opened = openLocationInHub(s, loc);
          const opts = opened.activeScene!.options.filter((o) => !o.require || o.require(opened));
          for (const opt of opts) {
            const st = opt.effects?.stats ?? {};
            const ac = st.academic ?? 0;
            const ca = st.career ?? 0;
            const nw = st.network ?? 0;
            const wl = st.wealth ?? 0;
            const aff = Object.values(opt.effects?.affinity ?? {}).reduce((a, b) => a + b, 0);
            const isChill =
              [
                'dorm_game',
                'dorm_late_game',
                'dorm_novel',
                'dorm_late_novel',
                'dorm_rest',
                'dorm_late_recover',
              ].includes(opt.id) ||
              opt.id.startsWith('dorm_v1_rest_') ||
              opt.id.startsWith('dorm_v2_sleepin_');
            const chillCnt = Math.max(
              s.v27?.dormCounters.chill ?? 0,
              (s.optionCounts?.dorm_game ?? 0) +
                (s.optionCounts?.dorm_late_game ?? 0) +
                (s.optionCounts?.dorm_novel ?? 0) +
                (s.optionCounts?.dorm_late_novel ?? 0) +
                (s.optionCounts?.dorm_rest ?? 0) +
                (s.optionCounts?.dorm_late_recover ?? 0),
            );
            const avoidChill = isChill && chillCnt >= 2;
            let sc = 0;
            if (subMode === 'lone') {
              sc = needAcad
                ? ac * 4 - Math.max(0, nw) * 10 - Math.max(0, ca) * 10 - Math.max(0, wl) * 6 - Math.max(0, aff) * 6 - (avoidChill ? 80 : 0)
                : -Math.max(0, ac) * 12 - Math.max(0, ca) * 12 - Math.max(0, nw) * 12 - Math.max(0, wl) * 12 - Math.max(0, aff) * 8 - (avoidChill ? 80 : 0);
            } else if (subMode === 'island') {
              const isRestOpt =
                ['dorm_rest', 'dorm_late_recover'].includes(opt.id) ||
                opt.id.startsWith('dorm_v1_rest_') ||
                opt.id.startsWith('dorm_v2_sleepin_');
              sc =
                s.stats.energy < 24 && isRestOpt
                  ? 120 - nw * 4
                  : needAcad
                    ? ac * 5 - nw * 10 - Math.max(0, aff) * 6 - (avoidChill ? 60 : 0)
                    : -nw * 12 - Math.max(0, aff) * 8 - (avoidChill ? 60 : 0);
            } else if (subMode === 'brush') {
              sc = needAcad
                ? ac * 4 - ca * 5 - (avoidChill ? 60 : 0)
                : (s.stats.network < 45 ? nw * 5 : -Math.max(0, aff) * 3) - Math.max(0, ca) * 6 - Math.max(0, wl) * 3 - (avoidChill ? 80 : 0);
            } else {
              sc = needAcad
                ? ac * 4 - ca * 6 - (avoidChill ? 50 : 0)
                : -Math.max(0, ac) * 5 - Math.max(0, ca) * 7 - (avoidChill ? 60 : 0);
            }
            if (sc > bestScore) {
              bestScore = sc;
              chosen = { opened, optId: opt.id };
            }
          }
        }
        s = executeSceneChoice(chosen!.opened, chosen!.optId);
        if (s.phase === 'feedback') s = continueFromFeedback(s);
      } else if (s.phase === 'scene' && s.activeScene) {
        const sid = s.activeScene.id;
        if (sid === 'hearing_s5_su_response') {
          s = continueFromHearingSliceToNextSemester(s);
        } else if (sid === 'hearing_s2_fork') {
          if (subMode === 'lone') {
            s = executeSceneChoice(s, 'hfork_attend_hearing');
            s = updateHearingDraftSubmission(s, 'focus_origin', { evidenceId: 'oral_only', purposeId: 'origin_sympathy' });
            s = updateHearingDraftSubmission(s, 'focus_presence', { evidenceId: 'oral_only', purposeId: 'presence_sympathy' });
            s = updateHearingDraftSubmission(s, 'focus_mechanism', { evidenceId: 'oral_only', purposeId: 'mech_sympathy' });
            s = submitHearingPanel(s);
          } else {
            const hasOldStreet = s.activeScene.options.some((o) => o.id === 'hfork_go_old_street');
            s = executeSceneChoice(
              s,
              hasOldStreet && subMode === 'slip' ? 'hfork_go_old_street' : 'hfork_stay_dorm_project',
            );
          }
        } else {
          const opts = s.activeScene.options.filter((o) => !o.require || o.require(s));
          let o = opts[opts.length - 1];
          if (subMode !== 'slip') {
            if (s.semester === 1) o = opts.find((x) => x.id === 'ms1_slack') ?? o;
            if (s.semester === 3) o = opts.find((x) => x.id === 'ms3_solo_money') ?? opts[0];
            if (s.semester === 4) o = opts.find((x) => x.id === 'ms4_solo_focus') ?? o;
            if (s.semester === 5) {
              o =
                opts.find((x) => x.id === (subMode === 'island' ? 'ms5_camp_grind' : 'ms5_camp_steady')) ??
                opts.find((x) => x.id === 'ms5_xia_ally') ??
                opts[0];
            }
            if (s.semester === 6) {
              o = opts.find((x) => x.id === (subMode === 'lone' ? 'ms6_solo_vow' : 'ms6_uncommitted')) ?? o;
            }
            if (s.semester === 7) o = opts.find((x) => x.id === 'ms7_tech_sp') ?? o;
          } else {
            if (s.semester === 1) o = opts.find((x) => x.id === 'ms1_slack') ?? o;
            if (s.semester === 3) o = opts.find((x) => x.id.includes('jiang') || x.id.includes('stage')) ?? opts[0];
            if (s.semester === 4) o = opts.find((x) => x.id.includes('lin')) ?? opts[0];
            if (s.semester === 5) o = opts.find((x) => x.id.includes('steady')) ?? o;
            if (s.semester === 6) o = opts.find((x) => x.id === 'ms6_solo_vow') ?? o;
            if (s.semester === 7) o = opts.find((x) => x.id === 'ms7_steady_compromise') ?? o;
          }
          s = executeSceneChoice(s, o.id);
          if (s.phase === 'feedback') s = continueFromFeedback(s);
        }
      }
    }
    return s;
  };

  let foundLone: SagaState | null = null;
  let foundBrush: SagaState | null = null;
  let foundIsland: SagaState | null = null;
  for (let seed = 0; seed < 260 && !(foundLone && foundBrush && foundIsland); seed++) {
    const r = runSmart(seed, 'open_solo', 'lone');
    if (r.endingId === 'B_LONE' && !foundLone) foundLone = r;
    if (r.endingId === 'B_BRUSH' && !foundBrush) foundBrush = r;
    if (r.endingId === 'C_ISLAND' && !foundIsland) foundIsland = r;
  }
  assert.ok(foundLone, 'Expected real 8-semester playthrough reaching NO.19 B_LONE');
  assert.ok(foundBrush, 'Expected real 8-semester playthrough reaching NO.18 B_BRUSH');
  assert.ok(foundIsland, 'Expected real 8-semester playthrough reaching NO.26 C_ISLAND');

  let foundSlip: SagaState | null = null;
  for (let seed = 0; seed < 260 && !foundSlip; seed++) {
    const r = runSmart(seed, 'open_art', 'slip');
    if (r.endingId === 'C_SLIP') foundSlip = r;
  }
  assert.ok(foundSlip, 'Expected real 8-semester playthrough reaching NO.23 C_SLIP');
  assert.equal(foundSlip.endingId, 'C_SLIP');
  assert.equal(foundSlip.careerEndingId, 'CAREER_REBUILD');
});

test('5. v22 回归护栏：5 张典藏人物海报 URL、BGM 章节级连贯防切歌、零 (3/3) 剧透分数', async () => {
  const { getCharacterPosterUrl } = await import('../src/game/assets.ts');
  const { resolveActiveBgmTrack } = await import('../src/game/audio.ts');
  const { readFileSync, existsSync } = await import('node:fs');

  for (const id of ['su', 'lin', 'gu', 'jiang', 'xia'] as const) {
    const url = getCharacterPosterUrl(id);
    assert.ok(url.startsWith('./assets/'), `Missing local bundled character poster path for ${id}: ${url}`);
    assert.ok(
      existsSync(new URL(`../public/${url.replace(/^\.\//, '')}`, import.meta.url)),
      `Character poster file missing on disk for ${id}: ${url}`,
    );
  }

  // 打开常规弹窗（人物档案 / 结局录 / 手机 / 时间树 / 设置 / 偶遇列表）绝不打断当前旋律
  const st = createInitialSagaState('林晨');
  st.phase = 'scene';
  st.semester = 2;
  st.activeScene = buildHearingSceneForNode('hearing_s1_desk', st)!;
  assert.equal(
    resolveActiveBgmTrack({ viewMode: 'play', activeModal: 'none', state: st, currentTrackId: 'campusDay' }),
    'tensionStorm',
  );
  for (const modal of ['relations', 'endings', 'encounters', 'phone', 'tree', 'settings', 'backlog']) {
    assert.equal(
      resolveActiveBgmTrack({
        viewMode: 'play',
        activeModal: modal,
        state: st,
        currentTrackId: 'tensionStorm',
      }),
      'tensionStorm',
      `Opening modal ${modal} must NOT interrupt active BGM`,
    );
  }
  // 同一场景内切换分镜图（例如图书馆雨夜自习桌）绝不中途切歌
  st.semester = 1;
  st.activeScene = buildLocationScene('library', st);
  const trackBeat0 = resolveActiveBgmTrack({
    viewMode: 'play',
    activeModal: 'none',
    state: st,
    currentTrackId: 'campusDay',
    currentBeatSceneKey: 'library',
  });
  const trackBeat1 = resolveActiveBgmTrack({
    viewMode: 'play',
    activeModal: 'none',
    state: st,
    currentTrackId: trackBeat0,
    currentBeatSceneKey: 'libRainNightDesk',
  });
  assert.equal(trackBeat0, trackBeat1, 'Mid-scene beat change must NOT cut BGM');

  // 反馈过渡页延续当前曲目，绝不 3 秒切歌再切回
  const fbState: SagaState = {
    ...st,
    phase: 'feedback',
    activeFeedback: {
      title: '雨夜同行',
      location: '便利店',
      sceneKey: 'convenienceInside',
      story: '测试回响',
      hints: [],
      nextPhase: 'hub',
    },
  };
  assert.equal(
    resolveActiveBgmTrack({
      viewMode: 'play',
      activeModal: 'none',
      state: fbState,
      currentTrackId: 'warmCompanion',
    }),
    'warmCompanion',
    'Feedback screen should preserve currentTrackId unless entering finale',
  );

  // 关键界面文件不得出现 (3/3) / (2/3) / 5/5 / 已选 X/Y / 线索 X/Y 等显式进度剧透提示
  const codexSrc = readFileSync(new URL('../src/components/character-codex-modal.tsx', import.meta.url), 'utf8');
  const hearingPanelSrc = readFileSync(new URL('../src/components/hearing-slice-panels.tsx', import.meta.url), 'utf8');
  const challengeSrc = readFileSync(new URL('../src/components/stage-challenge-panel.tsx', import.meta.url), 'utf8');
  assert.ok(!/(\}|\d)\/3\b/.test(codexSrc), 'character-codex-modal must not show /3 fraction');
  assert.ok(!codexSrc.includes('CHARACTER_REGISTRY.length}'), 'character-codex-modal must not show X/5 fraction');
  assert.ok(!/(\}|\d)\/3\b/.test(hearingPanelSrc), 'hearing-slice-panels must not show /3 fraction');
  assert.ok(
    !challengeSrc.includes('/${requiredCount}') && !challengeSrc.includes('/{requiredCount}'),
    'stage-challenge-panel must not show X/Y fraction',
  );
});

test('6. v24 低功耗架构护栏：结构化深拷贝隔离、人物档案引用相等防重绘、GPU 零重绘动画与去冗余双背景', async () => {
  const { cloneSagaState, createEmptyCharacterArchive, mergeStateIntoCharacterArchive } = await import(
    '../src/game/engine.ts'
  );
  const { readFileSync } = await import('node:fs');

  // 1) cloneSagaState 既隔离全部可变集合，又复用不可变快照对象（零重复 JSON 序列化）
  let s = createInitialSagaState('林晨');
  s = startUniversityWithOpening(s, '林晨', 'open_solo');
  const cloned = cloneSagaState(s);
  assert.notEqual(cloned, s);
  assert.notEqual(cloned.flags, s.flags);
  assert.notEqual(cloned.stats, s.stats);
  assert.notEqual(cloned.characters.su.keepsakes, s.characters.su.keepsakes);
  assert.equal(cloned.treeSnapshots[0], s.treeSnapshots[0], 'Immutable TreeNodeSnapshot should be structurally shared');
  cloned.flags.push('mutated_only_in_clone');
  cloned.stats.academic = 99;
  assert.ok(!s.flags.includes('mutated_only_in_clone'));
  assert.notEqual(s.stats.academic, 99);

  // 2) mergeStateIntoCharacterArchive 在无新增变化时严格返回原对象引用（零 React 重绘、零落盘）
  const emptyArch = createEmptyCharacterArchive();
  const merged1 = mergeStateIntoCharacterArchive(emptyArch, s);
  const merged2 = mergeStateIntoCharacterArchive(merged1, s);
  assert.equal(merged2, merged1, 'Unchanged character archive merge must preserve reference equality');

  // 3) GPU 与主线程低功耗静态护栏
  const cssSrc = readFileSync(new URL('../src/app.css', import.meta.url), 'utf8');
  const hangoutSrc = readFileSync(new URL('../src/components/hangout-overlay.tsx', import.meta.url), 'utf8');
  const codexSrc = readFileSync(new URL('../src/components/character-codex-modal.tsx', import.meta.url), 'utf8');
  const indexSrc = readFileSync(new URL('../src/pages/index/index.tsx', import.meta.url), 'utf8');

  const cssRulesOnly = cssSrc.replace(/\/\*[\s\S]*?\*\//g, '');
  assert.ok(!cssRulesOnly.includes('box-shadow:'), 'app.css must not use box-shadow in continuous animations');
  assert.ok(!cssRulesOnly.includes('dashed'), 'app.css must not scale dashed borders on fireworks');
  assert.ok(cssRulesOnly.includes('contain: layout style'), 'app.css must isolate atmosphere with CSS containment');
  assert.ok(cssRulesOnly.includes('.vn-camera-drift'), 'app.css must provide cinema camera drift for stage backgrounds');
  assert.ok(cssRulesOnly.includes('.vn-sprite-breathe'), 'app.css must decouple sprite breathing from entrance animation');
  assert.ok(cssRulesOnly.includes('.vn-sunbeam'), 'app.css must include GPU-only sunbeam light shaft');
  assert.ok(cssRulesOnly.includes('.vn-anim-paused'), 'app.css must support zero-cost animation pause behind modals');
  assert.ok(
    !hangoutSrc.includes("from '@/components/stable-stage-bg'"),
    'HangoutOverlay must reuse single root StableStageBg',
  );
  assert.ok(!codexSrc.includes('filter:'), 'CharacterCodexModal must not use heavy CSS filter pass');
  assert.ok(!indexSrc.includes('setStorageSync'), 'IndexPage must delegate persistence to async storage module');
  assert.ok(indexSrc.split('\n').length < 1500, 'IndexPage should stay cleanly modularized under 1500 lines');
});

test('7. v25 电影动态与全场景角色入镜护栏：24 张新增 CG 全注册全挂载、176 张独立原画、零无角色空镜', async () => {
  const { GAME_ASSETS } = await import('../src/game/assets.ts');
  const { buildOpeningPrologueScene, buildLocationScene, buildSemesterMilestone } = await import('../src/game/story.ts');
  const { buildHearingSceneForNode, buildAbsentHearingVerdict, ensureHearingState } = await import('../src/game/hearing.ts');
  const { readFileSync, existsSync } = await import('node:fs');

  const v25Keys = [
    'day1Dorm404Open',
    'ms1ChenPptClash',
    'careerAlumniCoffee',
    'guBackstagePitch',
    'guWhiteboardModel',
    'mcSoloCampusRain',
    'ms5WangPressure',
    'ms6StarwaveEve',
    'ms7FinalPanel',
    'xiaMidnightOffice',
    'zhouBalconySoda',
    'suStacksAfternoon',
    'linCatTerrace',
    'xiaSubwayEarbuds',
    'mcSoloLibraryDesk',
    'ms3StageBlackout',
    'hearingPanelVerdict',
    'zhouMorningCorridor',
    'mcCanteenDormCrew',
    'suRainLampDebug',
    'linDarkroomRed',
    'jiangVinylCorner',
    'jiangMusicAlley',
    'labServerZhou',
  ] as const;

  for (const key of v25Keys) {
    const url = GAME_ASSETS.cgs[key];
    assert.ok(url && url.startsWith('./assets/'), `v25 CG ${key} must be registered with local bundled asset path: ${url}`);
    assert.ok(
      existsSync(new URL(`../public/${url.replace(/^\.\//, '')}`, import.meta.url)),
      `v25 CG file missing on disk: ${url}`,
    );
  }

  const allUniqueImages = new Set<string>([
    ...Object.values(GAME_ASSETS.scenes),
    ...Object.values(GAME_ASSETS.cgs),
    ...Object.values(GAME_ASSETS.endingPosters),
    ...Object.values(GAME_ASSETS.characterPosters),
    ...Object.values(GAME_ASSETS.avatars),
    ...Object.values(GAME_ASSETS.sprites),
    ...Object.values(GAME_ASSETS.happySprites),
    ...Object.values(GAME_ASSETS.worriedSprites),
  ]);
  assert.equal(allUniqueImages.size, 178, 'GAME_ASSETS should contain exactly 178 unique images after v27.1');

  const isNarrator = (n?: string) => !n || n.includes('旁白') || n.includes('系统') || n.includes('提示');
  const isNonCast = (n?: string) => Boolean(n && /陈思远|王主管|老赵|陆明哲|教授|老师|评委|学长|老板|经理|路人/.test(n));

  const emptyBeats: string[] = [];
  const usedV25 = new Set<string>();
  const cgMap = GAME_ASSETS.cgs as Record<string, string>;

  const auditScene = (label: string, sc: ReturnType<typeof buildLocationScene> | null) => {
    if (!sc) return;
    if (sc.cgKey) {
      assert.ok(cgMap[sc.cgKey], `${label}: invalid scene.cgKey=${sc.cgKey}`);
      if ((v25Keys as readonly string[]).includes(sc.cgKey)) usedV25.add(sc.cgKey);
    }
    (sc.beats ?? []).forEach((b, idx) => {
      const cg = b.cgKey || sc.cgKey;
      if (b.cgKey) {
        assert.ok(cgMap[b.cgKey], `${label} beat#${idx}: invalid cgKey=${b.cgKey}`);
        if ((v25Keys as readonly string[]).includes(b.cgKey)) usedV25.add(b.cgKey);
      }
      const spriteShown = !cg && !isNarrator(b.speakerName) && !isNonCast(b.speakerName) && !b.hideSprite;
      if (!cg && !spriteShown) {
        emptyBeats.push(`${label} beat#${idx} (${b.speakerName})`);
      }
    });
    (sc.options ?? []).forEach((opt) => {
      try {
        const res = opt.resolve?.(createInitialSagaState('林晨'));
        if (res?.cgKey) {
          assert.ok(cgMap[res.cgKey], `${label} opt ${opt.id}: invalid cgKey=${res.cgKey}`);
          if ((v25Keys as readonly string[]).includes(res.cgKey)) usedV25.add(res.cgKey);
        }
      } catch {
        // option resolve may rely on contextual flags
      }
    });
  };

  for (const p of ['open_solo', 'open_library', 'open_club', 'open_venture'] as const) {
    auditScene(`prologue:${p}`, buildOpeningPrologueScene(createInitialSagaState('林晨'), p));
  }
  for (let sem = 1; sem <= 8; sem += 1) {
    for (const mode of ['default', 'intern'] as const) {
      const st = createInitialSagaState('林晨');
      st.semester = sem;
      if (mode === 'intern') {
        st.internUnlocked = true;
        st.stats.academic = 85;
        st.stats.career = 85;
        st.characters.xia.unlocked = true;
        st.characters.xia.windowStatus = 'saved';
        st.characters.su.affinity = 60;
      }
      auditScene(`ms_sem${sem}_${mode}`, buildSemesterMilestone(st));
    }
  }
  for (const nid of ['hearing_cold_open', 'hearing_s1_desk', 'hearing_s2_fork', 'hearing_s3_panel', 'hearing_s4_zero_review', 'hearing_s5_su_response']) {
    const st = createInitialSagaState('林晨');
    st.semester = 2;
    const h = ensureHearingState(st);
    h.currentVerdict = buildAbsentHearingVerdict('old_street', [], true);
    auditScene(`hearing:${nid}`, buildHearingSceneForNode(nid, st));
  }
  for (const loc of ['dorm', 'library', 'art', 'venture', 'live', 'career'] as const) {
    for (let sem = 1; sem <= 8; sem += 1) {
      for (let v = 0; v < 3; v += 1) {
        for (const variantMode of ['normal', 'missed', 'intern'] as const) {
          const st = createInitialSagaState('林晨');
          st.semester = sem;
          st.locationVisits[loc] = v;
          if (variantMode === 'missed') {
            Object.values(st.characters).forEach((c) => {
              c.windowStatus = 'missed';
            });
          }
          if (variantMode === 'intern') {
            st.internUnlocked = true;
            st.characters.xia.unlocked = true;
          }
          auditScene(`loc:${loc}:s${sem}:v${v}:${variantMode}`, buildLocationScene(loc, st));
        }
      }
    }
  }

  assert.deepEqual(emptyBeats, [], `Found empty-character beats: ${emptyBeats.join(', ')}`);
  assert.equal(usedV25.size, 24, `All 24 v25 CGs must be wired into reachable story/location/hearing scenes`);

  // 电影模式动态层必须置于暗角渐变之上（z-10），且设置弹窗打开时舞台保持鲜活运行
  const atmoSrc = readFileSync(new URL('../src/components/stage-atmosphere.tsx', import.meta.url), 'utf8');
  const indexSrc = readFileSync(new URL('../src/pages/index/index.tsx', import.meta.url), 'utf8');
  assert.ok(atmoSrc.includes('z-10 overflow-hidden'), 'SceneAtmosphere must render at z-10 above gradient scrims');
  assert.ok(atmoSrc.includes('export const LiveStageSprite'), 'LiveStageSprite must be exported with decoupled breathe layer');
  assert.ok(
    indexSrc.includes("activeModal !== 'none' && activeModal !== 'settings'"),
    'Stage animations must stay live behind SettingsModal so motion-mode changes are immediately visible',
  );
});

test('14. 安全姓名拼字盘：3,456 组纯中文组合零重复、零撞名、零敏感词且已彻底移除自由输入框', async () => {
  const { readFileSync } = await import('node:fs');
  const {
    DEFAULT_PLAYER_NAME,
    isAllowedSafeName,
    pickRandomSafeName,
    RESERVED_CAST_NAMES,
    SAFE_ALL_GIVEN_NAMES,
    SAFE_DOUBLE_GIVEN_NAMES,
    SAFE_SINGLE_GIVEN_NAMES,
    SAFE_SURNAMES,
    sanitizeSafePlayerName,
    splitSafePlayerName,
    TOTAL_SAFE_NAME_COMBINATIONS,
  } = await import('../src/game/name-picker.ts');

  assert.equal(SAFE_SURNAMES.length, 48);
  assert.equal(SAFE_SINGLE_GIVEN_NAMES.length, 24);
  assert.equal(SAFE_DOUBLE_GIVEN_NAMES.length, 48);
  assert.equal(SAFE_ALL_GIVEN_NAMES.length, 72);
  assert.equal(TOTAL_SAFE_NAME_COMBINATIONS, 48 * 72);
  assert.equal(new Set(SAFE_SURNAMES).size, SAFE_SURNAMES.length, 'Surnames must be unique');
  assert.equal(
    new Set(SAFE_ALL_GIVEN_NAMES).size,
    SAFE_ALL_GIVEN_NAMES.length,
    'Given names must be unique',
  );

  // 全部 3,456 组必须为纯中文 2~3 字、不与游戏角色重名、不含平台高敏/人物名组合
  const FORBIDDEN_COMBOS = new Set([
    ...RESERVED_CAST_NAMES,
    '张一鸣',
    '刘鹤轩',
    '秦朗',
    '黄安',
  ]);
  let comboCount = 0;
  for (const s of SAFE_SURNAMES) {
    assert.match(s, /^[\u4e00-\u9fa5]$/, `Invalid surname: ${s}`);
    for (const g of SAFE_ALL_GIVEN_NAMES) {
      assert.match(g, /^[\u4e00-\u9fa5]{1,2}$/, `Invalid given name: ${g}`);
      const full = `${s}${g}`;
      assert.ok(!FORBIDDEN_COMBOS.has(full), `Forbidden combo found: ${full}`);
      assert.equal(isAllowedSafeName(full), true, `Combo should be allowed: ${full}`);
      assert.deepEqual(splitSafePlayerName(full), { surname: s, givenName: g });
      comboCount += 1;
    }
  }
  assert.equal(comboCount, 3456);

  // 非法输入 / 敏感词 / 特殊字符 / 外链 / 撞名均必须被回退为默认「林晨」
  for (const bad of ['', '   ', '12345', 'vx1380000', '苏晚晴', '林鹿鸣', '张一鸣', '测试敏感词', 'abc']) {
    assert.equal(isAllowedSafeName(bad), false, `Must reject: ${bad}`);
    assert.equal(sanitizeSafePlayerName(bad), DEFAULT_PLAYER_NAME, `Must fallback to default: ${bad}`);
  }

  for (let i = 0; i < 40; i++) {
    const picked = pickRandomSafeName(DEFAULT_PLAYER_NAME);
    assert.equal(isAllowedSafeName(picked), true, `Random name must be allowed: ${picked}`);
  }

  // 确认建档页已彻底移除自由文本 <Input / <Textarea
  const setupSrc = readFileSync(
    new URL('../src/components/title-setup-screens.tsx', import.meta.url),
    'utf8',
  );
  assert.equal(setupSrc.includes('<Input'), false, 'SetupScreen must not render free-text <Input>');
  assert.equal(setupSrc.includes('<Textarea'), false, 'SetupScreen must not render <Textarea>');
  assert.ok(setupSrc.includes('自选拼字'), 'SetupScreen must expose the safe surname+given-name picker');
});


