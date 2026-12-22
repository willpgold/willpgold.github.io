const teams = window.GOLD_SIMS_TEAMS;

const $ = (id) => document.getElementById(id);
const homeSelect = $('home-team');
const awaySelect = $('away-team');
const GAME_SIMULATION_CONFIG = Object.freeze({ ySensitivity: 0.01 });
const clampY = (value) => Math.max(0.01, Math.min(0.99, value));
const durations = {
  touchdown: 255,
  fieldGoal: 225,
  punt: 120,
  fumble: 150,
  interception: 150,
  missedFieldGoal: 225,
  safety: 30
};

function fillTeamSelects() {
  [homeSelect, awaySelect].forEach((select) => {
    select.replaceChildren();
    const groups = new Map();
    teams.forEach((team, index) => {
      const label = team.isIndependent ? 'Independents' : team.conference;
      if (!groups.has(label)) {
        const group = document.createElement('optgroup');
        group.label = label;
        groups.set(label, group);
        select.append(group);
      }
      groups.get(label).append(new Option(team.name, index));
    });
  });
  homeSelect.value = String(teams.findIndex((team) => team.name === 'Texas'));
  awaySelect.value = String(teams.findIndex((team) => team.name === 'Oklahoma'));
  createSearchPicker(homeSelect);
  createSearchPicker(awaySelect);
  renderRankingPreview();
  renderTeamLogoLibrary();
}

function createSearchPicker(select) {
  const wrap = select.closest('.select-wrap');
  const input = document.createElement('input');
  input.className = 'team-picker-input'; input.type = 'text'; input.autocomplete = 'off';
  input.setAttribute('aria-label', select.getAttribute('aria-label')); input.placeholder = 'Choose a team';
  const list = document.createElement('div'); list.className = 'team-picker-list'; list.hidden = true;
  const update = () => { input.value = teams[Number(select.value)]?.name || ''; };
  const show = () => { input.select(); list.hidden = false; renderOptions(); };
  const renderOptions = () => {
    const query = input.value.trim().toLowerCase(); list.replaceChildren();
    teams.filter((team) => !query || team.name.toLowerCase().includes(query) || team.conference.toLowerCase().includes(query)).forEach((team) => {
      const option = document.createElement('button'); option.type = 'button'; option.className = 'team-picker-option';
      const mark = document.createElement('span'); mark.className = 'team-mark small'; setTeamMark(mark, team);
      const label = document.createElement('span'); label.textContent = team.name;
      const conference = document.createElement('small'); conference.textContent = team.isIndependent ? 'Independent' : team.conference;
      option.append(mark, label, conference);
      option.addEventListener('click', () => { select.value = String(teams.indexOf(team)); select.dispatchEvent(new Event('change', { bubbles:true })); input.value = team.name; list.hidden = true; });
      list.append(option);
    });
    if (!list.childElementCount) { const empty = document.createElement('span'); empty.className = 'team-picker-empty'; empty.textContent = 'No matching teams'; list.append(empty); }
  };
  select.style.display = 'none'; wrap.insertBefore(input, select.nextSibling); wrap.append(list);
  wrap.addEventListener('click', (event) => { if (!event.target.closest('.team-picker-list')) input.focus(); });
  input.addEventListener('focus', show); input.addEventListener('click', show);
  input.addEventListener('input', () => { list.hidden = false; renderOptions(); });
  input.addEventListener('keydown', (event) => { if (event.key === 'Escape') { list.hidden = true; update(); input.blur(); } });
  select.addEventListener('change', update);
  document.addEventListener('click', (event) => { if (!wrap.contains(event.target)) { list.hidden = true; update(); } });
  update();
}

