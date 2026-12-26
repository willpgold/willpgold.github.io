const BASE_CHANCE = 0.016;
const RATING_WEIGHT = 0.0005;
const HOME_BONUS = 3;

function chance(attack, defense) {
  return Math.max(0.001, Math.min(0.495, BASE_CHANCE + RATING_WEIGHT * (attack - defense)));
}

export function simulateSoccer({ home, away, neutral, tieRule, secondLeg }, random = Math.random) {
  const bonus = neutral ? 0 : HOME_BONUS;
  const chances = [chance(home.attack + bonus, away.defense), chance(away.attack, home.defense + bonus)];
  const score = [0, 0];
  const goals = [];
  let minute = 0;

  function playMinute() {
    minute++;
    const draw = random();
    const side = draw < chances[0] ? 0 : draw < chances[0] + chances[1] ? 1 : null;
    if (side !== null) {
      score[side]++;
      goals.push({ minute, side });
    }
    return side;
  }

  while (minute < 90) playMinute();
  const regulation = [...score];
  const tied = () => secondLeg
    ? score[0] + secondLeg[0] === score[1] + secondLeg[1]
    : score[0] === score[1];
  let shootout = null;
  if (tied() && tieRule === 'golden') {
    while (playMinute() === null) { /* The first goal ends the match. */ }
  } else if (tied() && tieRule === 'shootout' && (!secondLeg || score[1] === secondLeg[0])) {
    while (minute < 120) playMinute();
    if (tied()) {
      const tally = [0, 0];
      const attempts = [];
      for (let round = 0; round < 5 || tally[0] === tally[1]; round++) {
        for (let side = 0; side < 2; side++) {
          const scored = random() < Math.min(0.99, 0.78 + chances[side]);
          if (scored) tally[side]++;
          attempts.push({ round, side, scored });
        }
      }
      shootout = { tally, attempts };
    }
  }
  return { score, regulation, goals, minute, shootout };
}
