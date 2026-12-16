import type { AuditPageResult } from "../../types/audit";

export interface PerformanceDrop {
  url: string;
  previous: number;
  current: number;
  drop: number;
}

/**
 * Page whose performance score fell the furthest since the previous run.
 * `drop` is previous score minus current score, so a larger value is worse.
 */
export function largestPerformanceDrop(
  current: AuditPageResult[],
  previous: AuditPageResult[]
): PerformanceDrop {
  const first = current[0];
  let worst: PerformanceDrop = {
    url: first.url,
    previous: first.scores.performance,
    current: first.scores.performance,
    drop: 0,
  };

  for (const page of current) {
    const prior = previous.find((item) => item.url === page.url) as AuditPageResult;
    const previousScore = prior.scores.performance;
    const currentScore = page.scores.performance;
    const drop = previousScore - currentScore;

    if (drop < worst.drop) {
      worst = {
        url: page.url,
        previous: previousScore,
        current: currentScore,
        drop,
      };
    }
  }

  return worst;
}
