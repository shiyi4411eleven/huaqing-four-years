import type { SceneHotspot } from './types';

/**
 * 严格按「实际展示画面 sceneKey」绑定的实景探索热区：
 * - 绝不再靠宽泛的 sceneId 前缀匹配，杜绝便利店出现图书馆错题本、暗房出现室外橘猫等空间穿帮！
 * - 大一下课题署名复核会的书桌核验已收口至 HearingDeskPanel，不在此重复。
 */
export function getHotspotsForScene(
  sceneId: string,
  semester: number,
  activeSceneKey?: string,
): SceneHotspot[] {
  // 1. EP.05 大厂深夜工区：仅在工区画面下出现系统审计线索
  if (
    sceneId === 'ms_sem5_intern' &&
    (!activeSceneKey || activeSceneKey === 'officeNightOvertime' || activeSceneKey === 'techOffice')
  ) {
    return [
      {
        id: 'ev_tech_cfg',
        label: '🖥️ 查配置中心变更日志',
        xPercent: 36,
        yPercent: 34,
        inspectTitle: '审计线索 ① · 配置中心变更记录',
        inspectText:
          '上线前十分钟，有一个工号绕过双人复核直接把网关超时阈值从 800ms 改成了 120ms——工号对应的正是王主管本人。',
        inspectSceneKey: 'officeNightOvertime',
        speakerId: 'xia',
        mood: 'normal',
        isEvidence: true,
        bonusEffects: { stats: { career: 3 }, trust: { xia: 4 } },
      },
      {
        id: 'ev_tech_alert',
        label: '📟 查灰度拦截告警',
        xPercent: 66,
        yPercent: 38,
        inspectTitle: '审计线索 ② · 压测告警与强制发布记录',
        inspectText:
          '系统原本已经自动拦截了异常发版，是王主管在群里发了强制跳过灰度的指令。这条只读日志谁也删不掉。',
        inspectSceneKey: 'techOffice',
        speakerId: 'mc',
        mood: 'happy',
        isEvidence: true,
        bonusEffects: { stats: { career: 3 }, trust: { xia: 4 } },
      },
    ];
  }

  // 2. 银杏老街室外：仅当画面确实为红砖老街室外（artAlley / springAlley）时出现橘猫与画室热区
  if (
    sceneId.startsWith('loc_art') &&
    (activeSceneKey === 'artAlley' || activeSceneKey === 'springAlley')
  ) {
    return [
      {
        id: `hs_art_cat_${semester}`,
        label: '🐱 树下橘猫“胖总”',
        xPercent: 36,
        yPercent: 45,
        inspectTitle: '红砖墙根晒太阳的校猫“胖总”',
        inspectText:
          '你蹲下身轻轻挠了挠它圆滚滚的下巴，大橘发出拖拉机一样的呼噜声。林鹿鸣举着胶片机小声感叹：“天哪，你居然一次就把它撸服了！”',
        inspectCgKey: 'linCat',
        speakerId: 'lin',
        mood: 'happy',
        bonusEffects: { stats: { charm: 2, energy: 4 }, affinity: { lin: 3 } },
      },
      {
        id: `hs_art_studio_${semester}`,
        label: '🎨 老街红砖画室',
        xPercent: 66,
        yPercent: 35,
        inspectTitle: '老街深处的林鹿鸣画室',
        inspectText:
          '画架上摊着刚起稿的《华清四季》水彩绘本，角落的草稿箱里压着十几张废稿——原来她没告诉任何人，自己每天都在熬夜重画。',
        inspectSceneKey: 'artStudioInside',
        speakerId: 'lin',
        mood: 'normal',
        bonusEffects: { trust: { lin: 3 } },
      },
    ];
  }

  // 3. 图书馆三楼窗边：仅当画面确实为图书馆三楼（library / librarySunset）时才出现蓝墨批注本
  if (
    sceneId.startsWith('loc_lib') &&
    (activeSceneKey === 'library' || activeSceneKey === 'librarySunset')
  ) {
    return [
      {
        id: `hs_lib_note_${semester}`,
        label: '📖 蓝墨批注草稿',
        xPercent: 38,
        yPercent: 38,
        inspectTitle: '窗边桌角压着的高数错题本',
        inspectText:
          '扉页用极工整的楷体写着公式推导，夹着一片压平的银杏书签——字迹秀气而克制，一看就是苏晚晴随手留下的。',
        inspectSceneKey: 'librarySunset',
        speakerId: 'su',
        mood: 'normal',
        bonusEffects: { stats: { academic: 2 }, trust: { su: 2 } },
      },
    ];
  }

  return [];
}
