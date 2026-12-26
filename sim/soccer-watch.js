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

const nameOf = (team) => typeof team === 'string' ? team : team.name;

export function teamLabel(team, stacked = false) {
  const label = element('span', '', stacked ? 'soccer-team score-team soccer-team-stack' : 'soccer-team');
  if (team.logo) {
    const image = element('img', '');
    image.src = team.logo;
    image.alt = '';
    image.loading = 'lazy';
    image.addEventListener('error', () => image.remove(), { once: true });
    label.append(image);
  }
  label.append(stacked ? element('strong', nameOf(team)) : nameOf(team));
  return label;
}

export function element(tag, content, className = '') {
  const node = document.createElement(tag);
  node.textContent = content;
  node.className = className;
  return node;
}

function showScore(container, names, score) {
  const numbers = element('div', '', 'score-number');
  numbers.append(element('span', score[0]), element('b', '–'), element('span', score[1]));
  container.replaceChildren(
    teamLabel(names[0], true),
    numbers,
    teamLabel(names[1], true)
  );
}

function outcome(names, match) {
  const [home, away] = match.shootout?.tally || match.score;
  if (home === away) return 'Draw';
  return `${nameOf(names[home > away ? 0 : 1])} wins${match.shootout ? ' on penalties' : ''}`;
}

export function renderResult(result, names, match) {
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
    const heading = element('div', '', 'plays-header');
    const title = element('div', '');
    title.append(element('span', '', 'play-live'), element('strong', 'GOAL LOG'));
    heading.append(title);
    result.append(element('div', '', 'result-divider'), heading, columns);
  }
}

function makeGoalColumns(names) {
  const columns = element('div', '', 'soccer-goal-columns');
  names.forEach((name) => {
    const list = element('ul', '');
    list.setAttribute('aria-label', `${nameOf(name)} goals`);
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
    row.append(teamLabel(name));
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

export async function watchMatch(names, match, onFinish, description = outcome(names, match)) {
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
      liveGoal.replaceChildren(element('span', '⚽'), element('strong', 'GOAL'), teamLabel(names[side]));
    }
    await wait(side === undefined ? 250 : 2000);
  }
  if (token !== playback) return;
  liveGoal.hidden = true;
  if (match.shootout) await watchShootout(names, match.shootout.attempts, token);
  if (token !== playback) return;
  liveResult.textContent = description;
  onFinish?.();
}

if (dialog) {
  document.querySelector('#soccer-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => { playback++; });
}
