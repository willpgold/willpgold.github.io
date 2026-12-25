/* GOLD SIMS weekly ranking engine. */
(() => {
  const settings = Object.freeze({
    weights: Object.freeze({ results: 0.45, scheduleStrength: 0.20, elo: 0.25, pointDifferential: 0.10 }),
    elo: Object.freeze({ base: 1500, ratingBaseline: 75, eloPerRatingPoint: 10, carryover: 0.25, kFactor: 32, probabilityScale: 140, homeFieldAdvantage: 33 }),
    pointDifferentialCap: 21,
    defaultRankedCount: 25,
    groupOf6: Object.freeze({ top10OpponentRank: 15, top5OpponentRank: 10 })
  });

  const teamId = (teamOrId) => {
    const raw = typeof teamOrId === 'object' && teamOrId !== null
      ? (teamOrId.id ?? teamOrId.name)
      : teamOrId;
    return String(raw).trim().toLowerCase();
  };

  function overallRating(team) {
    return (Number(team.attack) + Number(team.defense)) / 2;
  }

  function ratingBasedElo(team) {
    return settings.elo.base + settings.elo.eloPerRatingPoint * (overallRating(team) - settings.elo.ratingBaseline);
  }

  function startingElo(team) {
    const newRatingsElo = ratingBasedElo(team);
    if (team.previousFinalElo === undefined || team.previousFinalElo === null || team.previousFinalElo === '') return newRatingsElo;
    const previousFinalElo = Number(team.previousFinalElo);
    if (!Number.isFinite(previousFinalElo)) return newRatingsElo;
    return newRatingsElo + settings.elo.carryover * (previousFinalElo - newRatingsElo);
  }

  function expectedWinProbability(teamElo, opponentElo, venue = 'neutral') {
    const venueAdjustment = venue === 'home'
      ? settings.elo.homeFieldAdvantage
      : venue === 'away'
        ? -settings.elo.homeFieldAdvantage
        : 0;
    const gap = teamElo - opponentElo + venueAdjustment;
    return 1 / (1 + (10 ** (-gap / settings.elo.probabilityScale)));
  }

  function updateElo(teamElo, expectedWin, actualResult) {
    return teamElo + settings.elo.kFactor * (actualResult - expectedWin);
  }

  function isGroupOf6(team) {
    if (typeof team.isGroupOf6 === 'boolean') return team.isGroupOf6;
    if (team.isIndependent && team.independentSchedule === 'g6') return true;
    return team.powerConference === false || team.conferenceType === 'g6';
  }

  function stableRandomKey(seed) {
    let hash = 2166136261;
    for (let index = 0; index < seed.length; index += 1) {
      hash ^= seed.charCodeAt(index);
      hash = Math.imul(hash, 16777619);
    }
    return (hash >>> 0) / 4294967296;
  }

  function percentileScores(values) {
    const scored = values.map((value, index) => ({ value, index, percentile: null }))
      .filter((entry) => Number.isFinite(entry.value))
      .sort((a, b) => b.value - a.value);
    if (scored.length === 0) return values.map(() => 50);
    if (scored.length === 1) {
      return values.map((value) => Number.isFinite(value) ? 100 : 50);
    }

    let cursor = 0;
    while (cursor < scored.length) {
      let end = cursor + 1;
      while (end < scored.length && scored[end].value === scored[cursor].value) end += 1;
      const averageRank = ((cursor + 1) + end) / 2;
      const percentile = ((scored.length - averageRank) / (scored.length - 1)) * 100;
      for (let index = cursor; index < end; index += 1) scored[index].percentile = percentile;
      cursor = end;
    }

    const output = values.map(() => 50);
    for (const entry of scored) output[entry.index] = entry.percentile;
    return output;
  }

  function makeState(team) {
    return {
      id: teamId(team),
      team,
      elo: startingElo(team),
      wins: 0,
      losses: 0,
      pointsFor: 0,
      pointsAgainst: 0,
      cappedPointDifferential: 0,
      gamesPlayed: 0,
      opponents: [],
      hasTop15EloWin: false,
      hasTop10EloWin: false
    };
  }

  function rankingEloRanks(states) {
    const ordered = [...states].sort((a, b) => b.elo - a.elo || a.id.localeCompare(b.id));
    const ranks = new Map();
    let lastElo = null;
    let currentRank = 0;
    ordered.forEach((state, index) => {
      if (state.elo !== lastElo) currentRank = index + 1;
      ranks.set(state.id, currentRank);
      lastElo = state.elo;
    });
    return ranks;
  }

  function compareRanking(a, b, preseason = false) {
    if (preseason) return b.elo - a.elo || a.randomTieKey - b.randomTieKey;
    const compareMetric = (field) => {
      const left = Number.isFinite(a[field]) ? a[field] : null;
      const right = Number.isFinite(b[field]) ? b[field] : null;
      if (left === right) return 0;
      if (left === null) return 1;
      if (right === null) return -1;
      return right - left;
    };
    return b.score - a.score
      || compareMetric('elo')
      || compareMetric('winPercentage')
      || compareMetric('scheduleStrength')
      || compareMetric('pointDifferential')
      || a.randomTieKey - b.randomTieKey;
  }

  function applyGroupOf6AccessRules(ordered) {
    const available = [...ordered];
    const takeEligible = (count, eligible) => {
      const chosen = [];
      for (let index = 0; index < available.length && chosen.length < count;) {
        if (eligible(available[index])) chosen.push(...available.splice(index, 1));
        else index += 1;
      }
      return chosen;
    };
    const topFive = takeEligible(5, (entry) => !entry.groupOf6 || entry.hasTop10EloWin);
    const placesSixToTen = takeEligible(5, (entry) => !entry.groupOf6 || entry.hasTop15EloWin);
    return [...topFive, ...placesSixToTen, ...available];
  }

  function calculateRankings(teams, completedGames = [], options = {}) {
    const week = Math.max(0, Number(options.week) || 0);
    const seasonId = String(options.seasonId ?? 'season');
    const states = teams.map(makeState);
    const stateById = new Map(states.map((state) => [state.id, state]));
    const gamesByWeek = new Map();

    for (const game of completedGames) {
      const gameWeek = Number(game.week);
      if (!Number.isInteger(gameWeek) || gameWeek < 1 || gameWeek > week) continue;
      const weekGames = gamesByWeek.get(gameWeek) ?? [];
      weekGames.push(game);
      gamesByWeek.set(gameWeek, weekGames);
    }

    for (const gameWeek of [...gamesByWeek.keys()].sort((a, b) => a - b)) {
      const pregameRanks = rankingEloRanks(states);
      const pregameElos = new Map(states.map((state) => [state.id, state.elo]));
      const weeklyDeltas = new Map(states.map((state) => [state.id, 0]));

      for (const game of gamesByWeek.get(gameWeek)) {
        const homeId = teamId(game.homeTeamId ?? game.homeTeam ?? game.home);
        const awayId = teamId(game.awayTeamId ?? game.awayTeam ?? game.away);
        const home = stateById.get(homeId);
        const away = stateById.get(awayId);
        if (!home || !away) throw new Error(`Ranking game references an unknown team in week ${gameWeek}.`);
        const homeScore = Number(game.homeScore ?? game.scores?.[0]);
        const awayScore = Number(game.awayScore ?? game.scores?.[1]);
        if (!Number.isFinite(homeScore) || !Number.isFinite(awayScore)) continue;
        if (homeScore === awayScore) throw new Error('Tied scores are not valid; enter a winner before ranking teams.');

        const neutral = game.neutral === true || game.venue === 'neutral';
        const expectedHomeWin = expectedWinProbability(
          pregameElos.get(homeId),
          pregameElos.get(awayId),
          neutral ? 'neutral' : 'home'
        );
        const homeWon = homeScore > awayScore;
        const result = homeWon ? 1 : 0;
        weeklyDeltas.set(homeId, weeklyDeltas.get(homeId) + settings.elo.kFactor * (result - expectedHomeWin));
        weeklyDeltas.set(awayId, weeklyDeltas.get(awayId) - settings.elo.kFactor * (result - expectedHomeWin));

        const winner = homeWon ? home : away;
        const loser = homeWon ? away : home;
        const loserId = homeWon ? awayId : homeId;
        const winnerOpponentRank = pregameRanks.get(loserId);
        if (isGroupOf6(winner.team)) {
          if (winnerOpponentRank <= settings.groupOf6.top5OpponentRank) winner.hasTop10EloWin = true;
          if (winnerOpponentRank <= settings.groupOf6.top10OpponentRank) winner.hasTop15EloWin = true;
        }

        home.gamesPlayed += 1;
        away.gamesPlayed += 1;
        home.pointsFor += homeScore;
        home.pointsAgainst += awayScore;
        away.pointsFor += awayScore;
        away.pointsAgainst += homeScore;
        home.cappedPointDifferential += Math.max(-settings.pointDifferentialCap, Math.min(settings.pointDifferentialCap, homeScore - awayScore));
        away.cappedPointDifferential += Math.max(-settings.pointDifferentialCap, Math.min(settings.pointDifferentialCap, awayScore - homeScore));
        winner.wins += 1;
        loser.losses += 1;
        home.opponents.push(awayId);
        away.opponents.push(homeId);
      }

      for (const state of states) state.elo += weeklyDeltas.get(state.id);
    }

    const entries = states.map((state) => {
      const winPercentage = state.gamesPlayed ? state.wins / state.gamesPlayed : null;
      const opponentElos = state.opponents.map((opponentId) => stateById.get(opponentId)?.elo).filter(Number.isFinite);
      const scheduleStrength = opponentElos.length
        ? opponentElos.reduce((sum, elo) => sum + elo, 0) / opponentElos.length
        : null;
      const pointDifferential = state.gamesPlayed ? state.cappedPointDifferential / state.gamesPlayed : null;
      return {
        id: state.id,
        team: state.team,
        elo: state.elo,
        wins: state.wins,
        losses: state.losses,
        gamesPlayed: state.gamesPlayed,
        record: `${state.wins}-${state.losses}`,
        winPercentage,
        rawPointDifferential: state.pointsFor - state.pointsAgainst,
        scheduleStrength,
        pointDifferential,
        hasTop15EloWin: state.hasTop15EloWin,
        hasTop10EloWin: state.hasTop10EloWin,
        groupOf6: isGroupOf6(state.team),
        randomTieKey: stableRandomKey(`${seasonId}|${week}|${state.id}`)
      };
    });

    if (week === 0) {
      return applyGroupOf6AccessRules(entries.sort((a, b) => compareRanking(a, b, true)))
        .map((entry, index) => ({ ...entry, rank: index + 1, score: null }));
    }

    const winPercentiles = percentileScores(entries.map((entry) => entry.winPercentage));
    const schedulePercentiles = percentileScores(entries.map((entry) => entry.scheduleStrength));
    const eloPercentiles = percentileScores(entries.map((entry) => entry.elo));
    const pointDifferentialPercentiles = percentileScores(entries.map((entry) => entry.pointDifferential));
    entries.forEach((entry, index) => {
      entry.components = {
        results: winPercentiles[index],
        scheduleStrength: schedulePercentiles[index],
        elo: eloPercentiles[index],
        pointDifferential: pointDifferentialPercentiles[index]
      };
      entry.score = entry.components.results * settings.weights.results
        + entry.components.scheduleStrength * settings.weights.scheduleStrength
        + entry.components.elo * settings.weights.elo
        + entry.components.pointDifferential * settings.weights.pointDifferential;
    });

    const ordered = entries.sort((a, b) => compareRanking(a, b));
    return applyGroupOf6AccessRules(ordered).map((entry, index) => ({ ...entry, rank: index + 1 }));
  }

  window.GoldSimsRankings = Object.freeze({
    settings,
    overallRating,
    ratingBasedElo,
    startingElo,
    expectedWinProbability,
    updateElo,
    calculateRankings
  });
})();
