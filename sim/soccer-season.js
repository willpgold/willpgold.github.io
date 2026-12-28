import { clubs, countries, leagues } from './soccer-roster.js?v=4164d98';
import { simulateSoccer } from './soccer-engine.js?v=56f82bd';
import { element, teamLabel, watchMatch } from './soccer-watch.js?v=e62b450';
import {
  advancePlayoff, createPlayoff, defaultSchedule, formats, needsExtraTime,
  playoffGameRules, playoffSeeds, rankRows, scheduleLeague, shuffle, standings
} from './soccer-league.js?v=0e75491';

const key = 'gold-sims-soccer-projects-v1';
const workspace = document.querySelector('#soccer-project');
const message = document.querySelector('#project-message');
const dialog = document.querySelector('#season-form-dialog');
const dialogForm = document.querySelector('#season-dialog-form');
const id = () => crypto.randomUUID();
let projects;
let storageError = false;
try { projects = JSON.parse(localStorage.getItem(key) || '[]'); }
catch { projects = []; storageError = true; }
let project = null;
let tab = 'Setup';
let entryMode = 'automatic';

function notify(text, error = false) {
  message.textContent = text;
  message.classList.toggle('error', error);
}

function save() {
  try {
    if (storageError) throw new Error();
    localStorage.setItem(key, JSON.stringify(projects));
    return true;
  } catch {
    notify('Could not save to this browser. Keep this tab open and check browser storage.', true);
    return false;
  }
}

function uiButton(label, action, className = 'secondary-button') {
  const button = element('button', label, className);
  button.type = 'button';
  button.onclick = action;
  return button;
}

function control(label, input) {
  const wrapper = element('label', '', 'league-control');
  wrapper.append(label instanceof Node ? label : element('span', label), input);
  return wrapper;
}

function select(options, value) {
  const input = document.createElement('select');
  for (const [id, name] of options) input.add(new Option(name, id));
  input.value = value;
  return input;
}

function input(type, value, { min, max, required = false, placeholder = '' } = {}) {
  const el = document.createElement('input');
  el.type = type;
  el.value = value;
  if (min !== undefined) el.min = min;
  if (max !== undefined) el.max = max;
  el.required = required;
  el.placeholder = placeholder;
  if (type === 'text') el.maxLength = 80;
  return el;
}

function onChange(field, action, redraw = false) {
  field.onchange = () => {
    if (!field.reportValidity()) return;
    action(field);
    save();
    if (redraw) render();
  };
  return field;
}

function openForm(title, fields, submit) {
  document.querySelector('#season-dialog-title').textContent = title;
  const error = element('p', '', 'inline-message error');
  error.setAttribute('role', 'alert');
  const confirm = element('button', 'Save', 'primary-button');
  confirm.type = 'submit';
  const buttons = element('div', '', 'league-actions');
  buttons.append(confirm, uiButton('Cancel', () => dialog.close()));
  dialogForm.oninput = null;
  dialogForm.replaceChildren(...fields, error, buttons);
  dialogForm.onsubmit = (event) => {
    event.preventDefault();
    try { submit(); }
    catch (problem) { error.textContent = problem.message; return; }
    dialog.close('saved');
    save();
    render();
  };
  dialog.returnValue = '';
  dialog.showModal();
}

function makeProject(preset, name) {
  return {
    id: id(), name, league: preset?.name || 'Custom League',
    country: preset?.country || '',
    colors: preset ? { green: preset.green, blue: preset.blue, red: preset.red, bottomGreen: preset.bottomGreen } : null,
    divisionColors: preset?.divisionColors || null,
    teams: (preset?.teams || []).map((team) => ({ ...team })),
    divisions: (preset?.divisions || []).map((division) => ({ ...division, schedule: null })), year: 2026, schedule: { ...defaultSchedule }, extraHomes: {},
    playoff: structuredClone(preset?.playoff || { size: 0, draw: 'seeded', formats: [] }), ratingMode: 'fixed', season: null, history: []
  };
}

function openProject(next) {
  project = next;
  let migrated = false;
  for (const team of project.teams) {
    if (team.logo === team.id) {
      const defaultLogo = clubs.find(({ id }) => id === team.id)?.logo;
      if (defaultLogo && defaultLogo !== team.logo) {
        team.logo = defaultLogo;
        migrated = true;
      }
    }
    if (Number.isFinite(team.rating)) continue;
    const { attack, defense } = team;
    if (Number.isFinite(attack) && Number.isFinite(defense)) {
      team.rating = Math.max(0, Math.min(100, Math.round((attack + defense) / 2)));
    } else {
      team.rating = clubs.find(({ id }) => id === team.id)?.rating ?? 80;
    }
    delete team.attack;
    delete team.defense;
    migrated = true;
  }
  project.country ??= leagues.find(({ name }) => name === project.league)?.country || '';
  if (migrated) save();
  tab = project.season ? 'Season Center' : 'Setup';
  entryMode = project.season?.entryMode || 'automatic';
  render();
}