function renderRankingPreview() {
  const rows = $('ranking-rows');
  if (!rows || !window.GoldSimsRankings) return;
  const rankings = window.GoldSimsRankings.calculateRankings(teams, [], { week: 0, seasonId: 'gold-sims-demo-2026' })
    .slice(0, window.GoldSimsRankings.settings.defaultRankedCount);
  rows.replaceChildren();
  rankings.forEach((entry) => {
    const row = document.createElement('tr');
    const rank = document.createElement('td');
    rank.className = 'rank-number';
    rank.textContent = entry.rank.toString().padStart(2, '0');
    const teamCell = document.createElement('td');
    const teamGroup = document.createElement('span');
    teamGroup.className = 'rank-team-cell';
    const mark = document.createElement('span');
    mark.className = 'rank-team-mark';
    setTeamMark(mark, entry.team);
    const name = document.createElement('strong');
    name.textContent = entry.team.name;
    teamGroup.append(mark, name);
    teamCell.append(teamGroup);
    const conference = document.createElement('td');
    conference.textContent = entry.team.conference;
    const ratings = document.createElement('td');
    ratings.textContent = `${entry.team.attack}/${entry.team.defense}`;
    const elo = document.createElement('td');
    elo.className = 'rank-elo';
    elo.textContent = Math.round(entry.elo).toString();
    row.append(rank, teamCell, conference, ratings, elo);
    rows.append(row);
  });
}

function renderTeamLogoLibrary() {
  const gallery = $('team-logo-gallery');
  if (!gallery) return;
  gallery.replaceChildren();
  const conferences = [...new Set(teams.map((team) => team.conference))];
  conferences.forEach((conference) => {
    const group = document.createElement('details');
    group.className = 'logo-conference';
    if (conference === 'SEC') group.open = true;
    const summary = document.createElement('summary');
    const count = teams.filter((team) => team.conference === conference).length;
    const conferenceName = document.createElement('strong');
    conferenceName.textContent = conference;
    const teamCount = document.createElement('span');
    teamCount.textContent = `${count} teams`;
    summary.append(conferenceName, teamCount);
    const grid = document.createElement('div');
    grid.className = 'sec-logo-grid';
    teams.filter((team) => team.conference === conference).forEach((team) => {
      const card = document.createElement('div');
      card.className = 'sec-logo-card';
      const mark = document.createElement('span');
      mark.className = 'sec-logo-mark';
      setTeamMark(mark, team);
      const name = document.createElement('span');
      name.textContent = team.name;
      card.append(mark, name);
      grid.append(card);
    });
    group.append(summary, grid);
    gallery.append(group);
  });
  const fcsTeams = window.GOLD_SIMS_FCS_LOGOS || [];
  const fcsGroup=document.createElement('details');fcsGroup.className='logo-conference';
  const fcsSummary=document.createElement('summary');const fcsTitle=document.createElement('strong');fcsTitle.textContent='FCS teams';const fcsCount=document.createElement('span');fcsCount.textContent=`${fcsTeams.length} logos found`;fcsSummary.append(fcsTitle,fcsCount);
  const fcsGrid=document.createElement('div');fcsGrid.className='sec-logo-grid';
  fcsTeams.forEach((team)=>{const card=document.createElement('div');card.className='sec-logo-card';const mark=document.createElement('span');mark.className='sec-logo-mark';setTeamMark(mark,{...team,abbr:team.name.slice(0,3).toUpperCase()});const name=document.createElement('span');name.textContent=team.name;card.append(mark,name);fcsGrid.append(card);});
  fcsGroup.append(fcsSummary,fcsGrid);gallery.append(fcsGroup);
}
window.renderTeamLogoLibrary = renderTeamLogoLibrary;

function selectedTeams() {
  return [teams[Number(homeSelect.value)], teams[Number(awaySelect.value)]];
}

function setTeamMark(element, team) {
  element.replaceChildren();
  if (team.logoUrl) {
    const logo = document.createElement('img');
    logo.className = 'team-mark-image';
    logo.src = team.logoUrl;
    logo.alt = `${team.name} logo`;
    logo.onerror = () => { element.textContent = team.abbr; };
    element.append(logo);
  } else {
    element.textContent = team.abbr;
  }
}

function updateTeamFields() {
  const [home, away] = selectedTeams();
  setTeamMark($('home-mini'), home);
  setTeamMark($('away-mini'), away);
  setTeamMark($('home-rating-logo'), home);
  setTeamMark($('away-rating-logo'), away);
  $('home-rating-name').textContent = home.name;
  $('away-rating-name').textContent = away.name;
  $('home-attack').value = home.attack;
  $('home-defense').value = home.defense;
  $('away-attack').value = away.attack;
  $('away-defense').value = away.defense;
  setTeamMark($('home-badge'), home);
  setTeamMark($('away-badge'), away);
  $('home-result-name').textContent = home.name.toUpperCase();
  $('away-result-name').textContent = away.name.toUpperCase();
  document.querySelector('.home-badge').style.background = '#b8d5e5';
  document.querySelector('.away-badge').style.background = '#d8e7ef';
  updateVenueLabel();
  resetResult();
}

