export const INTERVAL_DAYS = [0, 1, 3, 7, 14];

export function schedule(previous = {}, correct, now = Date.now()) {
  const stage = correct ? Math.min((previous.stage || 0) + 1, 4) : 0;
  return {
    stage,
    nextReview: new Date(now + INTERVAL_DAYS[stage] * 86400000).toISOString(),
    lastReview: new Date(now).toISOString()
  };
}

export function isDue(record, now = Date.now()) {
  return !record?.nextReview || Date.parse(record.nextReview) <= now;
}