function projectHome() {
  const section = element('div', '', 'project-home league-stack');
  section.append(element('h2', 'Create a project'));
  const choices = element('div', '', 'sim-hub-grid');
  for (const preset of [...leagues, null]) {
    choices.append(uiButton(preset?.name || 'Custom League', () => {
      const name = input('text', preset?.name || 'Custom League', { required: true });
      openForm('New soccer project', [control('Project name', name)], () => {
        if (!name.value.trim()) throw new Error('Enter a project name.');
        const next = makeProject(preset, name.value.trim());
        projects.push(next);
        openProject(next);
      });
    }, 'history-year'));
  }
  section.append(choices, element('h2', 'Saved projects'));
  if (!projects.length) section.append(element('p', 'No saved projects yet.'));
  for (const saved of projects) {
    const card = element('article', '', 'project-home-card');
    card.append(element('strong', saved.name), element('span', `${saved.league} · ${saved.year}`));
    card.append(uiButton('Open project', () => openProject(saved)), uiButton('Delete project', () => {
      if (!window.confirm(`Delete “${saved.name}” and its saved seasons?`)) return;
      projects = projects.filter((item) => item.id !== saved.id);
      save();
      render();
    }, 'danger-button'));
    section.append(card);
  }
  return section;
}

const scheduleModes = [
  ['single', 'Single round robin'], ['double', 'Double round robin'],
  ['meetings', 'Custom meetings per pair'], ['weeks', 'Custom weeks']
];

function scheduleFields(setting, update, inheritance = false) {
  const section = element('div', '', 'league-actions');
  const mode = select(inheritance ? [['inherit', 'Use league schedule'], ...scheduleModes] : scheduleModes,
    setting?.mode || 'inherit');
  onChange(mode, () => update(mode.value === 'inherit' ? null : { mode: mode.value, value: setting?.value || 2 }), true);
  section.append(control('Schedule type', mode));
  if (setting && ['meetings', 'weeks'].includes(setting.mode)) {
    const count = input('number', setting.value, { min: 1, max: 104, required: true });
    onChange(count, () => update({ ...setting, value: count.valueAsNumber }));
    section.append(control(setting.mode === 'weeks' ? 'Weeks' : 'Meetings per opponent', count));
  }
  return section;
}

function setupPanel() {
  const section = element('section', '', 'workspace-panel league-stack');
  const locked = project.season !== null;
  section.append(element('h2', 'Season setup'));
  if (locked) {
    section.append(element('p', 'Season settings open again when you start the next year.'));
    return section;
  }
  section.append(scheduleFields(project.schedule, (value) => { project.schedule = value; }));
  for (const division of project.divisions) {
    const block = element('div', '', 'league-block');
    block.append(element('strong', division.name), scheduleFields(division.schedule, (value) => { division.schedule = value; }, true));
    section.append(block);
  }
  const ratings = select([['fixed', 'Keep ratings'], ['vary', 'Adjust slightly each year']], project.ratingMode);
  section.append(control('Ratings between seasons', onChange(ratings, () => { project.ratingMode = ratings.value; })));
  const playoff = project.playoff;
  const enabled = select([['no', 'No postseason'], ['yes', 'Playoff']], playoff.size ? 'yes' : 'no');
  section.append(control('Postseason', onChange(enabled, () => { playoff.size = enabled.value === 'yes' ? Math.min(4, Math.max(2, project.teams.length)) : 0; }, true)));
  if (playoff.size) {
    const size = input('number', playoff.size, { min: 2, max: Math.max(2, project.teams.length), required: true });
    section.append(control('Playoff teams', onChange(size, () => { playoff.size = size.valueAsNumber; }, true)));
    const draw = select([['seeded', 'Fixed seeded bracket'], ['random', 'Random draw each round']], playoff.draw);
    section.append(control('Pairings', onChange(draw, () => { playoff.draw = draw.value; })));
    const rounds = Math.ceil(Math.log2(playoff.size));
    const roundFields = element('div', '', 'league-actions');
    for (let round = 0; round < rounds; round++) {
      const fromFinal = rounds - 1 - round;
      const format = select(Object.entries(formats), playoff.formats[fromFinal] || 'single');
      roundFields.append(control(roundName(fromFinal), onChange(format, () => { playoff.formats[fromFinal] = format.value; })));
    }
    section.append(roundFields);
  }
  section.append(uiButton('Create schedule', startSeason, 'primary-button'));
  return section;
}