function isNeutral() {
  return document.querySelector('input[name="venue"]:checked').value === 'neutral';
}

function updateVenueLabel() {
  const [home] = selectedTeams();
  $('venue-name').textContent = isNeutral()
    ? 'Neutral site · no home-field adjustments'
    : `${home.stadium || `${home.name} home field`} · home field advantage`;
  $('result-venue').textContent = isNeutral() ? 'NEUTRAL SITE' : (home.city || 'HOME FIELD');
}

function resetResult() {
  $('home-score').textContent = '—';
  $('away-score').textContent = '—';
  $('score-label').textContent = 'FINAL';
  $('result-status').textContent = 'AWAITING KICKOFF';
  $('result-period').textContent = '—';
  $('result-y').textContent = 'y · — / —';
  $('play-count').textContent = 'RUN OR WATCH A GAME';
  $('play-list').innerHTML = '<div class="empty-state"><span class="empty-ball">🏈</span><strong>Ready for kickoff.</strong><span>Drive-by-drive results will appear here when you watch a game.</span></div>';
  $('rerun').disabled = true;
}

function adjustedY(homeAttack, homeDefense, awayAttack, awayDefense, neutral) {
  const aHome = homeAttack + (neutral ? 0 : 1);
  const dHome = homeDefense + (neutral ? 0 : 3);
  const aAway = awayAttack + (neutral ? 0 : -3);
  const dAway = awayDefense;
  return [
    clampY(0.39 + GAME_SIMULATION_CONFIG.ySensitivity * (aHome - dAway)),
    clampY(0.39 + GAME_SIMULATION_CONFIG.ySensitivity * (aAway - dHome))
  ];
}

function readRatings() {
  const fields = ['home-attack', 'home-defense', 'away-attack', 'away-defense'];
  const values = fields.map((id) => Number($(id).value));
  const valid = fields.every((id, index) => $(id).value.trim() !== '' && Number.isInteger(values[index]) && values[index] >= 0 && values[index] <= 100);
  if (!valid) throw new Error('Enter whole-number attack and defense ratings from 0 to 100.');
  return values;
}

function weightedChoice(entries) {
  let roll = Math.random();
  for (const [value, probability] of entries) {
    roll -= probability;
    if (roll < 0) return value;
  }
  return entries[entries.length - 1][0];
}

function formatClock(seconds) {
  const safe = Math.max(0, Math.floor(seconds));
  return `${Math.floor(safe / 60)}:${String(safe % 60).padStart(2, '0')}`;
}

function addPoints(game, side, points, period) {
  game.scores[side] += points;
  if (typeof period === 'number' && period >= 1 && period <= 4) game.quarters[side][period - 1] += points;
}

function scoreLine(game) {
  return `${game.scores[0]}-${game.scores[1]}`;
}

function pickDriveOutcome(y) {
  return weightedChoice([
    ['touchdown', 0.59 * y],
    ['fieldGoal', 0.41 * y],
    ['punt', 0.68 * (1 - y)],
    ['fumble', 0.62 * 0.25 * (1 - y)],
    ['interception', 0.38 * 0.25 * (1 - y)],
    ['missedFieldGoal', 0.05 * (1 - y)],
    ['safety', 0.02 * (1 - y)]
  ]);
}

function addTouchdownAndConversion(game, side, period, y, clockAtEnd, quarterAtEnd) {
  addPoints(game, side, 6, period);
  const other = 1 - side;
  const marginAfterSix = game.scores[side] - game.scores[other];
  const twoPointMargins = new Set([1, 5, 12, -18, -10, -5, -2]);
  const chooseTwo = quarterAtEnd === 4 && clockAtEnd < 600 && twoPointMargins.has(marginAfterSix);

  if (chooseTwo) {
    const chance = clampY(y + 0.03);
    const made = Math.random() < chance;
    if (made) addPoints(game, side, 2, period);
    return made ? 'Touchdown · 2-point conversion good' : 'Touchdown · 2-point try failed';
  }

  const made = Math.random() < 0.98;
  if (made) addPoints(game, side, 1, period);
  return made ? 'Touchdown · extra point good' : 'Touchdown · extra point missed';
}

