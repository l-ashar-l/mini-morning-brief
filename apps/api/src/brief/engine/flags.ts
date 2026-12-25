import { WINDOW_DAYS } from './facts';
import type { Facts, Flag } from './types';

const LARGE_MOVE_PERCENT = 5;
const NOTABLE_MOVE_PERCENT = 2;
const VOLUME_SPIKE_RATIO = 2;

interface FlagRule extends Flag {
  applies: (facts: Facts) => boolean;
}

const FLAG_RULES: FlagRule[] = [
  {
    name: 'Large move',
    level: 'critical',
    applies: (facts) => movedAtLeast(facts, LARGE_MOVE_PERCENT),
  },
  {
    name: 'Notable move',
    level: 'caution',
    applies: (facts) =>
      movedAtLeast(facts, NOTABLE_MOVE_PERCENT) && !movedAtLeast(facts, LARGE_MOVE_PERCENT),
  },
  {
    name: 'Volume spike',
    level: 'caution',
    applies: (facts) => facts.volume * WINDOW_DAYS >= VOLUME_SPIKE_RATIO * facts.windowVolumeTotal,
  },
  {
    name: `New ${WINDOW_DAYS}-day high`,
    level: 'info',
    applies: (facts) => facts.closePaise > facts.windowHighPaise,
  },
  {
    name: `New ${WINDOW_DAYS}-day low`,
    level: 'info',
    applies: (facts) => facts.closePaise < facts.windowLowPaise,
  },
];

export function evaluateFlags(facts: Facts): Flag[] {
  return FLAG_RULES.filter((rule) => rule.applies(facts)).map(({ name, level }) => ({ name, level }));
}

// Cross-multiplied whole numbers: dividing first can turn an exact 5% into 4.999…%.
function movedAtLeast(facts: Facts, percent: number): boolean {
  const change = Math.abs(facts.closePaise - facts.previousClosePaise);
  return change * 100 >= percent * facts.previousClosePaise;
}