function roundName(fromFinal) {
  return ['Final', 'Semifinals', 'Quarterfinals'][fromFinal] || `Round of ${2 ** (fromFinal + 1)}`;
}

function addClub(team) {
  if (project.teams.some((item) => item.id === team.id || (item.country === team.country && item.name.toLowerCase() === team.name.toLowerCase()))) {
    throw new Error('That team is already on this roster.');
  }
  project.teams.push({ ...team, division: '' });
}

function availableClubs(country) {
  const active = new Set(project.teams.map(({ id }) => id));
  return clubs.filter((club) => club.country === country && !active.has(club.id));
}

function countryClubPicker(fixedCountry) {
  const country = select([['', 'Choose a country'], ...countries.map((name) => [name, name])], fixedCountry || '');
  const search = input('text', '', { required: true, placeholder: 'Type a club name' });
  const list = document.createElement('datalist');
  list.id = 'available-soccer-clubs';
  search.setAttribute('list', list.id);
  function refresh() {
    search.value = '';
    search.disabled = !country.value;
    list.replaceChildren(...availableClubs(country.value).map(({ name }) => new Option(name, name)));
  }
  country.addEventListener('change', refresh);
  refresh();
  const fields = fixedCountry ? [] : [control('Country', country)];
  return {
    fields: [...fields, control('Club search', search), list],
    selected: () => availableClubs(country.value).find((club) => club.name.toLowerCase() === search.value.trim().toLowerCase())
  };
}

function addTeamFromCatalog(country) {
  const picker = countryClubPicker(country);
  openForm(country ? `Add from ${country}` : 'Add a team', picker.fields, () => {
    const team = picker.selected();
    if (!team) throw new Error('Choose a country and a club from the search results.');
    addClub(team);
  });
}