function simulateRegulation(ys, gameTeams = teams) {
  const game = { scores: [0, 0], quarters: [[], []], drives: [], y: ys };
  game.quarters = [[0, 0, 0, 0], [0, 0, 0, 0]];
  const firstPossession = Math.random() < 0.5 ? 0 : 1;
  let possession = firstPossession;
  let turnoverBoostSide = null;
  let quarter = 1;
  let clock = 900;
  let driveNumber = 0;

  while (quarter <= 4) {
    if (clock <= 0) {
      if (quarter === 1 || quarter === 3) {
        quarter += 1;
        clock = 900;
        continue;
      }
      if (quarter === 2) {
        quarter = 3;
        clock = 900;
        possession = 1 - firstPossession;
        turnoverBoostSide = null;
        game.drives.push({ type: 'break', label: 'Halftime', detail: `${gameTeams[possession].name} opens the third quarter.` });
        continue;
      }
      break;
    }

    driveNumber += 1;
    const side = possession;
    const opponent = 1 - side;
    const startingQuarter = quarter;
    const startingClock = clock;
    let effectiveY = ys[side];
    if (turnoverBoostSide === side) {
      effectiveY *= 1.46;
      turnoverBoostSide = null;
    }
    if ((startingQuarter === 2 || startingQuarter === 4) && startingClock <= 60) effectiveY *= 0.33;
    effectiveY = clampY(effectiveY);

    const outcome = pickDriveOutcome(effectiveY);
    const afterClock = startingClock - durations[outcome];
    let eventQuarter = startingQuarter;
    let endingClock = Math.max(0, afterClock);
    if ((startingQuarter === 1 || startingQuarter === 3) && afterClock <= 0) {
      eventQuarter = startingQuarter + 1;
      endingClock = 900 + afterClock;
    }

    let result;
    if (outcome === 'touchdown') {
      result = addTouchdownAndConversion(game, side, eventQuarter, ys[side], endingClock, eventQuarter);
    } else if (outcome === 'fieldGoal') {
      addPoints(game, side, 3, eventQuarter);
      result = 'Field goal';
    } else if (outcome === 'safety') {
      addPoints(game, opponent, 2, eventQuarter);
      result = `Safety · 2 points to ${gameTeams[opponent].name}`;
    } else if (outcome === 'punt') {
      result = ((startingQuarter === 2 || startingQuarter === 4) && endingClock === 0) ? 'Time Expired' : 'Punt';
    } else if (outcome === 'missedFieldGoal') {
      result = 'Missed field goal';
    } else if (outcome === 'fumble') {
      result = 'Fumble · possession changes';
      if (!((startingQuarter === 2 || startingQuarter === 4) && endingClock === 0)) turnoverBoostSide = opponent;
    } else {
      result = 'Interception · possession changes';
      if (!((startingQuarter === 2 || startingQuarter === 4) && endingClock === 0)) turnoverBoostSide = opponent;
    }

    game.drives.push({
      type: 'drive',
      number: driveNumber,
      quarter: eventQuarter,
      time: endingClock,
      team: gameTeams[side].name,
      result,
      score: scoreLine(game)
    });

    possession = opponent;
    if (startingQuarter === 2 && endingClock === 0) {
      quarter = 3;
      clock = 900;
      possession = 1 - firstPossession;
      turnoverBoostSide = null;
      game.drives.push({ type: 'break', label: 'Halftime', detail: `${gameTeams[possession].name} opens the third quarter.` });
    } else if (startingQuarter === 4 && endingClock === 0) {
      quarter = 5;
      clock = 0;
    } else {
      quarter = eventQuarter;
      clock = endingClock;
    }
  }
  return game;
}

function pickOvertimeDrive(y) {
  return weightedChoice([
    ['touchdown', y],
    ['fieldGoal', 0.9 * (1 - y)],
    ['missedFieldGoal', 0.1 * (1 - y)]
  ]);
}

function addOvertimeTouchdown(game, side, y, overtimeNumber) {
  game.scores[side] += 6;
  if (overtimeNumber === 1) {
    const made = Math.random() < 0.98;
    if (made) game.scores[side] += 1;
    return made ? 'Touchdown · extra point good' : 'Touchdown · extra point missed';
  }
  if (overtimeNumber === 2) {
    const chance = clampY(y + 0.03);
    const made = Math.random() < chance;
    if (made) game.scores[side] += 2;
    return made ? 'Touchdown · 2-point conversion good' : 'Touchdown · 2-point try failed';
  }
  return 'Touchdown';
}

