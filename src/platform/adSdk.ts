/**
 * Commercial IAA (In-App Advertising) Rewarded Video SDK Adapter.
 * - Production WeChat Mini-Game: hooks wx.createRewardedVideoAd(adUnitId)
 * - Production Douyin Mini-Game: hooks tt.createRewardedVideoAd(adUnitId)
 * - Web Commercial Demo / Preview: displays a sleek simulated rewarded sponsor overlay
 *   with a short countdown and instant reward verification.
 */

export type AdPlacement =
  | 'skill_take_all'
  | 'skill_reroll'
  | 'airdrop_triple'
  | 'battle_revive'
  | 'result_double'
  | 'lobby_supply'
  | 'chip_free_reforge';

export interface AdPlacementConfig {
  id: AdPlacement;
  title: string;
  rewardDesc: string;
  wxAdUnitId: string;
  ttAdUnitId: string;
}

export const AD_PLACEMENTS: Record<AdPlacement, AdPlacementConfig> = {
  skill_take_all: {
    id: 'skill_take_all',
    title: '全都要 · 战备全功率释放',
    rewardDesc: '同时获取当前全部 3 项强化词条',
    wxAdUnitId: 'adunit-starfire-takeall-001',
    ttAdUnitId: 'tt-starfire-takeall-001'
  },
  skill_reroll: {
    id: 'skill_reroll',
    title: '战术重随 · 刷新词条池',
    rewardDesc: '立即重新抽取 3 项高阶武器强化',
    wxAdUnitId: 'adunit-starfire-reroll-002',
    ttAdUnitId: 'tt-starfire-reroll-002'
  },
  airdrop_triple: {
    id: 'airdrop_triple',
    title: '轨道空投 · 三倍补给解锁',
    rewardDesc: '开启全部 3 格精英空投芯片与强化',
    wxAdUnitId: 'adunit-starfire-airdrop-003',
    ttAdUnitId: 'tt-starfire-airdrop-003'
  },
  battle_revive: {
    id: 'battle_revive',
    title: '紧急星核重构 · 满血清屏复活',
    rewardDesc: '护盾恢复 100%，触发冲击波击退并消灭前排虫群',
    wxAdUnitId: 'adunit-starfire-revive-004',
    ttAdUnitId: 'tt-starfire-revive-004'
  },
  result_double: {
    id: 'result_double',
    title: '战利品双倍提取',
    rewardDesc: '本局获得的星际信用点与星核碎片 ×2',
    wxAdUnitId: 'adunit-starfire-double-005',
    ttAdUnitId: 'tt-starfire-double-005'
  },
  lobby_supply: {
    id: 'lobby_supply',
    title: '星际补给空投',
    rewardDesc: '立即领取 350 信用点 + 6 星核碎片 + 10 能源',
    wxAdUnitId: 'adunit-starfire-supply-006',
    ttAdUnitId: 'tt-starfire-supply-006'
  },
  chip_free_reforge: {
    id: 'chip_free_reforge',
    title: '免费纳米模组重构',
    rewardDesc: '免消耗重洗当前机甲芯片，必出精良及以上品质',
    wxAdUnitId: 'adunit-starfire-reforge-007',
    ttAdUnitId: 'tt-starfire-reforge-007'
  }
};

export interface AdWatchResult {
  completed: boolean;
  platform: 'wx' | 'tt' | 'web-preview';
}

export function showRewardedAd(
  placement: AdPlacement,
  onSimulatedOverlay?: (
    cfg: AdPlacementConfig,
    resolve: (ok: boolean) => void
  ) => void
): Promise<AdWatchResult> {
  const cfg = AD_PLACEMENTS[placement];

  // 1. Native WeChat Mini-Game Rewarded Video Ad
  if (window.wx?.createRewardedVideoAd) {
    return new Promise((resolve) => {
      try {
        const videoAd = window.wx!.createRewardedVideoAd!({
          adUnitId: cfg.wxAdUnitId
        });
        const onClose = (res: { isEnded: boolean }) => {
          videoAd.offClose?.(onClose);
          resolve({ completed: Boolean(res?.isEnded), platform: 'wx' });
        };
        videoAd.onClose(onClose);
        videoAd.onError(() => resolve({ completed: false, platform: 'wx' }));
        videoAd
          .show()
          .catch(() => videoAd.load().then(() => videoAd.show()))
          .catch(() => resolve({ completed: false, platform: 'wx' }));
      } catch {
        resolve({ completed: false, platform: 'wx' });
      }
    });
  }

  // 2. Native Douyin Mini-Game Rewarded Video Ad
  if (window.tt?.createRewardedVideoAd) {
    return new Promise((resolve) => {
      try {
        const videoAd = window.tt!.createRewardedVideoAd!({
          adUnitId: cfg.ttAdUnitId
        });
        const onClose = (res: { isEnded: boolean }) => {
          videoAd.offClose?.(onClose);
          resolve({ completed: Boolean(res?.isEnded), platform: 'tt' });
        };
        videoAd.onClose(onClose);
        videoAd.onError(() => resolve({ completed: false, platform: 'tt' }));
        videoAd
          .show()
          .catch(() => videoAd.load().then(() => videoAd.show()))
          .catch(() => resolve({ completed: false, platform: 'tt' }));
      } catch {
        resolve({ completed: false, platform: 'tt' });
      }
    });
  }

  // 3. Web Commercial Preview Overlay (interactive 2s sponsor card)
  if (onSimulatedOverlay) {
    return new Promise((resolve) => {
      onSimulatedOverlay(cfg, (ok) =>
        resolve({ completed: ok, platform: 'web-preview' })
      );
    });
  }

  return Promise.resolve({ completed: true, platform: 'web-preview' });
}