function teamPanel() {
  const section = element('section', '', 'workspace-panel league-stack');
  section.append(element('h2', 'Teams & divisions'));
  const locked = project.season !== null;
  if (!locked) {
    const add = element('div', '', 'league-actions');
    add.append(uiButton('Add a team', () => addTeamFromCatalog(), 'primary-button'));
    if (project.country) add.append(uiButton('Add from Country', () => addTeamFromCatalog(project.country)));
    add.append(uiButton('Create team', () => {
      const name = input('text', '', { required: true });
      const logo = input('url', '', { placeholder: 'https://…' });
      openForm('Create team', [control('Name', name), control('Crest URL (optional)', logo)], () => {
        if (!name.value.trim()) throw new Error('Enter a team name.');
        if (logo.value && !/^https?:\/\//i.test(logo.value)) throw new Error('Enter an HTTP or HTTPS crest URL.');
        addClub({ id: id(), name: name.value.trim(), logo: logo.value, rating: 80 });
      });
    }));
    add.append(uiButton('Add division', () => {
      const name = input('text', '', { required: true });
      openForm('Add division', [control('Division name', name)], () => {
        const value = name.value.trim();
        if (!value || project.divisions.some((division) => division.name.toLowerCase() === value.toLowerCase())) {
          throw new Error('Enter a unique division name.');
        }
        project.divisions.push({ id: id(), name: value, schedule: null });
      });
    }));
    section.append(add);
    const divisions = element('div', '', 'league-actions');
    for (const division of project.divisions) {
      divisions.append(uiButton(`Remove ${division.name}`, () => {
        if (!window.confirm(`Remove the ${division.name} division? Its teams will stay in the league.`)) return;
        project.divisions = project.divisions.filter((item) => item.id !== division.id);
        project.teams.forEach((team) => { if (team.division === division.id) team.division = ''; });
        save();
        render();
      }));
    }
    section.append(divisions);
  }
  const rows = [...project.teams].sort((a, b) => a.name.localeCompare(b.name)).map((team) => {
    const division = select([['', 'No division'], ...project.divisions.map((item) => [item.id, item.name])], team.division);
    division.setAttribute('aria-label', `${team.name} division`);
    division.disabled = locked;
    onChange(division, () => { team.division = division.value; });
    const rating = input('number', team.rating, { min: 0, max: 100, required: true });
    rating.disabled = locked;
    rating.setAttribute('aria-label', `${team.name} rating`);
    onChange(rating, () => { team.rating = rating.valueAsNumber; });
    const remove = locked ? '' : uiButton('Remove', () => {
      project.teams = project.teams.filter((item) => item.id !== team.id);
      save();
      render();
    });
    return [teamLabel(team), division, rating, remove];
  });
  section.append(table(['Team', 'Division', 'Rating', ''], rows));
  return section;
}

function table(headers, rows, rowClass = () => '') {
  const wrapper = element('div', '', 'league-table-wrap');
  const table = element('table', '', 'league-table');
  const header = table.createTHead().insertRow();
  for (const text of headers) {
    const cell = element('th', text);
    cell.scope = 'col';
    header.append(cell);
  }
  const body = table.createTBody();
  rows.forEach((values, index) => {
    const row = body.insertRow();
    row.className = rowClass(index);
    for (const value of values) {
      const cell = row.insertCell();
      if (value instanceof Node) cell.append(value);
      else cell.textContent = value;
    }
  });
  wrapper.append(table);
  return wrapper;
}

function render() {
  if (!project) {
    workspace.replaceChildren(projectHome());
    return;
  }
  const header = element('div', '', 'league-actions');
  header.append(element('strong', `${project.name} · ${project.year}`), uiButton('Leave project', () => {
    project = null;
    notify('');
    render();
  }));
  const tabs = element('nav', '', 'workspace-tabs');
  tabs.setAttribute('aria-label', 'Soccer project sections');
  for (const name of ['Setup', 'Teams & divisions', 'Season Center', 'History']) {
    const button = uiButton(name, () => { tab = name; notify(''); render(); }, 'workspace-tab');
    if (name === tab) button.classList.add('active');
    tabs.append(button);
  }
  const panels = { Setup: setupPanel, 'Teams & divisions': teamPanel, 'Season Center': seasonPanel, History: historyPanel };
  workspace.replaceChildren(header, tabs, panels[tab]());
}

function startSeason() {
  try {
    if ([...workspace.querySelectorAll('input[type="number"]')].some((field) => !field.reportValidity())) return;
    if (project.playoff.separateDivisions && project.playoff.size === 16 && project.playoff.draw === 'seeded' &&
        (project.divisions.length !== 2 || project.divisions.some(({ id }) => project.teams.filter((team) => team.division === id).length < 8))) {
      throw new Error('The MLS bracket needs two divisions with at least eight teams in each.');
    }
    if (project.playoff.size > project.teams.length) throw new Error('The playoff field cannot have more teams than the league.');
    const { weeks, nextExtraHomes } = scheduleLeague(project);
    project.extraHomes = nextExtraHomes;
    project.season = {
      weeks, week: 0, phase: 'regular', tieOrder: shuffle(project.teams.map((team) => team.id)),
      entryMode: 'automatic', playoff: null, champion: null
    };
    tab = 'Season Center';
    entryMode = 'automatic';
    notify('');
    save();
    render();
  } catch (error) {
    openForm('Could not create schedule', [element('p', error.message)], () => {});
    dialogForm.querySelector('[type="submit"]').hidden = true;
    dialogForm.querySelector('button[type="button"]').textContent = 'Close';
  }
}

function teamById(teamId) {
  return project.teams.find((team) => team.id === teamId);
}

function currentGames(season) {
  if (season.phase === 'regular') return season.weeks[season.week].map((game) => ({ game }));
  if (season.phase !== 'playoff') return [];
  return season.playoff.rounds[season.playoff.round].filter((tie) => !tie.winner)
    .map((tie) => ({ game: tie.games.at(-1), tie }));
}

function gameRules(tie) {
  return tie ? playoffGameRules(project.season.playoff, tie) : { tieRule: 'draw' };
}

function simulate(game, tie) {
  return simulateSoccer({ home: teamById(game.home), away: teamById(game.away), neutral: game.neutral, ...gameRules(tie) });
}

function settle(game, result, redraw = true) {
  const { regulation, minute, score, shootout } = result;
  game.result = { score, regulation, minute, shootout: shootout ? { tally: shootout.tally } : null };
  if (redraw) { save(); render(); }
}

function scoreText(result) {
  if (!result) return '–';
  const suffix = result.shootout ? ` (${result.shootout.tally.join('–')} pens)` : result.minute > 90 ? ' OT' : '';
  return result.score.join('–') + suffix;
}

function scoreEntry(game, tie, teams, regulation) {
  const rules = gameRules(tie);
  const previous = game.result;
  const scoreFields = (label, values) => {
    const inputs = teams.map((team, index) => input('number', values?.[index] ?? '', { min: 0, required: true }));
    const section = element('fieldset', '', 'league-score-fields');
    section.append(element('legend', label), ...inputs.map((field, index) => control(teams[index].name, field)));
    return { section, inputs, scores: () => inputs.map((field) => field.valueAsNumber) };
  };
  const extra = scoreFields('Goals scored in extra time', previous?.minute > 90
    ? previous.score.map((goals, index) => goals - previous.regulation[index]) : null);
  const pens = scoreFields('Penalty shootout score', previous?.shootout?.tally);
  function update() {
    const aggregate = regulation.map((goals, i) => goals + extra.scores()[i] + (rules.secondLeg?.[i] || 0));
    const showPens = extra.inputs.every((field) => field.validity.valid) && aggregate[0] === aggregate[1];
    pens.section.hidden = !showPens;
    pens.inputs.forEach((field) => { field.disabled = !showPens; });
  }
  openForm('Finish match result', [
    element('p', `90-minute score: ${regulation.join('–')}`), extra.section, pens.section
  ], () => {
    const score = regulation.map((goals, i) => goals + extra.scores()[i]);
    const tally = pens.section.hidden ? null : pens.scores();
    if (tally && (tally[0] === tally[1] || (Math.max(...tally) > 5 && Math.abs(tally[0] - tally[1]) !== 1))) {
      throw new Error('Enter a decisive shootout score. Beyond five goals, the winner can lead by only one.');
    }
    settle(game, { score, regulation, minute: 120, shootout: tally ? { tally } : null }, false);
  });
  dialogForm.oninput = update;
  dialog.addEventListener('close', () => { dialogForm.oninput = null; if (dialog.returnValue !== 'saved') render(); }, { once: true });
  update();
}

function fixtureCard(game, tie, refresh) {
  const card = element('article', '', 'week-game-card league-fixture');
  const teams = [teamById(game.home), teamById(game.away)];
  const actions = element('div', '', 'game-card-actions');
  actions.append(uiButton('Simulate', () => settle(game, simulate(game, tie)), 'mini-button'));
  actions.append(uiButton('Watch', () => {
    const match = simulate(game, tie);
    watchMatch(teams, match, () => settle(game, match), tie ? (match.minute > 90 ? 'Full time · OT' : 'Full time') : undefined);
  }, 'mini-button'));
  const editor = element('div', '', 'editable-score');
  const scoreInputs = teams.map((team, side) => {
    const field = input('number', game.result?.regulation?.[side] ?? '', { min: 0, required: true });
    field.inputMode = 'numeric';
    field.setAttribute('aria-label', `${team.name} goals after 90 minutes`);
    return field;
  });
  editor.append(scoreInputs[0], element('span', '–'), scoreInputs[1]);
  const note = element('small', '', 'soccer-score-note');
  function updateNote() {
    note.textContent = game.result?.minute > 90 ? `Final ${scoreText(game.result)}` : '';
  }
  function applyScore() {
    if (scoreInputs.some((field) => !field.validity.valid)) {
      if (game.result) {
        game.result = null;
        updateNote();
        save();
        refresh();
      }
      return;
    }
    const regulation = scoreInputs.map((field) => field.valueAsNumber);
    if (regulation.every((score, i) => score === game.result?.regulation?.[i])) return;
    const rules = gameRules(tie);
    if (rules.tieRule === 'shootout' && needsExtraTime(regulation, rules.secondLeg)) {
      scoreEntry(game, tie, teams, regulation);
      return;
    }
    settle(game, { score: regulation, regulation, minute: 90 }, false);
    updateNote();
    save();
    refresh();
  }
  editor.addEventListener('change', applyScore);
  editor.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') { event.preventDefault(); applyScore(); }
  });
  updateNote();
  if (game.neutral) card.append(element('small', 'Neutral venue'));
  const line = element('div', '', 'game-card-teams');
  const center = element('div', '', 'game-card-score-actions');
  center.append(editor, note, actions);
  line.append(teamLabel(teams[0], true), center, teamLabel(teams[1], true));
  card.append(line);
  return card;
}