function finishOvertime(game, gameTeams = teams) {
  if (game.scores[0] !== game.scores[1]) return;
  let overtime = 0;
  let firstSide = Math.random() < 0.5 ? 0 : 1;
  while (game.scores[0] === game.scores[1]) {
    overtime += 1;
    const order = [firstSide, 1 - firstSide];
    if (overtime <= 2) {
      let firstOutcome = null;
      for (let index = 0; index < 2; index += 1) {
        const side = order[index];
        let outcome;
        if (index === 1 && firstOutcome === 'touchdown') {
          const touchdownChance = Math.min(0.99, game.y[side] + 0.1);
          outcome = Math.random() < touchdownChance ? 'touchdown' : 'turnoverOnDowns';
        } else {
          outcome = pickOvertimeDrive(game.y[side]);
        }
        if (index === 0) firstOutcome = outcome;

        let result = outcome === 'turnoverOnDowns' ? 'Turnover on downs' : outcome === 'missedFieldGoal' ? 'Missed field goal' : outcome === 'fieldGoal' ? 'Field goal' : '';
        if (outcome === 'touchdown') result = addOvertimeTouchdown(game, side, game.y[side], overtime);
        if (outcome === 'fieldGoal') game.scores[side] += 3;
        game.drives.push({ type: 'overtime', period: `OT${overtime}`, team: gameTeams[side].name, result, score: scoreLine(game) });
      }
    } else {
      for (const side of order) {
        const chance = clampY(game.y[side] + 0.03);
        const made = Math.random() < chance;
        if (made) game.scores[side] += 2;
        game.drives.push({ type: 'overtime', period: `OT${overtime}`, team: gameTeams[side].name, result: made ? '2-point conversion good' : '2-point try failed', score: scoreLine(game) });
      }
    }
    firstSide = 1 - firstSide;
  }
}

function simulateGame() {
  const [home, away] = selectedTeams();
  if (home === away) throw new Error('Choose two different teams for the matchup.');
  const [homeAttack, homeDefense, awayAttack, awayDefense] = readRatings();
  const ys = adjustedY(homeAttack, homeDefense, awayAttack, awayDefense, isNeutral());
  const game = simulateRegulation(ys, [home, away]);
  finishOvertime(game, [home, away]);
  return game;
}

function simulateGameForTeams(home, away, neutral = false) {
  const ys = adjustedY(home.attack, home.defense, away.attack, away.defense, neutral);
  const gameTeams = [home, away];
  const game = simulateRegulation(ys, gameTeams);
  finishOvertime(game, gameTeams);
  return game;
}

function scoreMainResult(game, mode) {
  $('home-score').textContent = game.scores[0];
  $('away-score').textContent = game.scores[1];
  $('score-label').textContent = game.scores[0] === game.scores[1] ? 'TIED' : 'FINAL';
  $('result-status').textContent = mode === 'watch' ? 'SIMULATION COMPLETE' : 'FINAL SCORE';
  $('result-y').textContent = `y · ${game.y[0].toFixed(2)} / ${game.y[1].toFixed(2)}`;
  $('result-period').textContent = game.drives.some((drive) => drive.type === 'overtime')
    ? `${game.drives.filter((drive) => drive.type === 'overtime').slice(-1)[0].period} FINAL`
    : 'REGULATION';
  $('play-count').textContent = mode === 'watch' ? `${game.drives.filter((drive) => drive.type === 'drive' || drive.type === 'overtime').length} DRIVES` : 'SCORE ONLY';
  if (mode === 'watch') {
    const list = $('play-list');
    list.replaceChildren();
    const gameTeams = selectedTeams();
    game.drives.forEach((drive) => appendDriveRow(list, drive, gameTeams));
    list.scrollTop = 0;
  } else {
    $('play-list').innerHTML = '<div class="empty-state"><strong>Score-only simulation.</strong><span>Choose Watch simulation to see every drive unfold.</span></div>';
  }
  $('rerun').disabled = false;
}

