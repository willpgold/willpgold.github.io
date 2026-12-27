import { simulateSoccer } from './soccer-engine.js?v=e290208';
import { clubs, countries } from './soccer-roster.js?v=d505fff';
import { renderResult, teamLabel, watchMatch } from './soccer-watch.js?v=e62b450';

const form = document.querySelector('#soccer-settings');
const fields = form.elements;
const result = document.querySelector('#soccer-result');
for (const [side, select] of [fields.home, fields.away].entries()) {
  clubs.forEach((team) => select.add(new Option(team.name, team.id)));
  select.add(new Option('Custom team', 'custom'));
  select.value = side === 0 ? '331' : '367';
  const prefix = side === 0 ? 'home' : 'away';
  const mark = document.querySelector(`[data-picker-mark="${prefix}"]`);
  const ratingTeam = document.querySelector(`[data-rating-team="${prefix}"]`);
  const custom = document.createElement('input');
  custom.name = side === 0 ? 'customHome' : 'customAway';
  custom.maxLength = 40;
  custom.placeholder = 'Team name';
  const label = document.createElement('label');
  label.append('Custom team name', custom);
  select.closest('.soccer-picker').append(label);
  function updateCustom() {
    const team = clubs.find((club) => club.id === select.value);
    const enabled = select.value === 'custom';
    const selected = team || { name: enabled ? custom.value.trim() || 'Custom team' : 'Choose a team' };
    const ratingLabel = teamLabel(selected);
    const ratingCrest = document.createElement('span');
    ratingCrest.className = 'rating-logo';
    const image = ratingLabel.querySelector('img');
    if (image) ratingCrest.append(image);
    const ratingName = document.createElement('strong');
    ratingName.textContent = selected.name;
    ratingTeam.replaceChildren(ratingCrest, ratingName);
    const crest = teamLabel(selected).querySelector('img');
    mark.replaceChildren(...(crest ? [crest] : []));
    if (team) {
      fields[prefix + 'Attack'].value = team.attack;
      fields[prefix + 'Defense'].value = team.defense;
    }
    label.hidden = !enabled;
    custom.disabled = !enabled;
    custom.required = enabled;
  }
  select.addEventListener('change', updateCustom);
  custom.addEventListener('input', updateCustom);
  updateCustom();
  createSearchPicker(select, prefix);
}

function createSearchPicker(select, side) {
  const wrap = select.closest('.select-wrap');
  const country = document.createElement('select');
  country.setAttribute('aria-label', `${side === 'home' ? 'Home' : 'Away'} team country`);
  country.className = 'soccer-country-picker';
  countries.forEach((name) => country.add(new Option(name, name)));
  country.value = clubs.find(({ id }) => id === select.value)?.country || '';
  const countryLabel = document.createElement('label');
  countryLabel.append('Country', country);
  wrap.before(countryLabel);
  const search = document.createElement('input');
  search.type = 'text';
  search.className = 'team-picker-input';
  search.autocomplete = 'off';
  search.placeholder = 'Search teams';
  search.id = select.id;
  select.removeAttribute('id');
  select.hidden = true;

  const list = document.createElement('div');
  list.className = 'team-picker-list';
  list.hidden = true;
  list.id = `${search.id}-matches`;
  search.setAttribute('aria-controls', list.id);
  wrap.append(search, list);

  const normalize = (value) => value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  const options = [...select.options].map((option) => ({
    value: option.value,
    name: option.text,
    club: clubs.find(({ id }) => id === option.value)
  }));
  function close() {
    list.hidden = true;
    search.value = select.selectedOptions[0]?.text || '';
  }
  function choose(value) {
    select.value = value;
    select.dispatchEvent(new Event('change', { bubbles: true }));
    search.focus();
    close();
  }
  function show(value) {
    const query = normalize(value.trim());
    const matches = options.filter(({ name, club }) => (!club || club.country === country.value) && normalize(name).includes(query));
    list.replaceChildren();
    for (const { value, name, club } of matches) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'team-picker-option';
      const mark = document.createElement('span');
      mark.className = 'team-mark small';
      const logo = club && teamLabel(club).querySelector('img');
      if (logo) mark.append(logo);
      const label = document.createElement('span');
      label.textContent = name;
      button.append(mark, label);
      button.addEventListener('click', () => choose(value));
      list.append(button);
    }
    if (!matches.length) {
      const empty = document.createElement('span');
      empty.className = 'team-picker-empty';
      empty.textContent = 'No matching teams';
      list.append(empty);
    }
    list.hidden = false;
  }
  country.addEventListener('change', () => {
    select.selectedIndex = -1;
    select.dispatchEvent(new Event('change', { bubbles: true }));
    search.value = '';
    search.focus();
    show('');
  });
  search.addEventListener('focus', () => { search.select(); show(''); });
  search.addEventListener('click', () => { if (list.hidden) { search.select(); show(''); } });
  search.addEventListener('input', () => show(search.value));
  wrap.addEventListener('click', (event) => {
    if (!event.target.closest('.team-picker-list') && event.target !== search) search.focus();
  });
  document.addEventListener('pointerdown', (event) => {
    if (!list.hidden && !wrap.contains(event.target)) close();
  });
  wrap.addEventListener('focusout', (event) => { if (!wrap.contains(event.relatedTarget)) close(); });
  wrap.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !list.hidden) {
      event.preventDefault();
      search.focus();
      close();
    } else if (event.key === 'Enter' && event.target === search && !list.hidden) {
      event.preventDefault();
      list.querySelector('button')?.click();
    } else if (['ArrowDown', 'ArrowUp'].includes(event.key) && !list.hidden) {
      event.preventDefault();
      const buttons = [...list.querySelectorAll('button')];
      const current = buttons.indexOf(document.activeElement);
      const next = event.key === 'ArrowDown' ? current + 1 : current - 1;
      if (next < 0 && current >= 0) search.focus();
      else buttons[next < 0 ? buttons.length - 1 : next]?.focus();
    }
  });
  close();
}

fields.tieRule.addEventListener('change', () => {
  const extra = fields.tieRule.value === 'extra';
  document.querySelector('#extra-options').hidden = !extra;
  fields.extraRule.disabled = !extra;
});

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const matchup = [
    clubs.find(({ id }) => id === fields.home.value) || { name: fields.customHome.disabled ? '' : fields.customHome.value.trim() },
    clubs.find(({ id }) => id === fields.away.value) || { name: fields.customAway.disabled ? '' : fields.customAway.value.trim() }
  ];
  const [home, away] = matchup;
  const error = document.querySelector('#soccer-error');
  if (!home.name || !away.name || (home.id && away.id ? home.id === away.id : home.name.toLowerCase() === away.name.toLowerCase())) {
    error.textContent = 'Enter two different team names.';
    error.hidden = false;
    return;
  }
  error.hidden = true;
  const match = simulateSoccer({
    home: { attack: fields.homeAttack.valueAsNumber, defense: fields.homeDefense.valueAsNumber },
    away: { attack: fields.awayAttack.valueAsNumber, defense: fields.awayDefense.valueAsNumber },
    neutral: fields.venue.value === 'neutral',
    tieRule: fields.tieRule.value === 'extra' ? fields.extraRule.value : 'draw'
  });
  if (event.submitter?.value === 'watch') watchMatch(matchup, match, () => renderResult(result, matchup, match));
  else renderResult(result, matchup, match);
});