function standingsTable(rows, colors, badges = true) {
  const classes = (index) => {
    if (!colors) return '';
    if (index + 1 <= colors.green || index >= rows.length - (colors.bottomGreen || 0)) return 'league-green';
    if (index + 1 <= colors.blue) return 'league-blue';
    if (index >= rows.length - colors.red) return 'league-red';
    return '';
  };
  return table(['#', 'Team', 'P', 'W', 'D', 'L', 'GF', 'GA', 'GD', 'Pts'],
    rows.map((row, i) => [
      i + 1, badges ? teamLabel(row.team) : row.team.name,
      row.played, row.wins, row.draws, row.losses, row.goalsFor, row.goalsAgainst, row.difference, row.points
    ]), classes);
}

function showTables(section, rows, games) {
  section.append(element('h4', 'League standings'), standingsTable(rows, project.colors));
  for (const division of project.divisions) {
    const members = rows.filter((row) => row.team.division === division.id);
    if (!members.length) continue;
    section.append(element('h4', division.name),
      standingsTable(rankRows(members, games, project.season.tieOrder), project.divisionColors));
  }
}

function renderBracket(playoff) {
  const section = element('div', '', 'league-bracket');
  const divisionRank = (teamId) => playoff.divisionSeeds?.find(({ teams }) => teams.includes(teamId))?.teams.indexOf(teamId);
  const showDivision = (index, match) => {
    if (!playoff.divisionSeeds || index === playoff.formats.length - 1) return '';
    const count = playoff.divisionSize / 2 ** (index + 1);
    return playoff.divisionSeeds[Math.floor(match / count)]?.name || '';
  };
  for (let index = 0; index < playoff.formats.length; index++) {
    const fromFinal = playoff.formats.length - 1 - index;
    const column = element('section', '', 'league-bracket-round');
    column.append(element('h4', roundName(fromFinal)), element('small', formats[playoff.formats[index]]));
    const round = playoff.rounds[index];
    if (!round && playoff.draw === 'random') column.append(element('p', 'Draw after previous round'));
    if (!round && playoff.draw === 'seeded') {
      for (let match = 0; match < 2 ** fromFinal; match++) {
        const block = element('article', '', 'league-bracket-tie');
        const previous = playoff.rounds[index - 1];
        const label = showDivision(index, match);
        if (label) block.append(element('strong', label));
        for (const source of [match * 2, match * 2 + 1]) {
          const winner = previous?.[source]?.winner;
          block.append(winner ? teamLabel(teamById(winner)) : element('span', `Winner of match ${source + 1}`));
        }
        column.append(block);
      }
    }
    for (const [match, tie] of (round || []).entries()) {
      const block = element('article', '', 'league-bracket-tie');
      const label = showDivision(index, match);
      block.append(element('small', label ? `${label} · Match ${match + 1}` : `Match ${match + 1}`));
      for (const teamId of [tie.a, tie.b]) {
        const row = element('div', '', 'league-seed');
        row.append(element('span', teamId ? `#${(divisionRank(teamId) ?? playoff.seeds.indexOf(teamId)) + 1}` : ''),
          teamId ? teamLabel(teamById(teamId)) : element('span', 'Bye'));
        if (teamId && tie.winner === teamId) row.classList.add('league-advances');
        block.append(row);
      }
      const completed = tie.games.filter((game) => game.result);
      if (playoff.formats[index] === 'legs' && completed.length) {
        const aggregate = [0, 0];
        for (const game of completed) {
          aggregate[game.home === tie.a ? 0 : 1] += game.result.score[0];
          aggregate[game.away === tie.a ? 0 : 1] += game.result.score[1];
        }
        block.append(element('strong', `Aggregate ${aggregate.join('–')}`));
      }
      if (playoff.formats[index].startsWith('best') && completed.length) {
        const wins = [0, 0];
        for (const game of completed) {
          const [home, away] = game.result.shootout?.tally || game.result.score;
          const winner = home > away ? game.home : game.away;
          wins[winner === tie.a ? 0 : 1]++;
        }
        block.append(element('strong', `Series ${wins.join('–')}`));
      }
      for (const game of completed) {
        block.append(element('small', `${teamById(game.home).name} ${scoreText(game.result)} ${teamById(game.away).name}`));
      }
      column.append(block);
    }
    section.append(column);
  }
  return section;
}