function appendDriveRow(container, drive, gameTeams = selectedTeams()) {
  if (drive.type === 'break') {
    const breakRow = document.createElement('div');
    breakRow.className = 'period-break';
    breakRow.textContent = `${drive.label} · ${drive.detail}`;
    container.appendChild(breakRow);
    return;
  }
  const row = document.createElement('div');
  row.className = 'drive-row' + (drive.result.startsWith('Touchdown') ? ' highlight' : '');
  const period = drive.type === 'overtime' ? drive.period : `Q${drive.quarter} ${formatClock(drive.time)}`;
  const clock = document.createElement('span'); clock.className = 'play-quarter'; clock.textContent = period;
  const text = document.createElement('span'); text.className = 'play-text';
  const offense = gameTeams.find((team) => team.name === drive.team);
  const mark = document.createElement('span'); mark.className = 'drive-team-mark'; setTeamMark(mark, offense);
  const possession = document.createElement('b'); possession.textContent = drive.team;
  text.append(mark, possession, document.createTextNode(` · ${drive.result}`));
  const score = document.createElement('span'); score.className = 'drive-score drive-scoreline';
  const values = String(drive.score).split(/[–-]/).map((value) => value.trim());
  [0, 1].forEach((side) => {
    const scoreMark = document.createElement('span'); scoreMark.className = 'score-team-mark'; setTeamMark(scoreMark, gameTeams[side]);
    const points = document.createElement('span'); points.textContent = values[side] || '0';
    if (side === 0) score.append(scoreMark, points, document.createTextNode('–'));
    else score.append(points, scoreMark);
  });
  row.append(clock, text, score);
  container.appendChild(row);
  container.scrollTop = container.scrollHeight;
}

const wait = (ms) => new Promise((resolve) => window.setTimeout(resolve, ms));
let watchToken = 0;

async function watchGame() {
  const dialog = $('watch-dialog');
  const log = $('watch-log');
  const final = $('watch-final');
  let game;
  try {
    game = simulateGame();
  } catch (error) {
    $('setup-error').textContent = error.message;
    $('setup-error').hidden = false;
    return;
  }
  $('setup-error').hidden = true;
  const [home, away] = selectedTeams();
  $('watch-home-name').textContent = home.name.toUpperCase();
  $('watch-away-name').textContent = away.name.toUpperCase();
  $('watch-title').textContent = 'Game in progress';
  log.innerHTML = '';
  final.hidden = true;
  final.innerHTML = '';
  dialog.showModal();
  $('watch-sim').disabled = true;
  $('run-sim').disabled = true;
  const token = ++watchToken;
  for (const drive of game.drives) {
    if (token !== watchToken) return;
    await wait(1000);
    if (token !== watchToken) return;
    appendDriveRow(log, drive, [home, away]);
  }
  final.innerHTML = `${home.name} ${game.scores[0]}–${game.scores[1]} ${away.name}<small>FINAL SCORE</small>`;
  final.hidden = false;
  $('watch-title').textContent = 'Final';
  scoreMainResult(game, 'watch');
  $('watch-sim').disabled = false;
  $('run-sim').disabled = false;
}

function runScoreOnly() {
  try {
    const game = simulateGame();
    $('setup-error').hidden = true;
    scoreMainResult(game, 'score');
  } catch (error) {
    $('setup-error').textContent = error.message;
    $('setup-error').hidden = false;
  }
}

function closeWatch() {
  watchToken += 1;
  $('watch-dialog').close();
  $('watch-sim').disabled = false;
  $('run-sim').disabled = false;
}

fillTeamSelects();
updateTeamFields();

window.GoldSimsGameSimulation = Object.freeze({ simulate: simulateGameForTeams });
homeSelect.addEventListener('change', updateTeamFields);
awaySelect.addEventListener('change', updateTeamFields);
document.querySelectorAll('input[name="venue"]').forEach((input) => input.addEventListener('change', () => { updateVenueLabel(); resetResult(); }));
['home-attack', 'home-defense', 'away-attack', 'away-defense'].forEach((id) => $(id).addEventListener('input', () => {
  $('setup-error').hidden = true;
  resetResult();
}));
$('run-sim').addEventListener('click', runScoreOnly);
$('watch-sim').addEventListener('click', watchGame);
$('rerun').addEventListener('click', runScoreOnly);
$('close-dialog').addEventListener('click', closeWatch);
$('watch-dialog').addEventListener('click', (event) => {
  if (event.target === $('watch-dialog')) closeWatch();
});
$('watch-dialog').addEventListener('cancel', () => { watchToken += 1; $('watch-sim').disabled = false; $('run-sim').disabled = false; });
