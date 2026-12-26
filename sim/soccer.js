import { simulateSoccer } from './soccer-engine.js?v=e290208';
import { clubs } from './soccer-roster.js?v=fdfda41';
import { renderResult, teamLabel, watchMatch } from './soccer-watch.js?v=020f1c9';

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
    const selected = team || { name: custom.value.trim() || 'Custom team' };
    ratingTeam.replaceChildren(teamLabel(selected));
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
}

fields.tieRule.addEventListener('change', () => {
  const extra = fields.tieRule.value === 'extra';
  document.querySelector('#extra-options').hidden = !extra;
  fields.extraRule.disabled = !extra;
});

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const names = [
    fields.customHome.disabled ? fields.home.selectedOptions[0].textContent : fields.customHome.value.trim(),
    fields.customAway.disabled ? fields.away.selectedOptions[0].textContent : fields.customAway.value.trim()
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
  const matchup = names.map((name, side) => {
    const select = side === 0 ? fields.home : fields.away;
    return clubs.find((club) => club.id === select.value) || { name };
  });
  if (event.submitter?.value === 'watch') watchMatch(matchup, match, () => renderResult(result, matchup, match));
  else renderResult(result, matchup, match);
});