function finishSeason(winner, rows, games) {
  const season = project.season;
  season.phase = 'complete';
  season.champion = winner;
  const archive = (records) => records.map(({ team, ...stats }) => ({ ...stats, team: { ...team } }));
  project.history.push({
    year: project.year, name: project.name, champion: { ...teamById(winner) }, colors: project.colors, divisionColors: project.divisionColors,
    rows: archive(rows),
    divisions: project.divisions.map((division) => ({
      name: division.name,
      rows: archive(rankRows(rows.filter((row) => row.team.division === division.id), games, season.tieOrder))
    }))
  });
}

function advanceWeek() {
  const season = project.season;
  if (!currentGames(season).every(({ game }) => game.result)) return;
  const games = season.weeks.flat();
  const rows = standings(project.teams, games, season.tieOrder);
  if (season.phase === 'regular') {
    if (season.week + 1 < season.weeks.length) season.week++;
    else if (project.playoff.size) {
      const seeds = playoffSeeds(project, rows, games).slice(0, project.playoff.size);
      const count = Math.ceil(Math.log2(seeds.length));
      const settings = { ...project.playoff, formats: Array.from({ length: count }, (_, i) =>
        project.playoff.formats[count - 1 - i] || 'single') };
      const separate = settings.separateDivisions && settings.draw === 'seeded' && settings.size === 16;
      const divisionSeeds = separate ? project.divisions.map(({ id, name }) => ({
        name, teams: rankRows(rows.filter((row) => row.team.division === id), games, season.tieOrder)
          .slice(0, 8).map((row) => row.team.id)
      })) : [];
      season.playoff = createPlayoff(separate ? divisionSeeds.flatMap(({ teams }) => teams) : seeds, settings, divisionSeeds);
      season.phase = 'playoff';
    } else finishSeason(rows[0].team.id, rows, games);
  } else {
    const champion = advancePlayoff(season.playoff);
    if (champion) finishSeason(champion, rows, games);
  }
  save();
  render();
}

