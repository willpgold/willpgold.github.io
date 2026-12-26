import { simulateSoccer } from './soccer-engine.js?v=344a557';

const form = document.querySelector('#soccer-settings');
const fields = form.elements;
const result = document.querySelector('#soccer-result');
const dialog = document.querySelector('#soccer-watch');
const liveGoals = document.querySelector('#soccer-live-goals');
const liveScore = document.querySelector('#soccer-live-score');
const clock = document.querySelector('#soccer-minute');
const liveGoal = document.querySelector('#soccer-live-goal');
const shootoutPanel = document.querySelector('#soccer-shootout');
const penaltyRows = document.querySelector('#soccer-penalty-rows');
const penaltyScore = document.querySelector('#soccer-penalty-score');
const liveResult = document.querySelector('#soccer-live-result');
let playback = 0;

const teams = ['Brighton', 'Tottenham', 'Custom team'];
for (const [side, select] of [fields.home, fields.away].entries()) {
  teams.forEach((team) => select.add(new Option(team, team)));
  select.value = teams[side];
  const custom = document.createElement('input');
  custom.name = side === 0 ? 'customHome' : 'customAway';
  custom.maxLength = 40;
  custom.placeholder = 'Team name';
  const label = document.createElement('label');
  label.append('Custom team name', custom);
  select.parentElement.after(label);
  function updateCustom() {
    const enabled = select.value === 'Custom team';
    label.hidden = !enabled;
    custom.disabled = !enabled;
    custom.required = enabled;
  }
  select.addEventListener('change', updateCustom);
  updateCustom();
}

fields.tieRule.addEventListener('change', () => {
  const extra = fields.tieRule.value === 'extra';
  document.querySelector('#extra-options').hidden = !extra;
  fields.extraRule.disabled = !extra;
});

function element(tag, content, className = '') {
  const node = document.createElement(tag);
  node.textContent = content;
  node.className = className;
  return node;
}

function showScore(container, names, score) {
  container.replaceChildren(
    element('span', names[0]),
    element('strong', score.join('–')),
    element('span', names[1])
  );
}

function outcome(names, match) {
  const [home, away] = match.shootout?.tally || match.score;
  if (home === away) return 'Draw';
  return `${names[home > away ? 0 : 1]} wins${match.shootout ? ' on penalties' : ''}`;
}

function renderResult(names, match) {
  const score = element('div', '', 'soccer-score');
  showScore(score, names, match.score);
  result.replaceChildren(element('p', match.minute > 90 ? 'OT' : 'Full time', 'soccer-result-note'), score);
  if (match.shootout) {
    result.append(element('p', `(${match.shootout.tally.join('–')} on penalties)`, 'soccer-result-note'));
  }
  result.append(element('p', outcome(names, match), 'soccer-result-note'));
  if (match.goals.length) {
    const columns = makeGoalColumns(names);
    match.goals.forEach(({ side, minute }) => addGoal(columns, side, minute));
    result.append(columns);
  }
}

function makeGoalColumns(names) {
  const columns = element('div', '', 'soccer-goal-columns');
  names.forEach((name) => {
    const list = element('ul', '');
    list.setAttribute('aria-label', `${name} goals`);
    columns.append(list);
  });
  return columns;
}

function addGoal(columns, side, minute) {
  columns.children[side].append(element('li', `⚽ ${minute}′`));
}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function watchShootout(names, attempts, token) {
  shootoutPanel.hidden = false;
  penaltyScore.textContent = '0–0 on penalties';
  const dots = names.map((name) => {
    const row = element('div', '', 'penalty-row');
    row.append(element('strong', name));
    const slots = Array.from({ length: 5 }, () => element('span', '', 'penalty-dot'));
    slots.forEach((dot) => {
      dot.setAttribute('role', 'img');
      dot.setAttribute('aria-label', 'Kick pending');
    });
    row.append(...slots);
    penaltyRows.append(row);
    return slots;
  });
  const tally = [0, 0];
  await wait(500);
  for (const { round, side, scored } of attempts) {
    if (token !== playback) return;
    if (round && round % 5 === 0 && side === 0) {
      dots.flat().forEach((dot) => {
        delete dot.dataset.result;
        dot.setAttribute('aria-label', 'Kick pending');
      });
    }
    const dot = dots[side][round % 5];
    dot.dataset.result = scored ? 'scored' : 'missed';
    dot.setAttribute('aria-label', `Kick ${round + 1}: ${dot.dataset.result}`);
    if (scored) tally[side]++;
    penaltyScore.textContent = `${tally.join('–')} on penalties`;
    await wait(1000);
  }
}

async function watchMatch(names, match) {
  const token = ++playback;
  const score = [0, 0];
  const goals = new Map(match.goals.map(({ minute, side }) => [minute, side]));
  showScore(liveScore, names, score);
  const columns = makeGoalColumns(names);
  liveGoals.replaceChildren(columns);
  liveGoals.hidden = true;
  clock.textContent = '0′';
  liveGoal.hidden = true;
  shootoutPanel.hidden = true;
  penaltyRows.replaceChildren();
  liveResult.textContent = '';
  result.replaceChildren(element('p', 'Match in progress.'));
  dialog.showModal();

  for (let minute = 1; minute <= match.minute; minute++) {
    if (token !== playback) return;
    clock.textContent = `${minute}′`;
    const side = goals.get(minute);
    liveGoal.hidden = side === undefined;
    if (side !== undefined) {
      score[side]++;
      addGoal(columns, side, minute);
      liveGoals.hidden = false;
      showScore(liveScore, names, score);
      liveGoal.replaceChildren(element('span', '⚽'), element('strong', 'GOAL'), element('div', names[side]));
    }
    await wait(side === undefined ? 250 : 2000);
  }
  if (token !== playback) return;
  liveGoal.hidden = true;
  if (match.shootout) await watchShootout(names, match.shootout.attempts, token);
  if (token !== playback) return;
  liveResult.textContent = outcome(names, match);
  renderResult(names, match);
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const names = [
    fields.customHome.disabled ? fields.home.value : fields.customHome.value.trim(),
    fields.customAway.disabled ? fields.away.value : fields.customAway.value.trim()
  ];
  const error = document.querySelector('#soccer-error');
  if (names.some((name) => !name) || names[0].toLowerCase() === names[1].toLowerCase()) {
    error.textContent = 'Enter two different team names.';
    error.hidden = false;
    return;
  }
  error.hidden = true;
  const match = simulateSoccer({
    home: { attack: fields.homeAttack.valueAsNumber, defense: fields.homeDefense.valueAsNumber },
    away: { attack: fields.awayAttack.valueAsNumber, defense: fields.awayDefense.valueAsNumber },
    neutral: fields.neutral.checked,
    tieRule: fields.tieRule.value === 'extra' ? fields.extraRule.value : 'draw'
  });
  if (event.submitter?.value === 'watch') watchMatch(names, match);
  else renderResult(names, match);
});

document.querySelector('#soccer-close').addEventListener('click', () => dialog.close());
dialog.addEventListener('close', () => {
  playback++;
  if (!result.querySelector('.soccer-score')) result.replaceChildren(element('p', 'Ready for kickoff.'));
});
