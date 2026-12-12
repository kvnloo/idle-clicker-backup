// Shared across titles. Only allow channels explicitly cleared for external analytics.
const noop = () => {};
const loadSDK = async () => (await import('./vendor/GameAnalytics.esm.js')).gameanalytics.GameAnalytics;
export async function studio(c, load = loadSDK) {
  if (c.enabled !== true || c.consent !== true || !['fly','itch'].includes(c.channel) || !c.gameKey || !c.gameSecret || !c.game || !c.version) return noop;
  try {
    const ga = await load();
    ga.configureBuild(`${c.game}:${c.version}`);
    ga.configureAvailableCustomDimensions01(['fly','itch']);
    ga.setCustomDimension01(c.channel);
    ga.initialize(c.gameKey,c.gameSecret);
    return (type, data={}) => {
      try {
        if (type === 'tab' && Number.isInteger(data.tab)) ga.addProgressionEvent(2, 'unlock', `tier_${data.tab}`);
        if (type === 'prestige' && Number.isFinite(data.n)) ga.addDesignEvent('progress:prestige',data.n);
        if (type === 'ach' && /^[a-zA-Z0-9_-]{1,32}$/.test(String(data.id))) ga.addDesignEvent(`achievement:${data.id}`);
        if (/^ad_(offer|start|complete|skip)$/.test(type) && /^[a-z]{1,24}$/.test(data.pl || '')) ga.addDesignEvent(`reward:${type.slice(3)}:${data.pl}`);
      } catch { /* Gameplay must not depend on telemetry. */ }
    };
  } catch { return noop; }
}