function canReviewRoster() {
  return Boolean(project.colors?.red && leagues.filter(({ country }) => country === project.country).length > 1);
}

function reviewRoster(rows) {
  const count = project.colors.red;
  const candidates = rows.slice(-count).filter((_, index) =>
    rows.length - Math.min(count, rows.length) + index >= Math.max(project.colors.green, project.colors.blue));
  const leaving = candidates.map(({ team }) => {
    const box = input('checkbox', team.id);
    return { box, label: control(teamLabel(team), box) };
  });
  for (const { box, label } of leaving) {
    label.classList.add('roster-review-choice');
    box.checked = true;
  }
  const available = availableClubs(project.country);
  const search = input('search', '', { placeholder: 'Search clubs' });
  const incoming = available.map((team) => {
    const box = input('checkbox', team.id);
    const label = control(teamLabel(team), box);
    label.classList.add('roster-review-choice');
    return { team, box, label };
  });
  const list = element('div', '', 'roster-review-list');
  list.append(...incoming.map(({ label }) => label));
  const allowance = element('p', '');
  const limit = () => leaving.filter(({ box }) => box.checked).length;
  function refresh() {
    const query = search.value.trim().toLowerCase();
    const selected = incoming.filter(({ box }) => box.checked).length;
    allowance.textContent = `${selected} of up to ${limit()} replacements selected.`;
    for (const { team, box, label } of incoming) {
      label.hidden = !box.checked && !team.name.toLowerCase().includes(query);
      box.disabled = !box.checked && selected >= limit();
    }
  }
  openForm('Review promotion and relegation', [
    element('h3', 'Relegation candidates'),
    element('p', leaving.length ? 'Uncheck any club you want to keep.' : 'There are no clubs in the red zone.'),
    ...leaving.map(({ label }) => label),
    element('h3', `Promote from ${project.country}`),
    allowance, control('Find a replacement', search), list
  ], () => {
    const outgoing = new Set(leaving.filter(({ box }) => box.checked).map(({ box }) => box.value));
    const replacements = incoming.filter(({ box }) => box.checked).map(({ team }) => team);
    if (replacements.length > outgoing.size) throw new Error('Choose no more than one replacement per departing club.');
    if (project.teams.length - outgoing.size + replacements.length < 2) throw new Error('Keep at least two clubs in the league.');
    project.teams = project.teams.filter(({ id }) => !outgoing.has(id));
    project.teams.push(...replacements.map((team) => ({ ...team, division: '' })));
    nextYear();
  });
  dialogForm.oninput = refresh;
  dialogForm.querySelector('[type="submit"]').textContent = `Confirm and start ${project.year + 1}`;
  refresh();
}

function nextYear() {
  project.year++;
  project.season = null;
  if (project.ratingMode === 'vary') {
    for (const team of project.teams) {
      team.rating = Math.min(100, Math.max(0, team.rating + Math.floor(Math.random() * 5) - 2));
    }
  }
  tab = 'Setup';
  save();
  render();
}

