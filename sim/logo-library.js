import { clubs, leagues } from './soccer-roster.js?v=fdfda41';

function renderGroup(container, name, teams) {
  const details = document.createElement('details');
  details.className = 'logo-conference';

  const summary = document.createElement('summary');
  const title = document.createElement('strong');
  title.textContent = name;
  const count = document.createElement('span');
  count.textContent = `${teams.length} teams`;
  summary.append(title, count);

  const grid = document.createElement('div');
  grid.className = 'sec-logo-grid';
  for (const team of teams) {
    const card = document.createElement('div');
    card.className = 'sec-logo-card';
    const mark = document.createElement('span');
    mark.className = 'sec-logo-mark';
    const fallback = () => { mark.textContent = team.abbr || team.name.slice(0, 3).toUpperCase(); };
    const source = team.logo || team.logoUrl;
    if (source) {
      const image = document.createElement('img');
      image.src = source;
      image.alt = '';
      image.loading = 'lazy';
      image.className = 'team-mark-image';
      image.addEventListener('error', fallback, { once: true });
      mark.append(image);
    } else fallback();

    const label = document.createElement('span');
    label.textContent = team.name;
    card.append(mark, label);
    grid.append(card);
  }
  details.append(summary, grid);
  container.append(details);
}

const football = document.querySelector('#team-logo-gallery');
const conferences = new Map();
for (const team of window.GOLD_SIMS_TEAMS) {
  if (!conferences.has(team.conference)) conferences.set(team.conference, []);
  conferences.get(team.conference).push(team);
}
for (const [name, teams] of conferences) renderGroup(football, name, teams);
renderGroup(football, 'FCS teams', window.GOLD_SIMS_FCS_LOGOS);

const soccer = document.querySelector('#soccer-logo-gallery');
const assigned = new Set();
for (const { name, teams } of leagues) {
  renderGroup(soccer, name, teams);
  teams.forEach(({ id }) => assigned.add(id));
}
renderGroup(soccer, 'Unassigned clubs', clubs.filter(({ id }) => !assigned.has(id)));
