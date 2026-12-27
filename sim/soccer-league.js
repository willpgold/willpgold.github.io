export const pairKey = (a, b) => JSON.stringify([a, b].sort());
export const formats = {
  single: 'Single match', legs: 'Two legs', best3: 'Best of 3', best5: 'Best of 5', best7: 'Best of 7'
};
export const defaultSchedule = { mode: 'double', value: 2 };

export function shuffle(list) {
  const result = [...list];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function fixture(home, away, neutral = false) {
  return { home, away, neutral, result: null };
}

function roundRobin(ids) {
  const order = shuffle(ids);
  if (order.length % 2) order.push(null);
  return Array.from({ length: order.length - 1 }, (_, round) => {
    const games = [];
    for (let i = 0; i < order.length / 2; i++) {
      const a = order[i], b = order[order.length - 1 - i];
      if (a === null || b === null) continue;
      games.push((i === 0 ? round % 2 : i % 2) ? fixture(a, b) : fixture(b, a));
    }
    order.splice(1, 0, order.pop());
    return games;
  });
}

function buildScope(ids, setting, label) {
  if (setting.mode === 'weeks' && ids.length % 2) {
    throw new Error(`${label} needs an even number of teams to use custom weeks. Add or remove a team, or choose another schedule type.`);
  }
  if (ids.length < 2) return [];
  const rounds = shuffle(roundRobin(ids));
  const count = setting.mode === 'weeks' ? setting.value : rounds.length *
    (setting.mode === 'single' ? 1 : setting.mode === 'double' ? 2 : setting.value);
  return Array.from({ length: count }, (_, i) => rounds[i % rounds.length].map(({ home, away }) =>
    Math.floor(i / rounds.length) % 2 ? fixture(away, home) : fixture(home, away)));
}

export function scheduleLeague(project) {
  const { teams, divisions, schedule, extraHomes } = project;
  if (teams.length < 2) throw new Error('Add at least two teams before creating a schedule.');
  const groupById = new Map(teams.map((team) => [team.id, team.division]));
  const overrides = new Map(divisions.filter((division) => division.schedule).map((division) => [division.id, division]));
  const leagueWeeks = buildScope(teams.map((team) => team.id), schedule, 'The league')
    .map((games) => games.filter(({ home, away }) => {
      const division = groupById.get(home);
      return division !== groupById.get(away) || !overrides.has(division);
    }));
  const divisionWeeks = [];
  for (const division of overrides.values()) {
    const ids = teams.filter((team) => team.division === division.id).map((team) => team.id);
    buildScope(ids, division.schedule, division.name).forEach((week, index) => {
      (divisionWeeks[index] ||= []).push(...week);
    });
  }
  const weeks = [...leagueWeeks, ...divisionWeeks].filter((week) => week.length);
  const pairs = new Map(), balance = new Map(teams.map(({ id }) => [id, 0]));
  for (const game of weeks.flat()) {
    const key = pairKey(game.home, game.away);
    if (!pairs.has(key)) pairs.set(key, []);
    pairs.get(key).push(game);
  }
  const assign = (game, home) => {
    if (game.home !== home) [game.home, game.away] = [game.away, game.home];
  };
  const nextExtraHomes = { ...extraHomes };
  for (const [key, games] of shuffle([...pairs])) {
    const [a, b] = JSON.parse(key);
    games.slice(0, games.length - games.length % 2).forEach((game, i) => assign(game, i % 2 ? b : a));
    if (games.length % 2) {
      const previous = extraHomes[key];
      const home = previous ? (previous === a ? b : a) :
        balance.get(a) === balance.get(b) ? shuffle([a, b])[0] : balance.get(a) < balance.get(b) ? a : b;
      const away = home === a ? b : a;
      assign(games.at(-1), home);
      nextExtraHomes[key] = home;
      balance.set(home, balance.get(home) + 1);
      balance.set(away, balance.get(away) - 1);
    }
  }
  for (const [key, games] of pairs) {
    if (games.length % 2 === 0 || extraHomes[key]) continue;
    const game = games.at(-1);
    const { home, away } = game;
    if (balance.get(home) - balance.get(away) > 2) {
      assign(game, away);
      nextExtraHomes[key] = away;
      balance.set(home, balance.get(home) - 2);
      balance.set(away, balance.get(away) + 2);
    }
  }
  return { weeks: shuffle(weeks), nextExtraHomes };
}

export function standings(teams, fixtures, tieOrder) {
  const stats = new Map(teams.map((team) => [team.id, {
    team, played: 0, wins: 0, draws: 0, losses: 0, goalsFor: 0, goalsAgainst: 0, away: 0, points: 0
  }]));
  const games = fixtures.filter((game) => game.result && stats.has(game.home) && stats.has(game.away));
  const points = (a, b) => a === b ? 1 : a > b ? 3 : 0;
  for (const { home, away, result: { score: [h, a] } } of games) {
    for (const [id, scored, conceded, road] of [[home, h, a, false], [away, a, h, true]]) {
      const row = stats.get(id);
      row.played++;
      row.goalsFor += scored;
      row.goalsAgainst += conceded;
      row.points += points(scored, conceded);
      row[scored === conceded ? 'draws' : scored > conceded ? 'wins' : 'losses']++;
      if (road) row.away += scored;
    }
  }
  const rows = [...stats.values()];
  for (const row of rows) row.difference = row.goalsFor - row.goalsAgainst;
  return rankRows(rows, games, tieOrder);
}

export function rankRows(rows, games, tieOrder) {
  const buckets = new Map();
  const order = new Map(tieOrder.map((id, index) => [id, index]));
  for (const row of rows) {
    const key = `${row.points}|${row.difference}`;
    if (!buckets.has(key)) buckets.set(key, new Map());
    buckets.get(key).set(row.team.id, 0);
  }
  for (const game of games) {
    if (!game.result) continue;
    const [h, a] = game.result.score;
    for (const group of buckets.values()) {
      if (group.size < 2 || !group.has(game.home) || !group.has(game.away)) continue;
      group.set(game.home, group.get(game.home) + (h === a ? 1 : h > a ? 3 : 0));
      group.set(game.away, group.get(game.away) + (a === h ? 1 : a > h ? 3 : 0));
    }
  }
  return [...rows].sort((a, b) => {
    const group = buckets.get(`${a.points}|${a.difference}`);
    return b.points - a.points || b.difference - a.difference ||
      (group.get(b.team.id) - group.get(a.team.id)) || b.away - a.away ||
      order.get(a.team.id) - order.get(b.team.id);
  });
}

export function playoffSeeds(project, rows, games) {
  if (!project.divisions.length) return rows.map((row) => row.team.id);
  const groups = new Map();
  for (const row of rows) {
    const group = row.team.division || '';
    if (!groups.has(group)) groups.set(group, []);
    groups.get(group).push(row);
  }
  for (const [id, group] of groups) groups.set(id, rankRows(group, games, project.season.tieOrder));
  const seeds = [];
  for (let place = 0; place < Math.max(...[...groups.values()].map((group) => group.length)); place++) {
    const layer = [...groups.values()].map((group) => group[place]).filter(Boolean);
    seeds.push(...rankRows(layer, games, project.season.tieOrder).map((row) => row.team.id));
  }
  return seeds;
}

function seedOrder(size) {
  let order = [1, 2];
  while (order.length < size) {
    const sum = order.length * 2 + 1;
    order = order.flatMap((seed) => [seed, sum - seed]);
  }
  return order;
}

function pairing(playoff, a, b) {
  if (!a || !b) return { a, b, games: [], winner: a || b };
  const [high, low] = [a, b].sort((x, y) => playoff.seeds.indexOf(x) - playoff.seeds.indexOf(y));
  const format = playoff.formats[playoff.round];
  const neutral = format === 'single' && playoff.round === playoff.formats.length - 1;
  return { a: high, b: low, games: [format === 'legs' ? fixture(low, high) : fixture(high, low, neutral)], winner: null };
}

export function createPlayoff(seeds, settings, divisionSeeds = []) {
  const size = 2 ** Math.ceil(Math.log2(seeds.length));
  const playoff = { seeds, round: 0, rounds: [], formats: settings.formats, draw: settings.draw };
  let pairs;
  if (divisionSeeds.length) {
    playoff.divisionSeeds = divisionSeeds;
    playoff.divisionSize = divisionSeeds[0].teams.length;
    pairs = divisionSeeds.flatMap(({ teams }) => {
      const ordered = seedOrder(teams.length).map((rank) => teams[rank - 1]);
      return Array.from({ length: teams.length / 2 }, (_, index) => ordered.slice(index * 2, index * 2 + 2));
    });
  } else if (settings.draw === 'random') {
    const byeCount = size - seeds.length;
    const playing = shuffle(seeds.slice(byeCount));
    pairs = [...seeds.slice(0, byeCount).map((id) => [id, null])];
    for (let i = 0; i < playing.length; i += 2) pairs.push([playing[i], playing[i + 1]]);
  } else {
    const order = seedOrder(size).map((seed) => seeds[seed - 1] || null);
    pairs = Array.from({ length: size / 2 }, (_, i) => order.slice(2 * i, 2 * i + 2));
  }
  playoff.rounds.push(pairs.map(([a, b]) => pairing(playoff, a, b)));
  return playoff;
}

export function playoffGameRules(playoff, tie) {
  const format = playoff.formats[playoff.round];
  if (format !== 'legs') return { tieRule: 'shootout' };
  if (tie.games.length === 1) return { tieRule: 'draw' };
  return { tieRule: 'shootout', secondLeg: [...tie.games[0].result.score].reverse() };
}

export function needsExtraTime(regulation, secondLeg) {
  const [h, a] = regulation;
  return secondLeg ? h + secondLeg[0] === a + secondLeg[1] && a === secondLeg[0] : h === a;
}

export function advancePlayoff(playoff) {
  const round = playoff.rounds[playoff.round];
  const format = playoff.formats[playoff.round];
  for (const tie of round) {
    if (tie.winner) continue;
    const game = tie.games.at(-1);
    const { score: [h, a], shootout } = game.result;
    if (format === 'legs') {
      if (tie.games.length === 1) {
        tie.games.push(fixture(tie.a, tie.b));
      } else {
        const [firstHome, firstAway] = tie.games[0].result.score;
        const aggregate = [firstAway + h, firstHome + a];
        const decision = aggregate[0] - aggregate[1] ||
          (shootout ? shootout.tally[0] - shootout.tally[1] : game.result.minute <= 90 ? firstAway - a : 0);
        tie.winner = decision > 0 ? tie.a : tie.b;
      }
      continue;
    }
    const win = (match) => {
      const [home, away] = match.result.shootout?.tally || match.result.score;
      return home > away ? match.home : match.away;
    };
    const needed = format === 'single' ? 1 : Math.ceil(Number(format.at(-1)) / 2);
    const wins = tie.games.map(win);
    const winner = win(game);
    if (wins.filter((id) => id === winner).length >= needed) tie.winner = winner;
    else tie.games.push(tie.games.length % 2 ? fixture(tie.b, tie.a) : fixture(tie.a, tie.b));
  }
  if (round.some((tie) => !tie.winner)) return null;
  if (round.length === 1) return round[0].winner;
  const winners = round.map((tie) => tie.winner);
  const order = playoff.draw === 'random' ? shuffle(winners) : winners;
  playoff.round++;
  playoff.rounds.push(Array.from({ length: order.length / 2 }, (_, i) => pairing(playoff, order[i * 2], order[i * 2 + 1])));
  return null;
}