function seasonPanel() {
  const section = element('section', '', 'workspace-panel league-stack');
  const season = project.season;
  if (!season) {
    section.append(element('p', 'Create a schedule from Setup to start the season.'));
    return section;
  }
  const games = season.weeks.flat();
  const rows = standings(project.teams, games, season.tieOrder);
  const layout = element('div', '', 'week-layout');
  const matchList = element('div', '', 'league-stack');
  const sidebar = element('aside', '', 'week-side-panel league-stack');
  if (season.phase === 'complete') {
    const champ = element('h2', 'Champion · ');
    champ.append(teamLabel(teamById(season.champion)));
    section.append(champ);
    if (canReviewRoster()) {
      section.append(uiButton('Review promotion and relegation', () => reviewRoster(rows), 'primary-button'));
    }
    section.append(uiButton(`Start ${project.year + 1} with the same clubs`, nextYear, canReviewRoster() ? 'secondary-button' : 'primary-button'));
  } else {
    const round = season.playoff;
    const fixtures = currentGames(season);
    const heading = season.phase === 'regular' ? `Week ${season.week + 1} of ${season.weeks.length}`
      : roundName(round.formats.length - 1 - round.round);
    const toolbar = element('div', '', 'week-toolbar');
    const lead = element('div', '');
    lead.append(element('strong', heading));
    const actions = element('div', '', 'league-actions');
    const mode = select([['automatic', 'Automatic'], ['manual', 'Manual']], entryMode);
    onChange(mode, () => { entryMode = mode.value; season.entryMode = mode.value; }, true);
    actions.append(control('Results this week', mode));
    const progress = element('span', '', 'soccer-week-progress');
    actions.append(progress);
    const refreshProgress = () => {
      const pending = fixtures.filter(({ game }) => !game.result);
      progress.replaceChildren();
      if (!pending.length) {
        const lastWeek = season.phase === 'regular' && season.week === season.weeks.length - 1;
        const label = lastWeek ? (project.playoff.size ? 'Start playoffs' : 'Finish season') : 'Advance';
        progress.append(uiButton(label, advanceWeek, 'primary-button'));
      } else if (entryMode === 'automatic') {
        progress.append(uiButton(pending.length === fixtures.length ? 'Simulate all games' : 'Simulate remaining games', () => {
          for (const { game, tie } of pending) settle(game, simulate(game, tie), false);
          save();
          render();
        }, 'primary-button'));
      }
    };
    const refresh = () => {
      refreshProgress();
      sidebar.replaceChildren();
      showTables(sidebar, standings(project.teams, games, season.tieOrder), games);
    };
    refreshProgress();
    toolbar.append(lead, actions);
    section.append(toolbar);
    const list = element('div', '', 'game-list league-stack');
    fixtures.forEach(({ game, tie }) => list.append(fixtureCard(game, tie, refresh)));
    matchList.append(list);
    if (season.phase === 'regular') {
      const playing = new Set(fixtures.flatMap(({ game }) => [game.home, game.away]));
      const idle = project.teams.filter((team) => !playing.has(team.id));
      if (idle.length) matchList.append(element('p', 'Byes: ' + idle.map((team) => team.name).join(', ')));
    }

  }
  if (season.playoff) section.append(element('h3', 'Playoff bracket'), renderBracket(season.playoff));
  showTables(sidebar, rows, games);
  layout.append(matchList, sidebar);
  section.append(layout);
  return section;
}

function historyPanel() {
  const section = element('section', '', 'workspace-panel league-stack');
  section.append(element('h2', 'Season history'));
  if (!project.history.length) section.append(element('p', 'No completed seasons yet.'));
  for (const year of [...project.history].reverse()) {
    section.append(uiButton(`${year.year} · ${year.champion.name}`, () => {
      const tables = [teamLabel(year.champion), element('h3', 'Final standings'), standingsTable(year.rows, year.colors)];
      for (const division of year.divisions) {
        if (division.rows.length) tables.push(element('h3', division.name), standingsTable(division.rows, year.divisionColors));
      }
      openForm(`${year.year} results`, tables, () => {});
      dialogForm.querySelector('[type="submit"]').hidden = true;
      dialogForm.querySelector('button[type="button"]').textContent = 'Close';
    }, 'history-year'));
  }
  return section;
}

render();
if (storageError) notify('Saved projects could not be read from this browser.', true);
