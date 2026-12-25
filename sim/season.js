/* GOLD SIMS project and full-season workflow. */
(() => {
  const STORE_KEY = 'gold-sims-projects-v1';
  const baseTeams = window.GOLD_SIMS_TEAMS || [];
  const $ = (id) => document.getElementById(id);
  const normalizedName = (name) => String(name || '').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
  const FCS_TEAMS = (window.GOLD_SIMS_FCS_LOGOS || []).map((team) => team.name);
  const fcsLogoByName = Object.fromEntries((window.GOLD_SIMS_FCS_LOGOS || []).map((team) => [normalizedName(team.name), team.logoUrl]));
  const FINAL_WEEK_RIVALRY_CAP = 20;
  const BOWL_NAMES = [
    'Celebration Bowl','Saluting Veterans Bowl','Frisco Bowl','San Juan Bowl','Boca Raton Bowl','Gasparilla Bowl','Myrtle Beach Bowl',
    'Famous Idaho Potato Bowl','Puerto Rico Bowl','Cure Bowl','Independence Bowl','New Orleans Bowl','Poinsettia Bowl','New Mexico Bowl',
    'Hawaiʻi Bowl','Pinstripe Bowl','Fenway Bowl',"Duke's Mayo Bowl",'68 Ventures Bowl','Cactus Bowl','Military Bowl','Holiday Bowl',
    'Birmingham Bowl','Pop-Tarts Bowl','Alamo Bowl','Gator Bowl','Music City Bowl','ReliaQuest Bowl','Las Vegas Bowl','Texas Bowl',
    'First Responder Bowl','AutoZone Liberty Bowl'
  ];
  const DEFAULT_RIVALRY_PAIRS = [
    ['Alabama','Auburn'],['Alabama','Tennessee'],['Alabama','LSU'],['Auburn','Georgia'],['Georgia','Florida'],['Georgia','Georgia Tech'],
    ['Florida','Florida State'],['Florida','Miami'],['Florida State','Miami'],['Clemson','South Carolina'],['Clemson','Georgia Tech'],['North Carolina','NC State'],
    ['North Carolina','Duke'],['Duke','Wake Forest'],['Virginia','Virginia Tech'],['Virginia Tech','Miami'],['Louisville','Kentucky'],['Pittsburgh','West Virginia'],
    ['Boston College','Syracuse'],['Syracuse','Pittsburgh'],['Notre Dame','USC'],['Notre Dame','Michigan'],['Notre Dame','Navy'],['Michigan','Ohio State'],
    ['Michigan','Michigan State'],['Michigan State','Penn State'],['Indiana','Purdue'],['Illinois','Northwestern'],['Wisconsin','Minnesota'],['Iowa','Minnesota'],
    ['Iowa','Iowa State'],['Nebraska','Colorado'],['Nebraska','Iowa'],['Penn State','Ohio State'],['Maryland','Penn State'],['Rutgers','Maryland'],
    ['Oklahoma','Texas'],['Oklahoma','Oklahoma State'],['Oklahoma State','Texas'],['Kansas','Missouri'],['Kansas State','Iowa State'],['Baylor','TCU'],
    ['Texas Tech','Baylor'],['Texas Tech','TCU'],['BYU','Utah'],['BYU','Utah State'],['Arizona','Arizona State'],['Colorado','Utah'],
    ['Arkansas','LSU'],['Arkansas','Texas'],['LSU','Ole Miss'],['LSU','Texas A&M'],['Ole Miss','Mississippi State'],['Mississippi State','Alabama'],
    ['Missouri','Arkansas'],['Kentucky','Tennessee'],['Vanderbilt','Tennessee'],['Army','Navy'],['Army','Air Force'],['Navy','Air Force'],
    ['Boise State','Fresno State'],['Boise State','Nevada'],['San Diego State','Fresno State'],['App State','Georgia Southern'],
    ['App State','Coastal Carolina'],['Georgia Southern','Georgia State'],['Troy','South Alabama'],['Memphis','UAB'],['Cincinnati','Louisville'],
    ['UCF','South Florida'],['Houston','Rice'],['SMU','TCU'],['Tulane','LSU'],['East Carolina','North Carolina'],['Marshall','West Virginia'],
    ['Oregon','Oregon State'],['Oregon','Washington'],['Washington','Washington State'],['California','Stanford'],['UCLA','USC'],['UCLA','California'],
    ['Arizona State','Colorado'],['Hawaiʻi','BYU'],['Wyoming','Colorado State'],['Colorado State','Air Force'],['New Mexico','New Mexico State']
  ];
  const clone = (value) => JSON.parse(JSON.stringify(value));
  const randomId = () => `p-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  const clampRating = (value) => Math.max(0, Math.min(100, Math.round(Number(value) || 0)));
  const seedDefaults = {
    gameMode: 'choose', rankingMode: 'automatic', rankedCount: 25, ratingMode: 'automatic',
    conferenceChampionships: true, playoffSize: 12, g6TeamsPerConference: 0, g6Routing: 'main',
    bowlsEnabled: false, autoBidConferences: ['ACC','Big Ten','Big 12','SEC']
  };
  let projects = readProjects();
  let activeId = localStorage.getItem(`${STORE_KEY}:active`) || '';
  let transientRanks = {};

  function readProjects() {
    try { return JSON.parse(localStorage.getItem(STORE_KEY) || '[]'); }
    catch { return []; }
  }

  function saveProjects() {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(projects));
      localStorage.setItem(`${STORE_KEY}:active`, activeId);
    } catch {
      message('season-setup-message', 'The browser could not save this project. Check available site storage.', true);
    }
  }

  function activeProject() { return projects.find((project) => project.id === activeId) || null; }
  function currentSeason(project = activeProject()) { return project?.season || null; }
  function locked(project = activeProject()) { return Boolean(project?.season && project.season.phase !== 'complete'); }
  function message(id, text, error = false) {
    const element = $(id);
    if (!element) return;
    element.textContent = text || '';
    element.classList.toggle('error', error);
  }

  function createProject(name) {
    const cleaned = name.trim() || `Project ${projects.length + 1}`;
    const teamData = clone(baseTeams).map((team) => ({ ...team, defaultLogoUrl: team.logoUrl || null, independentSchedule: team.isIndependent ? 'g6' : null, rivalries: [], history: [] }));
    const teamsByName = new Map(teamData.map((team) => [team.name.toLowerCase(), team]));
    DEFAULT_RIVALRY_PAIRS.forEach(([firstName, secondName]) => {
      const first = teamsByName.get(firstName.toLowerCase()); const second = teamsByName.get(secondName.toLowerCase());
      if (!first || !second || first.rivalries.length >= 3 || second.rivalries.length >= 3) return;
      if (!first.rivalries.includes(second.id)) first.rivalries.push(second.id);
      if (!second.rivalries.includes(first.id)) second.rivalries.push(first.id);
    });
    const conferenceMap = new Map();
    teamData.forEach((team) => {
      if (team.isIndependent || team.conference === 'Independent') return;
      if (!conferenceMap.has(team.conference)) conferenceMap.set(team.conference, team.powerConference === true);
    });
    const project = {
      id: randomId(), name: cleaned, currentYear: 2026, teams: teamData,
      conferences: [...conferenceMap].map(([conferenceName, power]) => ({ name: conferenceName, power })),
      settings: clone(seedDefaults), history: [], season: null, createdAt: new Date().toISOString()
    };
    projects.push(project);
    activeId = '';
    saveProjects();
    renderAll();
    return project;
  }

  function createTeamSlug(name) {
    return name.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  }

  function initialDivision(project, conference) {
    const members=project.teams.filter((team)=>team.conference===conference&&team.division);
    const divisions=[...new Set(members.map((team)=>team.division))];
    if(divisions.length<2)return null;
    return divisions.map((division)=>({division,count:members.filter((team)=>team.division===division).length})).sort((a,b)=>a.count-b.count)[0]?.division||null;
  }

  function powerConference(project, name) {
    return project.conferences.some((conference) => conference.name === name && conference.power);
  }

  function isGroupOf6(team, project) {
    if (team.isIndependent || team.conference === 'Independent') return false;
    return !powerConference(project, team.conference);
  }

  function updateProjectSelect() {
    const select = $('project-select');
    select.replaceChildren();
    if (!projects.length) select.append(new Option('No projects yet', ''));
    projects.forEach((project) => select.append(new Option(project.name, project.id)));
    select.value = activeId;
    const current=activeProject();
    $('project-empty').hidden = true;
    $('project-content').hidden = !current;
    $('project-home').hidden = Boolean(current);
    $('project-heading-controls').hidden = !current;
    $('project-home').replaceChildren();
    const intro=document.createElement('div');intro.className='project-home-intro';
    const title=document.createElement('h3');title.textContent='Your projects';const sub=document.createElement('p');sub.textContent='Each project has its own teams, conference setup, ratings, and saved seasons.';intro.append(title,sub);
    const form=document.createElement('div');form.className='project-create-form';const input=document.createElement('input');input.id='new-project-name';input.maxLength=40;input.placeholder='Project name';input.setAttribute('aria-label','New project name');const create=document.createElement('button');create.id='create-project';create.className='primary-button';create.textContent='Create project';form.append(input,create);
    const list=document.createElement('div');list.className='project-home-list';
    projects.forEach((project)=>{const card=document.createElement('article');card.className='project-home-card';const name=document.createElement('strong');name.textContent=project.name;const details=document.createElement('span');details.textContent=`${project.teams.length} teams · ${project.currentYear}${project.history?.length?` · ${project.history.length} completed season${project.history.length===1?'':'s'}`:''}`;const actions=document.createElement('div');const open=document.createElement('button');open.className='secondary-button';open.textContent='Open project';open.addEventListener('click',()=>{activeId=project.id;saveProjects();renderAll();});const del=document.createElement('button');del.className='danger-button';del.textContent='Delete';del.addEventListener('click',()=>{if(!window.confirm(`Delete project “${project.name}” and its saved seasons?`))return;projects=projects.filter((item)=>item.id!==project.id);saveProjects();renderAll();});actions.append(open,del);card.append(name,details,actions);list.append(card);});
    if(!projects.length){const empty=document.createElement('p');empty.className='project-home-empty';empty.textContent='Create a project to get started. New projects begin with the default 2026 teams and settings.';list.append(empty);}
    $('project-home').append(intro,form,list);
    $('create-project').addEventListener('click',()=>createProject(input.value));input.addEventListener('keydown',(event)=>{if(event.key==='Enter')createProject(input.value);});
    $('active-project-title').textContent=current?.name||'';
  }

  function renderAll() {
    updateProjectSelect();
    const project = activeProject();
    if (!project) return;
    normalizeProject(project);
    renderSettings(project);
    renderConferences(project);
    renderTeams(project);
    renderSeason(project);
    renderHistory(project);
  }

  function normalizeProject(project) {
    project.teams?.forEach((team) => { if (team.conference === 'Independent') team.isIndependent = true; });
    project.conferences = (project.conferences || []).filter((conference) => conference.name !== 'Independent');
    project.settings = { ...clone(seedDefaults), ...(project.settings || {}) };
    project.history ||= [];
    project.homeAwayHistory ||= {};
    project.conferences ||= [];
    project.teams ||= clone(baseTeams);
    project.teams.forEach((team) => {
      team.rivalries ||= [];
      team.history ||= [];
      team.attack = clampRating(team.attack);
      team.defense = clampRating(team.defense);
      if (!team.logoUrl) team.logoUrl = fcsLogoByName[normalizedName(team.name)] || null;
      if (team.defaultLogoUrl === undefined || team.defaultLogoUrl === null) team.defaultLogoUrl = fcsLogoByName[normalizedName(team.name)] || team.logoUrl || null;
      team.powerConference = team.isIndependent ? null : powerConference(project, team.conference);
    });
    project.settings.autoBidConferences = (project.settings.autoBidConferences || []).filter((name) => name !== 'Independent');
    if (!project.conferences.length) {
      const seen = new Map();
      project.teams.forEach((team) => { if (!team.isIndependent && team.conference !== 'Independent' && !seen.has(team.conference)) seen.set(team.conference, Boolean(team.powerConference)); });
      project.conferences = [...seen].map(([name, power]) => ({ name, power }));
    }
  }

  function renderSettings(project) {
    const settings = project.settings;
    $('project-season-label').textContent = project.season ? `${project.currentYear} · ${phaseLabel(project.season.phase)}` : `${project.currentYear} · SETUP`;
    $('season-year').value = project.currentYear;
    $('game-mode').value = settings.gameMode || 'choose';
    $('ranking-mode').value = settings.rankingMode || 'automatic';
    $('ranked-count').value = settings.rankedCount || 25;
    $('ranked-count').max = String(project.teams.length);
    $('rating-mode').value = settings.ratingMode || 'automatic';
    const commonSizes = ['4','8','12','16','24'];
    $('playoff-size').value = commonSizes.includes(String(settings.playoffSize)) ? String(settings.playoffSize) : 'custom';
    $('custom-playoff-size').value = settings.playoffSize || 12;
    $('custom-playoff-size').max = String(project.teams.length);
    document.querySelector('.custom-size-field').hidden = $('playoff-size').value !== 'custom';
    const g6Size = $('g6-size');
    const g6Conferences = project.conferences.filter((conference) => conference.name !== 'Independent' && !conference.power && project.teams.some((team) => team.conference === conference.name));
    const smallestG6 = g6Conferences.length ? Math.min(...g6Conferences.map((conference) => project.teams.filter((team) => team.conference === conference.name).length)) : 0;
    const previousG6 = String(settings.g6TeamsPerConference || 0);
    g6Size.replaceChildren(new Option('Off','0'));
    for (let count = 1; count <= smallestG6; count += 1) g6Size.append(new Option(`${count} per conference (${count*g6Conferences.length} total)`,String(count)));
    g6Size.append(new Option('Custom','custom'));
    const customG6 = previousG6 !== '0' && (Number(previousG6) < 1 || Number(previousG6) > smallestG6);
    g6Size.value = customG6 ? 'custom' : (Number(previousG6) <= smallestG6 ? previousG6 : '0');
    $('g6-custom-count').max = String(smallestG6);
    $('g6-custom-count').value = customG6 ? previousG6 : '1';
    $('g6-custom-field').hidden = g6Size.value !== 'custom';
    if (g6Size.value === '0' && previousG6 !== '0') settings.g6TeamsPerConference = 0;
    $('g6-routing').value = settings.g6Routing || 'main';
    $('conference-championships').checked = settings.conferenceChampionships !== false;
    $('bowls-enabled').checked = Boolean(settings.bowlsEnabled);
    const autobid = $('autobid-conferences');
    autobid.replaceChildren();
    project.conferences.filter((conference) => conference.power).forEach((conference) => {
      const label = document.createElement('label');
      label.className = 'checkbox-chip';
      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.value = conference.name;
      checkbox.checked = settings.autoBidConferences.includes(conference.name);
      checkbox.addEventListener('change', () => {
        const other = settings.autoBidConferences.filter((name) => !project.conferences.some((item) => item.name === name && item.power));
        settings.autoBidConferences = [...autobid.querySelectorAll('input:checked')].map((input) => input.value).concat(other);
        saveProjects();
      });
      const text = document.createElement('span');
      text.textContent = conference.name;
      label.append(checkbox, text);
      autobid.append(label);
    });
    const otherList = $('autobid-other-list'); otherList.replaceChildren();
    project.conferences.filter((conference) => !conference.power).forEach((conference) => {
      const label = document.createElement('label'); label.className = 'checkbox-chip';
      const input = document.createElement('input'); input.type = 'checkbox'; input.value = conference.name; input.checked = settings.autoBidConferences.includes(conference.name);
      const text = document.createElement('span'); text.textContent = conference.name; label.append(input,text); otherList.append(label);
    });
    const active = locked(project);
    ['season-year','game-mode','ranking-mode','ranked-count','rating-mode','playoff-size','custom-playoff-size','g6-size','g6-custom-count','g6-routing','conference-championships','bowls-enabled'].forEach((id) => { $(id).disabled = active; });
    $('autobid-conferences').classList.toggle('disabled', active);
    $('autobid-other').disabled = active;
    $('start-season').disabled = active;
    $('regenerate-schedule').hidden = !project.season || project.season.phase !== 'regular' || project.season.currentWeek !== 1 || project.season.weeks[0].some((game) => game.homeScore !== null);
  }

  function syncSettingsFromForm(project) {
    const custom = $('playoff-size').value === 'custom';
    project.currentYear = Math.max(1900, Math.min(2200, Number($('season-year').value) || 2026));
    project.settings.gameMode = $('game-mode').value;
    project.settings.rankingMode = $('ranking-mode').value;
    project.settings.rankedCount = Math.max(1, Math.min(project.teams.length, Number($('ranked-count').value) || 25));
    project.settings.ratingMode = $('rating-mode').value;
    project.settings.playoffSize = Math.max(2, Math.min(project.teams.length, Number(custom ? $('custom-playoff-size').value : $('playoff-size').value) || 12));
    project.settings.g6TeamsPerConference = $('g6-size').value === 'custom' ? Math.max(1, Math.min(Number($('g6-custom-count').max) || 1, Number($('g6-custom-count').value) || 1)) : (Number($('g6-size').value) || 0);
    project.settings.g6Routing = $('g6-routing').value;
    project.settings.conferenceChampionships = $('conference-championships').checked;
    project.settings.bowlsEnabled = $('bowls-enabled').checked;
    const otherAutoBids=project.settings.autoBidConferences.filter((name)=>!project.conferences.some((conference)=>conference.name===name&&conference.power));
    project.settings.autoBidConferences = [...$('autobid-conferences').querySelectorAll('input:checked')].map((input) => input.value).concat(otherAutoBids);
    saveProjects();
  }

  function conferenceOptions(project, selected = '') {
    return [new Option('Independent', 'Independent', false, selected === 'Independent'), ...project.conferences.filter((conference) => conference.name !== 'Independent').map((conference) => new Option(conference.name, conference.name, false, conference.name === selected))];
  }

  function renderConferences(project) {
    const container = $('conference-editor');
    container.replaceChildren();
    const editDisabled = locked(project);
    project.conferences.forEach((conference) => {
      const row = document.createElement('div');
      row.className = 'conference-edit-row';
      const title = document.createElement('input');
      title.value = conference.name;
      title.maxLength = 40;
      title.setAttribute('aria-label', `${conference.name} name`);
      title.disabled = editDisabled;
      title.addEventListener('change', () => {
        const nextName = title.value.trim();
        if (!nextName || nextName.toLowerCase() === 'independent' || project.conferences.some((item) => item !== conference && item.name.toLowerCase() === nextName.toLowerCase())) {
          title.value = conference.name;
          message('team-editor-message', 'Conference names must be nonempty and unique.', true);
          return;
        }
        const oldName = conference.name;
        conference.name = nextName;
        project.teams.filter((team) => team.conference === oldName).forEach((team) => { team.conference = nextName; });
        project.settings.autoBidConferences = project.settings.autoBidConferences.map((name) => name === oldName ? nextName : name);
        saveProjects(); renderAll();
      });
      const powerLabel = document.createElement('label');
      powerLabel.className = 'conference-power';
      const power = document.createElement('input');
      power.type = 'checkbox'; power.checked = Boolean(conference.power); power.disabled = editDisabled;
      power.addEventListener('change', () => {
        conference.power = power.checked;
        project.teams.filter((team)=>team.conference===conference.name).forEach((team)=>{team.powerConference=conference.power;});
        if (conference.power && !project.settings.autoBidConferences.includes(conference.name)) project.settings.autoBidConferences.push(conference.name);
        if (!conference.power) project.settings.autoBidConferences = project.settings.autoBidConferences.filter((name)=>name!==conference.name);
        saveProjects(); renderAll();
      });
      const powerText = document.createElement('span'); powerText.textContent = 'Power conference';
      powerLabel.append(power, powerText);
      const count = document.createElement('span');
      count.className = 'conference-team-count';
      count.textContent = `${project.teams.filter((team) => team.conference === conference.name).length} teams`;
      const remove = document.createElement('button');
      remove.className = 'mini-danger'; remove.textContent = 'Remove'; remove.disabled = editDisabled;
      remove.addEventListener('click', () => {
        const members = project.teams.filter((team) => team.conference === conference.name);
        if (members.length) { message('team-editor-message', 'Move or delete this conference’s teams before removing it.', true); return; }
        project.conferences = project.conferences.filter((item) => item !== conference);
        project.settings.autoBidConferences = project.settings.autoBidConferences.filter((name) => name !== conference.name);
        saveProjects(); renderAll();
      });
      row.append(title, powerLabel, count, remove);
      container.append(row);
    });
    const filter = $('team-filter');
    const previous = filter.value;
    filter.replaceChildren(new Option('All conferences','all'));
    project.conferences.forEach((conference) => filter.append(new Option(conference.name, conference.name)));
    filter.value = [...filter.options].some((option) => option.value === previous) ? previous : 'all';
    const divisionConf = $('division-conference');
    const oldDivisionConf = divisionConf.value;
    divisionConf.replaceChildren(...project.conferences.map((conference) => new Option(conference.name, conference.name)));
    if (project.conferences.some((conference) => conference.name === oldDivisionConf)) divisionConf.value = oldDivisionConf;
    renderDivisionControls(project);
  }

  function renderDivisionControls(project) {
    const container = $('division-split-controls');
    const name = $('division-conference').value;
    container.replaceChildren();
    const members = project.teams.filter((team) => team.conference === name);
    const divisions = [...new Set(members.map((team) => team.division).filter(Boolean))];
    const disabled = locked(project);
    if (divisions.length >= 2) {
      const note = document.createElement('p'); note.textContent = `Currently split into ${divisions.join(' and ')}.`;
      const combine = document.createElement('button'); combine.className = 'secondary-button'; combine.textContent = 'Combine conference'; combine.disabled = disabled;
      combine.addEventListener('click', () => { members.forEach((team) => { team.division = null; }); saveProjects(); renderAll(); });
      container.append(note, combine); return;
    }
    const form = document.createElement('div'); form.className = 'split-form';
    const firstName = document.createElement('input'); firstName.placeholder = 'Side 1 name'; firstName.value = divisions[0] || 'East'; firstName.disabled = disabled;
    const secondName = document.createElement('input'); secondName.placeholder = 'Side 2 name'; secondName.value = 'West'; secondName.disabled = disabled;
    const checkList = document.createElement('div'); checkList.className = 'split-team-list';
    members.forEach((team) => {
      const label = document.createElement('label');
      const checkbox = document.createElement('input'); checkbox.type = 'checkbox'; checkbox.value = team.id; checkbox.disabled = disabled; checkbox.checked = divisions[0] ? team.division === divisions[0] : false;
      const mark = createMark(team, 'small'); const title = document.createElement('span'); title.textContent = team.name;
      label.append(checkbox, mark, title); checkList.append(label);
    });
    const split = document.createElement('button'); split.className = 'secondary-button'; split.textContent = 'Split conference'; split.disabled = disabled;
    split.addEventListener('click', () => {
      const selected = [...checkList.querySelectorAll('input:checked')].map((input) => input.value);
      if (!firstName.value.trim() || !secondName.value.trim() || firstName.value.trim() === secondName.value.trim() || !selected.length || selected.length === members.length) {
        message('team-editor-message', 'Choose two different side names and at least one team for each side.', true); return;
      }
      members.forEach((team) => { team.division = selected.includes(team.id) ? firstName.value.trim() : secondName.value.trim(); });
      saveProjects(); renderAll();
    });
    form.append(firstName, secondName, checkList, split); container.append(form);
  }

  function renderTeams(project) {
    renderQuickAdd(project);
    const tbody = $('team-editor-rows');
    tbody.replaceChildren();
    const search = $('team-search').value.trim().toLowerCase();
    const filter = $('team-filter').value;
    const editDisabled = locked(project);
    const datalist = document.createElement('datalist'); datalist.id = 'team-name-options';
    project.teams.forEach((team) => datalist.append(new Option(team.name, team.name)));
    $('team-name-options')?.remove(); document.body.append(datalist);
    const visibleTeams = project.teams.filter((team) => (filter === 'all' || team.conference === filter) && (!search || team.name.toLowerCase().includes(search))).sort((a,b)=>a.conference.localeCompare(b.conference)||a.name.localeCompare(b.name));
    let currentConference = '';
    visibleTeams.forEach((team) => {
      if (filter === 'all' && team.conference !== currentConference) {
        currentConference = team.conference;
        const groupRow = document.createElement('tr'); groupRow.className = 'team-conference-heading';
        const groupCell = document.createElement('td'); groupCell.colSpan = 7; groupCell.textContent = `${currentConference} · ${project.teams.filter((item)=>item.conference===currentConference).length} teams`;
        groupRow.append(groupCell); tbody.append(groupRow);
      }
      const row = document.createElement('tr');
      const nameCell = document.createElement('td');
      const teamIdentity = document.createElement('div'); teamIdentity.className = 'editor-team-identity';
      teamIdentity.append(createMark(team), document.createTextNode(team.name));
      nameCell.append(teamIdentity);
      const conferenceCell = document.createElement('td');
      const conferenceSelect = document.createElement('select'); conferenceSelect.append(...conferenceOptions(project, team.conference)); conferenceSelect.disabled = editDisabled;
      conferenceSelect.addEventListener('change', () => {
        const previousConference = team.conference;
        team.conference = conferenceSelect.value;
        team.isIndependent = conferenceSelect.value === 'Independent';
        team.powerConference = powerConference(project, team.conference);
        if (team.isIndependent && !team.independentSchedule) team.independentSchedule = 'g6';
        const destinationMembers = project.teams.filter((candidate)=>candidate.id!==team.id&&candidate.conference===team.conference);
        const divisionNames = [...new Set(destinationMembers.map((candidate)=>candidate.division).filter(Boolean))];
        if (team.isIndependent || divisionNames.length < 2) team.division = null;
        else {
          const counts = divisionNames.map((division)=>({division,count:destinationMembers.filter((candidate)=>candidate.division===division).length})).sort((a,b)=>a.count-b.count);
          team.division = counts[0]?.division || null;
        }
        if (previousConference !== team.conference && !team.isIndependent && team.defaultLogoUrl === undefined) team.defaultLogoUrl = team.logoUrl || null;
        saveProjects(); renderConferences(project); renderTeams(project);
      });
      conferenceCell.append(conferenceSelect);
      const divisionCell = document.createElement('td');
      const divisionInput = document.createElement('input'); divisionInput.className = 'tiny-input division-input'; divisionInput.value = team.division || ''; divisionInput.placeholder = '—'; divisionInput.disabled = editDisabled || team.isIndependent;
      divisionInput.addEventListener('change', () => { team.division = divisionInput.value.trim() || null; saveProjects(); }); divisionCell.append(divisionInput);
      const attackCell = document.createElement('td'); attackCell.append(makeRatingInput(team, 'attack', editDisabled));
      const defenseCell = document.createElement('td'); defenseCell.append(makeRatingInput(team, 'defense', editDisabled));
      const rivalsCell = document.createElement('td'); rivalsCell.className = 'rivalry-inputs';
      for (let index = 0; index < 3; index += 1) {
        const rival = document.createElement('input'); rival.className = 'rivalry-input'; rival.setAttribute('list','team-name-options'); rival.placeholder = `Rival ${index + 1}`; rival.value = project.teams.find((candidate) => candidate.id === team.rivalries[index])?.name || ''; rival.disabled = editDisabled;
        rival.setAttribute('aria-label', `${team.name} rivalry ${index + 1}`);
        rival.addEventListener('change', () => {
          const match = project.teams.find((candidate) => candidate.name.toLowerCase() === rival.value.trim().toLowerCase() && candidate.id !== team.id);
          team.rivalries[index] = match?.id || null;
          team.rivalries = team.rivalries.filter(Boolean).slice(0, 3);
          if (rival.value && !match) { rival.value = ''; message('team-editor-message', 'Choose a rival from the team suggestions.', true); }
          saveProjects();
        });
        rivalsCell.append(rival);
      }
      const toolsCell = document.createElement('td'); toolsCell.className='team-row-tools';
      if (team.isIndependent) {
        const schedule = document.createElement('select'); schedule.className = 'independent-schedule'; schedule.disabled = editDisabled;
        schedule.append(new Option('G6 schedule','g6'),new Option('Power schedule','power')); schedule.value = team.independentSchedule || 'g6';
        schedule.title = `${team.name} independent schedule type`;
        schedule.addEventListener('change', () => { team.independentSchedule = schedule.value; saveProjects(); });
        toolsCell.append(schedule);
      }
      const history = document.createElement('button');
      history.className = 'mini-button';
      history.textContent = 'History';
      history.addEventListener('click', () => showTeamHistory(project, team));
      toolsCell.append(history);
      const removeTeam = document.createElement('button'); removeTeam.className = 'mini-danger'; removeTeam.textContent = 'Delete'; removeTeam.disabled = editDisabled; removeTeam.setAttribute('aria-label', `Delete ${team.name}`);
      removeTeam.addEventListener('click', () => {
        if (!window.confirm(`Delete ${team.name} from ${project.name}?`)) return;
        project.removedTeams ||= [];
        project.removedTeams.push(team);
        project.teams = project.teams.filter((candidate) => candidate.id !== team.id);
        project.teams.forEach((candidate) => { candidate.rivalries = (candidate.rivalries || []).filter((id) => id !== team.id); });
        saveProjects(); renderAll();
      });
      const logoInput=document.createElement('input');logoInput.type='file';logoInput.accept='image/*,.pdf,application/pdf';logoInput.hidden=true;logoInput.disabled=editDisabled;logoInput.setAttribute('aria-label',`Import ${team.name} logo`);
      const importLogo=document.createElement('button');importLogo.type='button';importLogo.className='mini-button';importLogo.textContent='Change logo';importLogo.disabled=editDisabled;importLogo.addEventListener('click',()=>logoInput.click());
      logoInput.addEventListener('change',async()=>{const file=logoInput.files?.[0];if(!file)return;try{team.logoUrl=await logoDataUrl(file);saveProjects();renderTeams(project);message('team-editor-message',`${team.name} logo updated.`);}catch(error){message('team-editor-message',error.message,true);}finally{logoInput.value='';}});
      toolsCell.append(importLogo,logoInput);
      if(team.logoUrl && team.logoUrl!==team.defaultLogoUrl){const restore=document.createElement('button');restore.type='button';restore.className='mini-button';restore.textContent='Default logo';restore.disabled=editDisabled;restore.addEventListener('click',()=>{team.logoUrl=team.defaultLogoUrl||null;saveProjects();renderTeams(project);});toolsCell.append(restore);}
      toolsCell.append(removeTeam);
      row.append(nameCell, conferenceCell, divisionCell, attackCell, defenseCell, rivalsCell, toolsCell); tbody.append(row);
    });
    $('team-edit-status').textContent = `${project.teams.length} teams · ${editDisabled ? 'locked during season' : 'editable'}`;
    $('add-fcs-team').disabled = editDisabled; $('add-custom-team').disabled = editDisabled;
    $('create-conference').disabled = editDisabled; $('new-conference-name').disabled = editDisabled;
  }

  async function logoDataUrl(file) {
    if(file.type==='application/pdf'||file.name.toLowerCase().endsWith('.pdf')){
      if(!window.pdfjsLib){await new Promise((resolve,reject)=>{const script=document.createElement('script');script.src='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';script.onload=resolve;script.onerror=()=>reject(new Error('PDF logo support could not load. Try an image file instead.'));document.head.append(script);});window.pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';}
      const pdf=await window.pdfjsLib.getDocument({data:await file.arrayBuffer()}).promise;const page=await pdf.getPage(1);const viewport=page.getViewport({scale:1});const scale=Math.min(256/viewport.width,256/viewport.height,2);const view=page.getViewport({scale});const canvas=document.createElement('canvas');canvas.width=view.width;canvas.height=view.height;await page.render({canvasContext:canvas.getContext('2d'),viewport:view}).promise;return transparentLogoUrl(canvas);
    }
    if(!file.type.startsWith('image/'))throw new Error('Choose an image or PDF file.');
    const bitmap=await createImageBitmap(file);const scale=Math.min(1,256/Math.max(bitmap.width,bitmap.height));const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close();return transparentLogoUrl(canvas);
  }

  function transparentLogoUrl(canvas) {
    const { width, height } = canvas;
    const context = canvas.getContext('2d');
    const image = context.getImageData(0, 0, width, height);
    const pixels = image.data;
    const background = pixels.slice(0, 4);
    const matches = (index) => {
      const offset = index * 4;
      return pixels[offset + 3] >= 250
        && [0, 1, 2].every((channel) => Math.abs(pixels[offset + channel] - background[channel]) <= 12);
    };
    const corners = [0, width - 1, width * (height - 1), width * height - 1];
    const lightMatte = background[0] >= 240 && background[1] >= 230 && background[2] >= 215;
    if (lightMatte && corners.every(matches)) {
      const queue = [];
      const clear = (index) => {
        if (!matches(index)) return;
        pixels[index * 4 + 3] = 0;
        queue.push(index);
      };
      for (let x = 0; x < width; x++) { clear(x); clear(x + width * (height - 1)); }
      for (let y = 1; y < height - 1; y++) { clear(y * width); clear(y * width + width - 1); }
      for (let cursor = 0; cursor < queue.length; cursor++) {
        const index = queue[cursor];
        const x = index % width;
        if (x > 0) clear(index - 1);
        if (x < width - 1) clear(index + 1);
        if (index >= width) clear(index - width);
        if (index < width * (height - 1)) clear(index + width);
      }
      // A uniform image can itself be a logo. Keep it rather than clearing every pixel.
      if (queue.length < width * height) context.putImageData(image, 0, 0);
    }
    return canvas.toDataURL('image/webp', .86);
  }

  function makeRatingInput(team, field, disabled) {
    const input = document.createElement('input'); input.type = 'number'; input.min = '0'; input.max = '100'; input.value = team[field]; input.className = 'tiny-input rating-editor-input'; input.disabled = disabled; input.setAttribute('aria-label', `${team.name} ${field}`);
    input.addEventListener('change', () => { if (!Number.isInteger(Number(input.value)) || Number(input.value) < 0 || Number(input.value) > 100) { input.value = team[field]; return; } team[field] = Number(input.value); saveProjects(); });
    return input;
  }

  function createMark(team, size = '') {
    const mark = document.createElement('span'); mark.className = `team-mark ${size}`;
    if (team.logoUrl) {
      const image = document.createElement('img'); image.src = team.logoUrl; image.alt = ''; image.onerror = () => { mark.textContent = team.abbr || team.name.slice(0,3).toUpperCase(); }; mark.append(image);
    } else mark.textContent = team.abbr || team.name.slice(0,3).toUpperCase();
    return mark;
  }

  function openHistoryDialog(title, content) {
    const dialog = document.createElement('dialog');
    dialog.className = 'history-dialog';
    const header = document.createElement('div');
    header.className = 'dialog-head';
    const heading = document.createElement('h2');
    heading.id = 'history-dialog-title';
    heading.textContent = title;
    const close = document.createElement('button');
    close.className = 'close-dialog';
    close.textContent = '×';
    close.setAttribute('aria-label', 'Close history');
    close.addEventListener('click', () => dialog.close());
    header.append(heading, close);
    dialog.setAttribute('aria-labelledby', heading.id);
    content.classList.add('history-dialog-content');
    dialog.append(header, content);
    dialog.addEventListener('close', () => dialog.remove(), { once: true });
    document.body.append(dialog);
    dialog.showModal();
    return dialog;
  }

  function historyYear(year, open) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'history-year';
    button.textContent = year;
    button.addEventListener('click', open);
    return button;
  }

  function historyText(container, text) {
    const line = document.createElement('p');
    line.textContent = text;
    container.append(line);
  }

  function showTeamHistory(project, team) {
    const content = document.createElement('div');
    const years = document.createElement('div');
    years.className = 'history-year-grid';
    const seasons = project.history.filter((season) => season.teamRecords?.[team.id]).slice().reverse();
    if (!seasons.length) historyText(content, 'No completed seasons for this team yet.');
    for (const season of seasons) {
      years.append(historyYear(season.year, () => {
        const record = season.teamRecords[team.id];
        const details = document.createElement('div');
        historyText(details, `Season record: ${record.record}`);
        const rank = season.regularRankings?.find((entry) => entry.id === team.id)?.rank;
        const rankText = rank ? `#${rank}` : season.regularRankings ? 'Unranked' : 'Unavailable';
        historyText(details, `Final regular season national rank: ${rankText}`);
        const conference = record.conference ? `${record.conference}${record.division ? ` · ${record.division}` : ''}` : 'Conference';
        historyText(details, record.conferencePlace ? `${conference} finish: #${record.conferencePlace} (${record.conferenceRecord})` : 'No conference finish');
        if (record.conferenceChampion || team.history?.find((item) => item.year === season.year)?.conferenceChampion) historyText(details, 'Conference champion');
        if (season.championId === team.id) historyText(details, 'National champion');
        if (season.g6ChampionId === team.id) historyText(details, 'Group of 6 champion');
        openHistoryDialog(`${team.name} · ${season.year}`, details);
      }));
    }
    content.append(years);
    openHistoryDialog(`${team.name} history`, content);
  }

  function renderQuickAdd(project) {
    const select = $('fcs-team-select');
    const selected = select.value;
    const activeNames = new Set(project.teams.map((team) => normalizedName(team.name)));
    const removed = new Map([...baseTeams, ...(project.removedTeams || [])].map((team) => [normalizedName(team.name), team.name]));
    const fcs = new Map(FCS_TEAMS.map((name) => [normalizedName(name), name]));
    const choices = [...new Map([...fcs, ...removed])].filter(([key]) => !activeNames.has(key));
    choices.sort(([, first], [, second]) => first.localeCompare(second));
    select.replaceChildren(new Option('Quick add a team…', ''));
    choices.forEach(([key, name]) => select.append(new Option(removed.has(key) ? `${name} (removed)` : name, name)));
    if (choices.some(([, name]) => name === selected)) select.value = selected;
  }

  function addFcsTeam() {
    const project = activeProject();
    if (!project || locked(project)) return;
    const name = $('fcs-team-select').value;
    if (!name) { message('team-editor-message', 'Choose a team first.', true); return; }
    const key = normalizedName(name);
    if (project.teams.some((team) => normalizedName(team.name) === key)) return;
    const archived = (project.removedTeams || []).find((team) => normalizedName(team.name) === key);
    const baseline = baseTeams.find((team) => normalizedName(team.name) === key);
    const removed = archived || (baseline && { ...baseline, defaultLogoUrl: baseline.logoUrl, rivalries: [], history: [] });
    const logo = fcsLogoByName[key] || null;
    const team = removed || {
      id: createTeamSlug(name), name, abbr: name.split(/\s+/).map((part) => part[0]).join('').slice(0, 4).toUpperCase(),
      attack: 67, defense: 67, pointsFor: 0, pointsAgainst: 0, stadium: null, city: null,
      logoUrl: logo, defaultLogoUrl: logo, rivalries: [], history: []
    };
    if (project.teams.some((candidate) => candidate.id === team.id)) {
      message('team-editor-message', 'A team with the same identifier is already on this roster.', true);
      return;
    }
    Object.assign(team, { conference: 'Independent', division: null, isIndependent: true, independentSchedule: 'g6', powerConference: null });
    team.rivalries = (team.rivalries || []).filter((id) => project.teams.some((candidate) => candidate.id === id));
    project.teams.push(team);
    if (archived) project.removedTeams = project.removedTeams.filter((candidate) => candidate !== archived);
    saveProjects();
    renderAll();
    message('team-editor-message', `${name} added as an independent.`);
  }

  function addCustomTeam() {
    const project = activeProject(); if (!project || locked(project)) return;
    const name = window.prompt('New team name');
    if (!name?.trim()) return;
    if (project.teams.some((team) => team.name.toLowerCase() === name.trim().toLowerCase())) { message('team-editor-message','That team already exists in this project.',true); return; }
    const conference = 'Independent';
    const id = createTeamSlug(name.trim());
    project.teams.push({ id, name: name.trim(), conference: conference.trim(), abbr: name.trim().replace(/[^A-Za-z]/g,'').slice(0,4).toUpperCase(), attack: 67, defense: 67, isIndependent: conference.trim() === 'Independent', independentSchedule: conference.trim() === 'Independent' ? 'g6' : null, powerConference: false, pointsFor: 0, pointsAgainst: 0, division: initialDivision(project,conference.trim()), rivalries: [], history: [], logoUrl: null, defaultLogoUrl:null });
    saveProjects(); renderAll();
  }

  function newConference() {
    const project = activeProject(); if (!project || locked(project)) return;
    const name = $('new-conference-name').value.trim();
    if (!name || name.toLowerCase() === 'independent' || project.conferences.some((conference) => conference.name.toLowerCase() === name.toLowerCase())) { message('team-editor-message','Enter a new, unique conference name other than Independent.',true); return; }
    project.conferences.push({ name, power: false }); $('new-conference-name').value = ''; saveProjects(); renderAll();
  }

  function historyTable(headers, rows) {
    const wrapper = document.createElement('div');
    wrapper.className = 'history-table-scroll';
    const table = document.createElement('table');
    table.className = 'history-table';
    const heading = table.createTHead().insertRow();
    for (const label of headers) {
      const th = document.createElement('th');
      th.scope = 'col';
      th.textContent = label;
      heading.append(th);
    }
    const body = table.createTBody();
    for (const values of rows) {
      const row = body.insertRow();
      values.forEach((value) => { row.insertCell().textContent = value; });
    }
    wrapper.append(table);
    return wrapper;
  }

  function showSeasonHistory(season) {
    const details = document.createElement('div');
    const heading = (label) => {
      const element = document.createElement('h3');
      element.textContent = label;
      details.append(element);
    };
    heading('Champions');
    historyText(details, `National champion: ${season.championName || '—'}`);
    if (season.g6ChampionName) historyText(details, `Group of 6 champion: ${season.g6ChampionName}`);
    for (const [conference, winner] of Object.entries(season.conferenceChampions || {})) {
      historyText(details, `${conference}: ${winner}`);
    }
    heading('Final national rankings');
    if (season.finalRankings?.length) {
      details.append(historyTable(['Rank', 'Team', 'Record', 'Point differential'], season.finalRankings.map((row) => [row.rank, row.name, row.record, row.pointDiff])));
    } else historyText(details, 'Final rankings were not saved for this season.');
    heading('Conference standings');
    if (!season.conferenceStandings) historyText(details, 'Full conference standings were not saved for this season.');
    for (const conference of season.conferenceStandings || []) {
      for (const group of conference.groups) {
        heading(group.division ? `${conference.name} · ${group.division}` : conference.name);
        details.append(historyTable(['Place', 'Team', 'Conference', 'Regular season', 'Conference point differential'], group.rows.map((row) => [row.place, row.name, row.conferenceRecord, row.regularRecord, row.pointDiff])));
      }
    }
    openHistoryDialog(`${season.year} season history`, details);
  }

  function renderHistory(project) {
    $('history-project-name').textContent = project.name;
    const container = $('project-history');
    container.replaceChildren();
    if (!project.history.length) { container.textContent = 'No completed seasons yet.'; return; }
    const years = document.createElement('div');
    years.className = 'history-year-grid';
    for (const season of project.history.slice().reverse()) {
      years.append(historyYear(season.year, () => showSeasonHistory(season)));
    }
    container.append(years);
  }

  function saveSettingFields() {
    const project = activeProject(); if (!project || locked(project)) return;
    syncSettingsFromForm(project); renderSettings(project); message('season-setup-message','Settings saved.');
  }

  function phaseLabel(phase) {
    return ({ regular: 'REGULAR SEASON', conference: 'CONFERENCE CHAMPIONSHIPS', postseason: 'POSTSEASON', complete: 'SEASON COMPLETE' })[phase] || 'SETUP';
  }

  function shuffle(items) {
    const list = [...items];
    for (let index = list.length - 1; index > 0; index -= 1) { const other = Math.floor(Math.random() * (index + 1)); [list[index], list[other]] = [list[other], list[index]]; }
    return list;
  }

  function pairKey(a, b) { return [a, b].sort().join('|'); }

  function roundRobin(ids) {
    const rotation = [...ids];
    if (rotation.length % 2) rotation.push(null);
    const rounds = [];
    for (let round = 0; round < rotation.length - 1; round += 1) {
      const games = [];
      for (let index = 0; index < rotation.length / 2; index += 1) {
        const a = rotation[index]; const b = rotation[rotation.length - 1 - index];
        if (a && b) games.push({ a, b });
      }
      rounds.push(games);
      rotation.splice(1, 0, rotation.pop());
    }
    return rounds;
  }

  function scheduleConferenceGames(project) {
    const groups = new Map();
    project.teams.filter((team) => team.conference !== 'Independent').forEach((team) => {
      if (!groups.has(team.conference)) groups.set(team.conference, []);
      groups.get(team.conference).push(team);
    });
    const games = [];
    for (const [conference, members] of groups) {
      if (members.length < 2) continue;
      if (members.length < 5) {
        const ids = members.map((team) => team.id);
        const first = roundRobin(ids).flat();
        const second = roundRobin(ids).flat().map((game) => ({ a: game.b, b: game.a }));
        [...first, ...second].forEach((game) => games.push(makeGame(project, game.a, game.b, true)));
        continue;
      }
      const divisions = [...new Set(members.map((team) => team.division).filter(Boolean))];
      if (divisions.length === 2) {
        const [firstDivision, secondDivision] = divisions;
        const firstMembers = members.filter((team) => team.division === firstDivision);
        const secondMembers = members.filter((team) => team.division === secondDivision);
        const firstIntraRounds=Math.min(7,Math.max(0,firstMembers.length-1));
        const secondIntraRounds=Math.min(7,Math.max(0,secondMembers.length-1));
        const intra = [
          ...roundRobin(firstMembers.map((team) => team.id)).slice(0,firstIntraRounds).flat(),
          ...roundRobin(secondMembers.map((team) => team.id)).slice(0,secondIntraRounds).flat()
        ];
        intra.forEach((game) => games.push(makeGame(project, game.a, game.b, true)));
        const played = new Set(intra.map((game) => pairKey(game.a, game.b)));
        const conferenceCount = new Map(members.map((team) => [team.id, intra.filter((game) => game.a === team.id || game.b === team.id).length]));
        const conferenceTarget = Math.min(9, members.length - 1);
        const crossLimits = new Map(members.map((team)=>[team.id,Math.min(team.division===firstDivision?secondMembers.length:firstMembers.length,Math.max(0,conferenceTarget-conferenceCount.get(team.id)))]));
        const candidates = shuffle(firstMembers.flatMap((a) => secondMembers.map((b) => ({ a: a.id, b: b.id }))))
          .sort((a, b) => (conferenceCount.get(a.a) + conferenceCount.get(a.b)) - (conferenceCount.get(b.a) + conferenceCount.get(b.b)));
        const crossPerTeam = new Map(members.map((team) => [team.id, 0]));
        for (const edge of candidates) {
          if (played.has(pairKey(edge.a, edge.b))) continue;
          const firstTeam = members.find((team) => team.id === edge.a);
          const secondTeam = members.find((team) => team.id === edge.b);
          const firstOtherSize = firstTeam.division === firstDivision ? secondMembers.length : firstMembers.length;
          const secondOtherSize = secondTeam.division === firstDivision ? secondMembers.length : firstMembers.length;
          const limitA = Math.min(firstOtherSize, crossLimits.get(edge.a));
          const limitB = Math.min(secondOtherSize, crossLimits.get(edge.b));
          if (crossPerTeam.get(edge.a) >= limitA || crossPerTeam.get(edge.b) >= limitB) continue;
          games.push(makeGame(project, edge.a, edge.b, true));
          played.add(pairKey(edge.a, edge.b));
          crossPerTeam.set(edge.a, crossPerTeam.get(edge.a) + 1); crossPerTeam.set(edge.b, crossPerTeam.get(edge.b) + 1);
          conferenceCount.set(edge.a, conferenceCount.get(edge.a) + 1); conferenceCount.set(edge.b, conferenceCount.get(edge.b) + 1);
        }
        // Keep the maximum compatible set of non-repeating division games. If
        // an unusual split cannot reach the ideal target, the remaining games
        // are filled as nonconference games by the best-effort scheduler.
        continue;
      }
      const desiredRounds = Math.min(9, members.length - 1);
      roundRobin(members.map((team) => team.id)).slice(0, desiredRounds).flat().forEach((game) => games.push(makeGame(project, game.a, game.b, true)));
    }
    return games;
  }

  function makeGame(project, teamAId, teamBId, conferenceGame = false, stage = 'regular') {
    return { id: randomId(), teamAId, teamBId, homeId: teamAId, awayId: teamBId, conferenceGame, neutral: false, stage, week: 0, homeScore: null, awayScore: null, winnerId: null, rivalry: isRivalry(project, teamAId, teamBId) };
  }

  function isRivalry(project, firstId, secondId) {
    const first = project.teams.find((team) => team.id === firstId);
    const second = project.teams.find((team) => team.id === secondId);
    return Boolean(first?.rivalries?.includes(secondId) || second?.rivalries?.includes(firstId));
  }

  function conferenceGameCount(project, games, teamId) { return games.filter((game) => game.conferenceGame && (game.teamAId === teamId || game.teamBId === teamId)).length; }

  function scheduleNonConferenceGames(project, conferenceGames) {
    const teams = project.teams;
    const targetGames = 12;
    const allGames = [...conferenceGames];
    const targetConf = new Map(teams.map((team) => [team.id, conferenceGameCount(project, conferenceGames, team.id)]));
    const degrees = new Map(teams.map((team) => [team.id, targetGames - targetConf.get(team.id)]));
    const existing = new Set(conferenceGames.map((game) => pairKey(game.teamAId, game.teamBId)));
    const powerCount = project.conferences.filter((conference) => conference.power && teams.some((team) => team.conference === conference.name)).length;
    const independentPower = teams.filter((team) => team.isIndependent && team.independentSchedule === 'power');
    const p4Teams = teams.filter((team) => powerConference(project, team.conference));
    if (powerCount >= 3 && independentPower.length * 9 > p4Teams.length * 3 + independentPower.length * 3) {
      throw new Error('There are too many independent teams with power schedules for the available power-conference opponents. Add power conferences or change some independent schedules to Group of 6.');
    }
    if (powerCount >= 3 && independentPower.length > 0 && p4Teams.length < independentPower.length * 3) {
      throw new Error('There are too many independent teams with power schedules for the available power-conference opponents. Add power conferences or change some independent schedules to Group of 6.');
    }

    const desiredCount = (team, opponent) => {
      if (team.isIndependent) return team.independentSchedule === 'power' ? powerConference(project, opponent.conference) : !powerConference(project, opponent.conference);
      return false;
    };
    const p4Needs = new Set(powerCount >= 3 ? p4Teams.map((team) => team.id) : []);
    const g6IndependentNeed = new Map(teams.filter((team) => team.isIndependent).map((team) => [team.id, 9]));
    const powerIndependentNeed = new Map(teams.filter((team) => team.isIndependent).map((team) => [team.id, 9]));

    function currentDesired(team, currentGames) {
      return currentGames.filter((game) => {
        const otherId = game.teamAId === team.id ? game.teamBId : game.teamBId === team.id ? game.teamAId : null;
        const opponent = teams.find((item) => item.id === otherId);
        return opponent && desiredCount(team, opponent);
      }).length;
    }
    function p4Satisfied(team, currentGames) {
      return currentGames.some((game) => {
        if (game.teamAId !== team.id && game.teamBId !== team.id) return false;
        const other = teams.find((item) => item.id === (game.teamAId === team.id ? game.teamBId : game.teamAId));
        return other && powerConference(project, other.conference) && other.conference !== team.conference;
      });
    }

    for (let attempt = 0; attempt < 80; attempt += 1) {
      const built = [...conferenceGames];
      const rem = new Map(degrees);
      const used = new Set(existing);
      const p4Missing = new Set(p4Needs);
      const randomTeams = shuffle(teams);
      let valid = true;
      while (p4Missing.size) {
        const firstId = [...p4Missing].sort((a, b) => rem.get(a) - rem.get(b))[0];
        const first = teams.find((team) => team.id === firstId);
        const choices = shuffle(teams.filter((team) => team.id !== firstId && rem.get(team.id) > 0 && !used.has(pairKey(firstId, team.id)) && powerConference(project, team.conference) && team.conference !== first.conference));
        if (!choices.length) { valid = false; break; }
        const second = choices[0];
        const game = makeGame(project, first.id, second.id, false);
        built.push(game); used.add(pairKey(first.id, second.id));
        rem.set(first.id, rem.get(first.id) - 1); rem.set(second.id, rem.get(second.id) - 1);
        p4Missing.delete(first.id); if (p4Missing.has(second.id)) p4Missing.delete(second.id);
      }
      if (!valid) continue;

      let guard = 0;
      while ([...rem.values()].some((count) => count > 0) && guard < teams.length * 20) {
        guard += 1;
        const needing = shuffle(teams.filter((team) => rem.get(team.id) > 0));
        if (!needing.length) break;
        needing.sort((a, b) => {
          const aPressure = a.isIndependent ? Math.max(0, 9 - currentDesired(a, built)) / Math.max(1, rem.get(a.id)) : p4Missing.has(a.id) ? 20 : 0;
          const bPressure = b.isIndependent ? Math.max(0, 9 - currentDesired(b, built)) / Math.max(1, rem.get(b.id)) : p4Missing.has(b.id) ? 20 : 0;
          return bPressure - aPressure || rem.get(b.id) - rem.get(a.id);
        });
        const first = needing[0];
        let options = shuffle(teams.filter((team) => {
          if (team.id === first.id || rem.get(team.id) <= 0 || used.has(pairKey(first.id, team.id))) return false;
          if (first.isIndependent && currentDesired(first, built) < 9 && !desiredCount(first, team)) return false;
          if (team.isIndependent && currentDesired(team, built) < 9 && !desiredCount(team, first)) return false;
          if (p4Missing.has(first.id) && (!powerConference(project, team.conference) || team.conference === first.conference)) return false;
          if (p4Missing.has(team.id) && (!powerConference(project, first.conference) || team.conference === first.conference)) return false;
          return true;
        }));
        if (!options.length) { valid = false; break; }
        options.sort((a, b) => {
          const score = (opponent) => (desiredCount(first, opponent) ? 3 : 0) + (desiredCount(opponent, first) ? 3 : 0) + (p4Missing.has(opponent.id) ? 2 : 0) + (p4Missing.has(first.id) && powerConference(project, opponent.conference) ? 2 : 0) + rem.get(opponent.id) / 20;
          return score(b) - score(a);
        });
        const second = options[0];
        built.push(makeGame(project, first.id, second.id, false));
        used.add(pairKey(first.id, second.id));
        rem.set(first.id, rem.get(first.id) - 1); rem.set(second.id, rem.get(second.id) - 1);
        if (p4Missing.has(first.id) && powerConference(project, second.conference) && first.conference !== second.conference) p4Missing.delete(first.id);
        if (p4Missing.has(second.id) && powerConference(project, first.conference) && first.conference !== second.conference) p4Missing.delete(second.id);
      }
      if (!valid || [...rem.values()].some((count) => count !== 0) || p4Missing.size) continue;
      const allIndependentValid = teams.filter((team) => team.isIndependent).every((team) => currentDesired(team, built) >= 9);
      if (allIndependentValid) return built;
    }
    if (independentPower.length && powerCount >= 3) throw new Error('Could not create a power schedule for every independent team. Add more power opponents or change an independent schedule to Group of 6.');
    throw new Error('The requested 12-game schedule could not be balanced with these conference and division settings. Adjust the team or conference setup and try again.');
  }

  function scheduleNonConferenceBestEffort(project, conferenceGames) {
    const teams=project.teams;
    const powerCount=project.conferences.filter((conference)=>conference.power&&teams.some((team)=>team.conference===conference.name)).length;
    const powerTeams=teams.filter((team)=>powerConference(project,team.conference));
    const independent=teams.filter((team)=>team.isIndependent);
    const desiredCount=(team,opponent)=>team.isIndependent&&(team.independentSchedule==='power'?powerConference(project,opponent.conference):!powerConference(project,opponent.conference));
    const initialDegrees=new Map(teams.map((team)=>[team.id,12-conferenceGameCount(project,conferenceGames,team.id)]));
    const initialPairs=new Map();
    conferenceGames.forEach((game)=>{const key=pairKey(game.teamAId,game.teamBId);initialPairs.set(key,(initialPairs.get(key)||0)+1);});
    let best=null;let bestPenalty=Infinity;

    const build=(allowRepeats)=>{
      const games=[...conferenceGames];const remaining=new Map(initialDegrees);const pairCounts=new Map(initialPairs);
      const desiredPlayed=new Map(teams.map((team)=>[team.id,conferenceGames.filter((game)=>{
        if(game.teamAId!==team.id&&game.teamBId!==team.id)return false;
        const opponent=teams.find((item)=>item.id===(game.teamAId===team.id?game.teamBId:game.teamAId));return opponent&&desiredCount(team,opponent);
      }).length]));
      const p4Needs=new Set(powerCount>=3?powerTeams.filter((team)=>!conferenceGames.some((game)=>{
        if(game.teamAId!==team.id&&game.teamBId!==team.id)return false;
        const opponent=teams.find((item)=>item.id===(game.teamAId===team.id?game.teamBId:game.teamAId));return opponent&&powerConference(project,opponent.conference)&&opponent.conference!==team.conference;
      })).map((team)=>team.id):[]);
      let guard=0;
      while([...remaining.values()].some((value)=>value>0)&&guard<teams.length*40){
        guard+=1;
        const needing=shuffle(teams.filter((team)=>remaining.get(team.id)>0));
        if(!needing.length)break;
        needing.sort((a,b)=>{
          const pressure=(team)=> (team.isIndependent&&desiredPlayed.get(team.id)<9?100:0)+(p4Needs.has(team.id)?25:0)+remaining.get(team.id);
          return pressure(b)-pressure(a);
        });
        const first=needing[0];
        let options=shuffle(teams.filter((team)=>team.id!==first.id&&remaining.get(team.id)>0&& (allowRepeats||!pairCounts.has(pairKey(first.id,team.id)))));
        if(!options.length)break;
        const edgeValue=(opponent)=>{
          const key=pairKey(first.id,opponent.id);const uses=pairCounts.get(key)||0;
          const repeatPenalty=uses?1000+uses*100:0;
          const fulfillFirst=first.isIndependent&&desiredPlayed.get(first.id)<9&&desiredCount(first,opponent)?100:0;
          const fulfillSecond=opponent.isIndependent&&desiredPlayed.get(opponent.id)<9&&desiredCount(opponent,first)?100:0;
          const meetPower=(p4Needs.has(first.id)&&powerConference(project,opponent.conference)&&first.conference!==opponent.conference?35:0)+(p4Needs.has(opponent.id)&&powerConference(project,first.conference)&&first.conference!==opponent.conference?35:0);
          return repeatPenalty-fulfillFirst-fulfillSecond-meetPower-(isRivalry(project,first.id,opponent.id)?10:0);
        };
        options.sort((a,b)=>edgeValue(a)-edgeValue(b));
        const bestValue=edgeValue(options[0]);
        options=options.filter((team)=>edgeValue(team)<=bestValue+8);
        const second=options[Math.floor(Math.random()*Math.min(options.length,5))];
        const game=makeGame(project,first.id,second.id,false);games.push(game);
        remaining.set(first.id,remaining.get(first.id)-1);remaining.set(second.id,remaining.get(second.id)-1);
        const key=pairKey(first.id,second.id);pairCounts.set(key,(pairCounts.get(key)||0)+1);
        if(desiredCount(first,second))desiredPlayed.set(first.id,desiredPlayed.get(first.id)+1);
        if(desiredCount(second,first))desiredPlayed.set(second.id,desiredPlayed.get(second.id)+1);
        if(p4Needs.has(first.id)&&powerConference(project,second.conference)&&first.conference!==second.conference)p4Needs.delete(first.id);
        if(p4Needs.has(second.id)&&powerConference(project,first.conference)&&first.conference!==second.conference)p4Needs.delete(second.id);
      }
      if([...remaining.values()].some((value)=>value!==0))return null;
      const seenPairs=new Map(initialPairs);let repeatGames=0;
      games.slice(conferenceGames.length).forEach((game)=>{const key=pairKey(game.teamAId,game.teamBId);if(seenPairs.has(key))repeatGames+=1;seenPairs.set(key,(seenPairs.get(key)||0)+1);});
      const independentMisses=independent.reduce((sum,team)=>sum+Math.max(0,9-desiredPlayed.get(team.id)),0);
      const penalty=repeatGames*10000+independentMisses*100+p4Needs.size*50;
      return {games,penalty};
    };

    // First search for a complete schedule with no repeat opponents. Among
    // those, retain the independent and Power-conference requirements as much
    // as the available opponents allow.
    for(let attempt=0;attempt<240;attempt+=1){
      const result=build(false);if(result&&result.penalty<bestPenalty){best=result.games;bestPenalty=result.penalty;}
      if(best&&bestPenalty===0)break;
    }
    if(best)return best;
    // Only repeat opponents if the roster graph cannot supply enough distinct
    // pairings. Repeats receive a large penalty so the fallback spreads the
    // smallest necessary number across eligible teams.
    for(let attempt=0;attempt<240;attempt+=1){
      const result=build(true);if(result&&result.penalty<bestPenalty){best=result.games;bestPenalty=result.penalty;}
      if(best&&bestPenalty<10000)break;
    }
    if(best)return best;
    // Deterministic degree completion is the safety net for very small or
    // heavily customized rosters. It preserves 12 games per team and avoids
    // self-play, using repeats only where the opponent pool requires them.
    const games=[...conferenceGames];const remaining=new Map(initialDegrees);let guard=0;
    while([...remaining.values()].some((value)=>value>0)&&guard++<teams.length*24){
      const needing=teams.filter((team)=>remaining.get(team.id)>0).sort((a,b)=>remaining.get(b.id)-remaining.get(a.id));
      if(needing.length<2)break;
      const first=needing[0];const second=needing[1];
      games.push(makeGame(project,first.id,second.id,false));
      remaining.set(first.id,remaining.get(first.id)-1);remaining.set(second.id,remaining.get(second.id)-1);
    }
    return [...remaining.values()].some((value)=>value!==0)?null:games;
  }

  function orientGamesEvenly(games, project) {
    let best = null; let bestPenalty = Infinity;
    for (let attempt = 0; attempt < 48; attempt += 1) {
      const adjacency = new Map(project.teams.map((team) => [team.id, []]));
      games.forEach((game, index) => { adjacency.get(game.teamAId)?.push(index); adjacency.get(game.teamBId)?.push(index); });
      adjacency.forEach((edgeList) => { const shuffled = shuffle(edgeList); edgeList.splice(0, edgeList.length, ...shuffled); });
      const visited = new Set(); const orientation = new Map();
      for (const team of project.teams) {
        if ((adjacency.get(team.id) || []).every((edgeId) => visited.has(edgeId))) continue;
        const vertices = [team.id]; const edgeTrail = []; const circuit = [];
        while (vertices.length) {
          const current = vertices[vertices.length - 1];
          const nextEdgeId = adjacency.get(current)?.find((edgeId) => !visited.has(edgeId));
          if (nextEdgeId === undefined) {
            vertices.pop();
            if (edgeTrail.length) circuit.push(edgeTrail.pop());
          } else {
            visited.add(nextEdgeId);
            const game = games[nextEdgeId];
            const next = game.teamAId === current ? game.teamBId : game.teamAId;
            vertices.push(next);
            edgeTrail.push({ id: nextEdgeId, from: current, to: next });
          }
        }
        circuit.reverse().forEach(({ id, from }) => orientation.set(id, from));
      }
      let penalty = 0;
      games.forEach((game, index) => {
        const homeId = orientation.get(index);
        const history = project.homeAwayHistory?.[pairKey(game.teamAId, game.teamBId)] || [];
        if (history.length && history.at(-1) === homeId) penalty += 1;
        if (history.length > 1 && history.at(-1) === history.at(-2) && history.at(-1) === homeId) penalty += 100;
      });
      if (penalty < bestPenalty) { bestPenalty = penalty; best = orientation; }
      if (bestPenalty === 0) break;
    }
    games.forEach((game, index) => { game.homeId = best.get(index); game.awayId = game.homeId === game.teamAId ? game.teamBId : game.teamAId; });
  }

  function trimScheduleToGameCount(games,project,targetPerTeam) {
    const removalPerTeam=12-targetPerTeam;
    if(!removalPerTeam)return [...games];
    for(let attempt=0;attempt<300;attempt+=1){
      const remaining=new Map(project.teams.map((team)=>[team.id,removalPerTeam]));const removed=new Set();
      while([...remaining.values()].some((count)=>count>0)){
        const candidates=shuffle(games.filter((game)=>!removed.has(game.id)&&remaining.get(game.teamAId)>0&&remaining.get(game.teamBId)>0));
        if(!candidates.length)break;
        candidates.sort((a,b)=>{
          const value=(game)=>(remaining.get(game.teamAId)+remaining.get(game.teamBId))*10+(game.conferenceGame?0:4)+(game.rivalry?-3:0);
          return value(b)-value(a);
        });
        const game=candidates[0];removed.add(game.id);remaining.set(game.teamAId,remaining.get(game.teamAId)-1);remaining.set(game.teamBId,remaining.get(game.teamBId)-1);
      }
      if([...remaining.values()].every((count)=>count===0))return games.filter((game)=>!removed.has(game.id));
    }
    return null;
  }

  function tryPlaceIn13Weeks(games,project) {
    const weekCount = 13;
    const finalWeek = weekCount - 1;
    const finalWeekBit = 1 << finalWeek;
    const allWeeksMask = (1 << weekCount) - 1;
    const maxGamesPerWeek = Math.floor(project.teams.length / 2);
    const rivalries = games.filter((game) => game.rivalry);
    let bestWeeks = null;
    let bestScore = Infinity;

    for (let attempt = 0; attempt < 180; attempt++) {
      const weeks = Array.from({ length: weekCount }, () => []);
      const occupied = new Map(project.teams.map((team) => [team.id, 0]));
      const place = (game, week) => {
        weeks[week].push(game);
        const bit = 1 << week;
        occupied.set(game.homeId, occupied.get(game.homeId) | bit);
        occupied.set(game.awayId, occupied.get(game.awayId) | bit);
      };
      const availableWeeks = (game) => allWeeksMask & ~(occupied.get(game.homeId) | occupied.get(game.awayId));

      // Ease the final-week reservations if a tighter set prevents a complete schedule.
      const reserved = new Set();
      const target = Math.max(0, FINAL_WEEK_RIVALRY_CAP - Math.floor(attempt / 8));
      for (const game of shuffle(rivalries)) {
        if (reserved.size >= target || weeks[finalWeek].length === maxGamesPerWeek) break;
        if (!(availableWeeks(game) & finalWeekBit)) continue;
        place(game, finalWeek);
        reserved.add(game);
      }

      const pending = shuffle(games.filter((game) => !reserved.has(game)));
      let placed = true;
      while (pending.length) {
        let fewestOptions = weekCount + 1;
        let mostConstrained = [];
        let fullWeeks = 0;
        for (let week = 0; week < weekCount; week++) {
          if (weeks[week].length === maxGamesPerWeek) fullWeeks |= 1 << week;
        }
        const optionsFor = (game) => {
          const allowed = game.rivalry && reserved.size >= FINAL_WEEK_RIVALRY_CAP ? ~finalWeekBit : allWeeksMask;
          return availableWeeks(game) & allowed & ~fullWeeks;
        };
        for (let index = 0; index < pending.length; index++) {
          let count = 0;
          for (let mask = optionsFor(pending[index]); mask; mask &= mask - 1) count++;
          if (!count) { placed = false; break; }
          if (count < fewestOptions) { fewestOptions = count; mostConstrained = []; }
          if (count === fewestOptions) mostConstrained.push(index);
        }
        if (!placed) break;
        const index = mostConstrained[Math.floor(Math.random() * mostConstrained.length)];
        const [game] = pending.splice(index, 1);
        const options = optionsFor(game);
        let lightestLoad = Infinity;
        let choices = [];
        for (let week = 0; week < weekCount; week++) {
          if (!(options & (1 << week))) continue;
          const load = weeks[week].length;
          // Favour the last week for rivalries while still keeping the schedule balanced.
          const cost = load - (game.rivalry && week === finalWeek ? 2 : 0);
          if (cost < lightestLoad) { lightestLoad = cost; choices = []; }
          if (cost === lightestLoad) choices.push(week);
        }
        const week = choices[Math.floor(Math.random() * choices.length)];
        place(game, week);
        if (game.rivalry && week === finalWeek) reserved.add(game);
      }
      if (!placed) continue;

      const homeStreaks = new Map();
      let streakPenalty = 0;
      for (const week of weeks) {
        const next = new Map();
        for (const game of week) {
          const streak = (homeStreaks.get(game.homeId) || 0) + 1;
          next.set(game.homeId, streak);
          if (streak >= 3) streakPenalty++;
        }
        homeStreaks.clear();
        for (const [id, streak] of next) homeStreaks.set(id, streak);
      }
      const otherWeekMax = Math.max(...weeks.slice(0, finalWeek).map((week) => week.filter((game) => game.rivalry).length));
      const rivalryGap = rivalries.length ? Math.max(0, otherWeekMax + 1 - reserved.size) : 0;
      const score = streakPenalty * 10000 + rivalryGap * 100 + FINAL_WEEK_RIVALRY_CAP - reserved.size;
      if (score < bestScore) { bestScore = score; bestWeeks = weeks; }
      if (!streakPenalty && !rivalryGap && reserved.size === Math.min(FINAL_WEEK_RIVALRY_CAP, rivalries.length)) break;
    }

    bestWeeks?.forEach((week, index) => week.forEach((game) => { game.week = index + 1; }));
    return bestWeeks;
  }

  function makeMinimalThirteenWeekSchedule(project) {
    const teams=shuffle(project.teams);const weeks=Array.from({length:13},()=>[]);const occupied=weeks.map(()=>new Set());const maxGamesPerWeek=Math.floor(teams.length/2);
    for(let index=0;index<teams.length;index+=1){
      const first=teams[index];const second=teams[(index+1)%teams.length];const game=makeGame(project,first.id,second.id,first.conference===second.conference);game.homeId=first.id;game.awayId=second.id;
      const weekIndex=weeks.findIndex((week,weekNumber)=>week.length<maxGamesPerWeek&&!occupied[weekNumber].has(first.id)&&!occupied[weekNumber].has(second.id));
      if(weekIndex<0)continue;
      game.week=weekIndex+1;weeks[weekIndex].push(game);occupied[weekIndex].add(first.id);occupied[weekIndex].add(second.id);
    }
    return weeks;
  }

  function placeGamesIntoWeeks(games,project) {
    const targets=project.teams.length%2===0?[12,11,10,9,8,7,6,5,4,3,2]:[12,10,8,6,4,2];
    for(const target of targets){
      const candidate=trimScheduleToGameCount(games,project,target);if(!candidate)continue;
      if(candidate!==games)orientGamesEvenly(candidate,project);
      const weeks=tryPlaceIn13Weeks(candidate,project);if(weeks)return weeks;
    }
    // Absolute last resort: schedule a cycle so every team still gets a pair
    // of games. This is only used if the generated matchup graph is malformed.
    return makeMinimalThirteenWeekSchedule(project);
  }

  function generateSchedule(project) {
    const conferences = scheduleConferenceGames(project);
    let games;
    try { games=scheduleNonConferenceGames(project,conferences); }
    catch { games=scheduleNonConferenceBestEffort(project,conferences); }
    if(!games)games=scheduleNonConferenceBestEffort(project,conferences);
    if (games.length !== project.teams.length * 6) throw new Error('The schedule did not produce 12 games for every team. Adjust the roster and try again.');
    orientGamesEvenly(games, project);
    const weeks=placeGamesIntoWeeks(games,project);
    weeks.scheduleCompromises=summarizeScheduleCompromises(project,weeks);
    return weeks;
  }

  function summarizeScheduleCompromises(project,weeks) {
    const games=weeks.flat();const notes=[];const pairCounts=new Map();
    const gameCounts=new Map(project.teams.map((team)=>[team.id,0]));games.forEach((game)=>{gameCounts.set(game.teamAId,(gameCounts.get(game.teamAId)||0)+1);gameCounts.set(game.teamBId,(gameCounts.get(game.teamBId)||0)+1);});
    const teamGameCounts=[...gameCounts.values()];const minGames=Math.min(...teamGameCounts);const maxGames=Math.max(...teamGameCounts);
    if(minGames!==12||maxGames!==12)notes.push(`the schedule was reduced to ${minGames===maxGames?`${minGames} games per team`:`${minGames}–${maxGames} games per team`} to keep the regular season at 13 weeks`);
    const homeCounts=project.teams.map((team)=>games.filter((game)=>game.homeId===team.id).length);const awayCounts=project.teams.map((team)=>games.filter((game)=>game.awayId===team.id).length);
    if(homeCounts.some((count)=>count!==6)||awayCounts.some((count)=>count!==6))notes.push('home/away counts were adjusted to fit the reduced game total');
    games.forEach((game)=>{const key=pairKey(game.teamAId,game.teamBId);pairCounts.set(key,(pairCounts.get(key)||0)+1);});
    let repeatExcess=0;
    for(const [key,count] of pairCounts){if(count<2)continue;const [a,b]=key.split('|');const first=project.teams.find((team)=>team.id===a);const second=project.teams.find((team)=>team.id===b);const smallConference=first&&second&&first.conference===second.conference&&first.conference!=='Independent'&&project.teams.filter((team)=>team.conference===first.conference).length<5;repeatExcess+=Math.max(0,count-(smallConference?2:1));}
    if(repeatExcess)notes.push(`${repeatExcess} repeat matchup${repeatExcess===1?' was':'s were'} needed`);
    const powerCount=project.conferences.filter((conference)=>conference.power&&project.teams.some((team)=>team.conference===conference.name)).length;
    let independentMisses=0;
    project.teams.filter((team)=>team.isIndependent).forEach((team)=>{const played=games.filter((game)=>game.teamAId===team.id||game.teamBId===team.id).filter((game)=>{const opponent=project.teams.find((item)=>item.id===(game.teamAId===team.id?game.teamBId:game.teamAId));const isPower=opponent&&powerConference(project,opponent.conference);return opponent&&(team.independentSchedule==='power'?isPower:!isPower);}).length;independentMisses+=Math.max(0,9-played);});
    if(independentMisses)notes.push(`${independentMisses} independent Power/Group of 6 opponent requirement${independentMisses===1?' was':'s were'} missed`);
    if(powerCount>=3){const missing=project.teams.filter((team)=>powerConference(project,team.conference)&&!games.some((game)=>{if(game.conferenceGame||(game.teamAId!==team.id&&game.teamBId!==team.id))return false;const opponent=project.teams.find((item)=>item.id===(game.teamAId===team.id?game.teamBId:game.teamAId));return opponent&&powerConference(project,opponent.conference)&&opponent.conference!==team.conference;})).length;if(missing)notes.push(`${missing} Power team${missing===1?' missed':'s missed'} a nonconference Power opponent`);}
    if(weeks.length!==13)notes.push('the regular season was kept to 13 weeks');
    const finalRivalries=weeks.at(-1)?.filter((game)=>game.rivalry).length||0;if(finalRivalries<4)notes.push(`only ${finalRivalries} rivalry game${finalRivalries===1?'':'s'} fit in the final week`);
    const homeStreakTeams=project.teams.filter((team)=>{let streak=0;return weeks.some((week)=>{const home=week.some((game)=>game.homeId===team.id);streak=home?streak+1:0;return streak>=3;});}).length;if(homeStreakTeams)notes.push(`${homeStreakTeams} team${homeStreakTeams===1?' had':'s had'} three or more consecutive home games`);
    let shortConferences=0;
    for(const conference of project.conferences){const members=project.teams.filter((team)=>team.conference===conference.name);if(members.length<2)continue;const target=members.length<5?2*(members.length-1):Math.min(9,members.length-1);shortConferences+=members.filter((team)=>games.filter((game)=>game.conferenceGame&&(game.teamAId===team.id||game.teamBId===team.id)).length<target-1).length;}
    if(shortConferences)notes.push(`${shortConferences} team${shortConferences===1?' fell':'s fell'} short of its conference-game target`);
    return notes;
  }

  function startSeason() {
    const project = activeProject(); if (!project) return;
    if (project.season && project.season.phase !== 'complete') { message('season-setup-message','Finish the current season before starting another.',true); return; }
    syncSettingsFromForm(project);
    const settings = project.settings;
    if (settings.rankedCount > project.teams.length) { message('season-setup-message','Ranked team count cannot exceed the number of teams in this project.',true); return; }
    if (project.teams.length < 4) { message('season-setup-message','A season needs at least four teams.',true); return; }
    if (settings.g6TeamsPerConference) {
      const g6Conferences = project.conferences.filter((conference) => conference.name !== 'Independent' && !conference.power && project.teams.some((team) => team.conference === conference.name));
      if (!g6Conferences.length) { message('season-setup-message','The Group of 6 playoff needs at least one non-power conference.',true); return; }
      const minimum = Math.min(...g6Conferences.map((conference) => project.teams.filter((team) => team.conference === conference.name).length));
      if (settings.g6TeamsPerConference > minimum) { message('season-setup-message',`Group of 6 playoff size cannot exceed ${minimum} teams per conference, the smallest Group of 6 conference.`,true); return; }
    }
    try {
      const weeks = generateSchedule(project);
      const seasonId = `${project.id}-${project.currentYear}`;
      project.season = {
        id: seasonId, year: project.currentYear, phase: 'regular', currentWeek: 1, weeks,
        conferenceGames: [], completedGames: [], weekModes: {}, rankingsByWeek: {}, rankingHistory: {}, scheduleCompromises: weeks.scheduleCompromises || [],
        conferenceChampions: {}, standingsSnapshots: {}, manualRankingPending: false, manualRankingsConfirmed: [], playoffRound: 0,
        mainBracket: null, g6Bracket: null, bowls: [], championId: null, g6ChampionId: null,
        settings: clone(settings), scheduleGeneratedAt: new Date().toISOString()
      };
      project.teams.forEach((team) => { team.powerConference = powerConference(project, team.conference); });
      const preseason = calculateAutomaticRankings(project, 0);
      project.season.rankingsByWeek[0] = preseason.slice(0, settings.rankedCount).map((entry) => entry.id);
      if (settings.rankingMode === 'manual') project.season.manualRankingPending = true;
      saveProjects(); renderAll(); selectWorkspacePanel('season-progress-panel');
      const compromise=project.season.scheduleCompromises;
      const scheduleNote=compromise.length?` Schedule compromises: ${compromise.join('; ')}.`:'';
      message('week-message',(settings.rankingMode === 'manual' ? 'Set and save the Week 0 rankings before advancing to Week 1.' : `Schedule generated in ${weeks.length} regular-season weeks. Week 1 is ready.`)+scheduleNote);
    } catch (error) {
      message('season-setup-message',error.message || 'Could not generate the schedule.',true);
    }
  }

  function completedGamesForRankings(season) {
    return season.completedGames.filter((game) => game.stage === 'regular' || game.stage === 'conference').map((game) => ({
      week: game.rankWeek || game.week, homeTeamId: game.homeId, awayTeamId: game.awayId,
      homeScore: game.homeScore, awayScore: game.awayScore, neutral: game.neutral
    }));
  }

  function calculateAutomaticRankings(project, week) {
    const season = project.season;
    const teams = project.teams;
    const ids = new Set(teams.map((team) => team.id));
    const games = completedGamesForRankings(season).filter((game) => ids.has(game.homeTeamId) && ids.has(game.awayTeamId));
    return window.GoldSimsRankings.calculateRankings(teams, games, { week, seasonId: season.id });
  }

  function rankingsForWeek(project, week) {
    const season = project.season;
    const rankIds = season.rankingsByWeek[week];
    const automatic = calculateAutomaticRankings(project, week);
    if (!rankIds?.length) return automatic.slice(0, project.settings.rankedCount);
    const map = new Map(automatic.map((entry) => [entry.id, entry]));
    const manual = rankIds.map((id) => map.get(id)).filter(Boolean);
    return manual.map((entry, index) => ({ ...entry, rank: index + 1 }));
  }

  function storeAutomaticRanking(project, week) {
    const season = project.season;
    const ranks = calculateAutomaticRankings(project, week).slice(0, project.settings.rankedCount);
    const previous = season.rankingsByWeek[week - 1] || [];
    season.rankingsByWeek[week] = ranks.map((entry) => entry.id);
    season.rankingHistory[week] = ranks.map((entry, index) => { const oldRank = previous.indexOf(entry.id); return { id: entry.id, rank: entry.rank, change: previous.length ? oldRank < 0 ? null : oldRank - index : 0 }; });
    season.manualRankingPending = false;
    return ranks;
  }

  function requiredManualRankingWeek(project) {
    const season = project.season;
    if (!season || project.settings.rankingMode !== 'manual') return null;
    if (season.phase === 'regular') {
      if (season.currentWeek === 1 && season.completedGames.length === 0 && !(season.manualRankingsConfirmed || []).includes(0)) return 0;
      const games = currentGames(project);
      return games.every(gameComplete) ? season.currentWeek : null;
    }
    if (season.phase === 'conference' && season.conferenceGames.every(gameComplete)) return season.weeks.length + 1;
    return null;
  }

  function seasonRankingsReady(project) {
    const season = project?.season;
    return !season || project.settings.rankingMode !== 'manual' || (season.manualRankingsConfirmed || []).includes(0);
  }

  function currentGames(project) {
    const season = project.season;
    if (!season) return [];
    if (season.phase === 'regular') return season.weeks[season.currentWeek - 1] || [];
    if (season.phase === 'conference') return season.conferenceGames || [];
    if (season.phase === 'postseason') {
      const games = [];
      [season.mainBracket, season.g6Bracket].forEach((bracket) => {
        const round = bracket?.rounds?.[season.playoffRound];
        if (round) round.filter((game) => game.homeId && game.awayId).forEach((game) => games.push(game));
      });
      if (season.playoffRound === 0) games.push(...season.bowls);
      return games;
    }
    return [];
  }

  function gameComplete(game) { return Number.isInteger(game.homeScore) && Number.isInteger(game.awayScore) && game.homeScore !== game.awayScore; }

  function validateGameScore(game) {
    if (game.homeScore === null || game.awayScore === null) return false;
    if (!Number.isInteger(game.homeScore) || !Number.isInteger(game.awayScore) || game.homeScore < 0 || game.awayScore < 0) return false;
    if (game.homeScore === game.awayScore) { game.homeScore = null; game.awayScore = null; game.winnerId = null; return false; }
    game.winnerId = game.homeScore > game.awayScore ? game.homeId : game.awayId;
    return true;
  }

  function persistCompletedGame(project, game) {
    const season = project.season;
    if (!gameComplete(game)) return;
    if (game.stage === 'playoff' || game.stage === 'g6playoff') game.resolved = true;
    if (game.seedHome !== undefined || game.seedAway !== undefined) game.winnerSeed = game.winnerId === game.homeId ? game.seedHome : game.seedAway;
    if (season.phase === 'postseason') [season.mainBracket, season.g6Bracket].forEach((bracket) => { if (bracket) bracket.started = true; });
    if (!season.completedGames.some((item) => item.id === game.id)) {
      game.rankWeek = season.phase === 'regular' ? game.week : season.phase === 'conference' ? season.weeks.length + 1 : null;
      const stored = clone(game); delete stored.log; delete stored.watchPrevious; season.completedGames.push(stored);
    } else {
      const existing = season.completedGames.find((item) => item.id === game.id);
      existing.homeScore = game.homeScore; existing.awayScore = game.awayScore; existing.winnerId = game.winnerId;
    }
  }

  function simulateOne(project, game, keepLog = true) {
    const home = project.teams.find((team) => team.id === game.homeId);
    const away = project.teams.find((team) => team.id === game.awayId);
    if (!home || !away) return;
    const result = window.GoldSimsGameSimulation.simulate(home, away, Boolean(game.neutral));
    game.homeScore = result.scores[0]; game.awayScore = result.scores[1];
    game.winnerId = game.homeScore > game.awayScore ? game.homeId : game.awayId;
    game.log = keepLog ? result.drives : null;
    persistCompletedGame(project, game);
  }

  function activeWeekNumber(season) {
    if (season.phase === 'regular') return season.currentWeek;
    if (season.phase === 'conference') return season.weeks.length + 1;
    return season.weeks.length + 1 + (season.playoffRound || 0);
  }

  function setGameMode(project, mode) {
    const season = project.season;
    const key = `${season.phase}-${season.currentWeek}-${season.playoffRound || 0}`;
    season.weekModes[key] = mode;
    saveProjects(); renderSeason(project);
  }

  function getGameMode(project) {
    const season = project.season;
    const key = `${season.phase}-${season.currentWeek}-${season.playoffRound || 0}`;
    return season.weekModes[key] || (project.settings.gameMode === 'manual' ? 'manual' : 'automatic');
  }

  function renderSeason(project) {
    const season = project.season;
    $('season-empty-state').hidden = Boolean(season);
    $('season-live-content').hidden = !season;
    $('season-progress-status').textContent = season ? phaseLabel(season.phase) : '';
    if (!season) return;
    if (season.phase === 'complete') { renderCompletedSeason(project); return; }
    if (season.phase === 'postseason' && season.playoffRound === 0 && season.settings.bowlsEnabled
      && !season.bowlPoolUpdated && !(season.bowls || []).some((game) => game.homeScore != null || game.awayScore != null || game.watchPrevious)) {
      const byId = new Map(project.teams.map((team) => [team.id, team]));
      const main = season.mainBracket.entrants.map((id) => byId.get(id));
      const g6 = (season.g6Bracket?.entrants || []).map((id) => byId.get(id));
      const finalWeek = season.weeks.length + Number(season.settings.conferenceChampionships);
      season.bowls = makeBowls(project, rankingsForWeek(project, finalWeek), main, g6);
      season.bowlPoolUpdated = true;
      saveProjects();
    }
    const games = currentGames(project);
    const weekNumber = activeWeekNumber(season);
    $('current-week-label').textContent = season.phase === 'regular' ? `WEEK ${season.currentWeek}` : season.phase === 'conference' ? 'CHAMPIONSHIP WEEK' : `POSTSEASON · ROUND ${season.playoffRound + 1}`;
    $('week-title').textContent = season.phase === 'regular' ? `Week ${season.currentWeek} games` : season.phase === 'conference' ? 'Conference title games' : playoffRoundTitle(season);
    $('week-game-mode').value = getGameMode(project);
    const anyPlayed = games.some((game) => game.homeScore !== null || game.awayScore !== null);
    $('simulate-all-games').textContent = anyPlayed ? 'Simulate remaining games' : 'Simulate all games';
    $('simulate-all-games').hidden = getGameMode(project) === 'manual';
    $('simulate-all-games').disabled = !games.some((game) => !gameComplete(game)) || !seasonRankingsReady(project);
    const allDone = games.every(gameComplete);
    const manualWeek = requiredManualRankingWeek(project);
    season.manualRankingPending = manualWeek !== null && !season.manualRankingsConfirmed?.includes(manualWeek);
    $('advance-week').hidden = !allDone || season.phase === 'postseason';
    $('advance-week').textContent = season.manualRankingPending ? `Save Week ${weekNumber} rankings to continue` : 'Lock rankings & continue';
    if (season.phase === 'postseason') $('advance-week').hidden = !allDone && games.length > 0;
    const top = $('top-matchups'); const other = $('other-games'); top.replaceChildren(); other.replaceChildren();
    const finalRegularWeek = season.weeks.length;
    const postRegularWeek = project.settings.conferenceChampionships ? finalRegularWeek + 1 : finalRegularWeek;
    const pregameRankWeek = season.phase === 'regular' ? Math.max(0, season.currentWeek - 1) : season.phase === 'conference' ? finalRegularWeek : postRegularWeek;
    const displayedRankWeek = season.phase === 'regular' ? Math.max(0, season.currentWeek - 1 + (allDone && season.currentWeek > 1 ? 1 : 0)) : season.phase === 'conference' ? (allDone ? finalRegularWeek + 1 : finalRegularWeek) : postRegularWeek;
    const rankings = rankingsForWeek(project, pregameRankWeek);
    const teamRanks = new Map(rankings.map((entry) => [entry.id, entry.rank]));
    const displayedRanks = rankingsForWeek(project, displayedRankWeek);
    const standingsRanks = new Map(displayedRanks.map((entry) => [entry.id, entry.rank]));
    const topLimit = project.settings.rankedCount > 30 ? 20 : project.settings.rankedCount;
    const topTeamIds = new Set(rankings.filter((entry) => entry.rank <= topLimit).map((entry) => entry.id));
    const weeklyGames = games.filter((game) => game.stage !== 'bowl');
    const topGames = weeklyGames.filter((game) => topTeamIds.has(game.homeId) || topTeamIds.has(game.awayId));
    $('top-matchups-note').textContent = topGames.length ? `${topGames.length} games with ranked teams` : 'No ranked-team games this week';
    topGames.forEach((game) => top.append(renderGameCard(project, game, teamRanks)));
    weeklyGames.filter((game) => !topGames.includes(game)).forEach((game) => other.append(renderGameCard(project, game, teamRanks)));
    if (!games.length) { const note = document.createElement('p'); note.className='inline-message'; note.textContent='No games in this round; byes advance automatically.'; other.append(note); }
    renderByes(project, season.phase === 'regular' ? season.weeks[season.currentWeek - 1] || [] : []);
    renderWeeklyRankings(project, displayedRankWeek);
    renderManualRanking(project, manualWeek);
    renderStandings(project, standingsRanks, displayedRankWeek);
    renderPostseasonPanels(project);
    message('week-message', allDone ? 'All games are complete. Review the rankings and continue when ready.' : 'Complete or simulate every game to advance.');
  }

  function rankBadge(teamId, ranks) {
    if (!ranks.has(teamId)) return '';
    return `<sup class="rank-subscript">#${ranks.get(teamId)}</sup>`;
  }

  function renderGameCard(project, game, ranks = new Map()) {
    const lookup = (id) => project.teams.find((team) => team.id === id)
      || project.removedTeams?.find((team) => team.id === id)
      || baseTeams.find((team) => team.id === id)
      || { id, name: id, conference: 'Independent' };
    const home = lookup(game.homeId);
    const away = lookup(game.awayId);
    const card = document.createElement('article'); card.className = `week-game-card${gameComplete(game) ? ' completed' : ''}`;
    const meta = document.createElement('div'); meta.className = 'game-card-meta';
    const season = project.season;
    const current = game.stage === 'regular' && season.phase === 'regular'
      || game.stage === 'conference' && season.phase === 'conference'
      || season.phase === 'postseason' && (game.stage !== 'bowl' || season.playoffRound === 0);
    if (game.bowlName) {
      const name = document.createElement('strong');
      name.className = 'conference-game-title';
      name.textContent = game.bowlName;
      meta.append(name);
    }
    if (game.stage === 'conference' && game.conference) { const title=document.createElement('strong'); title.className='conference-game-title'; title.textContent=`${game.conference} Championship`; meta.append(title); }
    const regularConference = game.stage === 'regular' && game.conferenceGame && home.conference !== 'Independent' && home.conference === away.conference;
    if (regularConference) {
      const badge = document.createElement('span');
      badge.className = 'conference-game-badge';
      badge.textContent = home.conference;
      card.append(badge);
    }
    if (game.rivalry) { const rivalry = document.createElement('span'); rivalry.className = 'rivalry-flag'; rivalry.textContent = 'RIVALRY GAME'; meta.append(rivalry); }
    if (game.neutral) { const neutral = document.createElement('span'); neutral.className='neutral-tag'; neutral.textContent='NEUTRAL SITE'; meta.append(neutral); }
    const teamsRow = document.createElement('div'); teamsRow.className='game-card-teams';
    const homeLabel = createTeamLabel(home, ranks); const awayLabel = createTeamLabel(away, ranks);
    homeLabel.classList.add('game-team-stack'); awayLabel.classList.add('game-team-stack');
    const homeRecord=document.createElement('small');homeRecord.className='game-team-record';homeRecord.textContent=teamRecordText(project,home.id);homeLabel.append(homeRecord);
    const awayRecord=document.createElement('small');awayRecord.className='game-team-record';awayRecord.textContent=teamRecordText(project,away.id);awayLabel.append(awayRecord);
    const score = document.createElement('div'); score.className='editable-score';
    const homeInput = scoreInput(game.homeScore, `${home.name} score`); const awayInput = scoreInput(game.awayScore, `${away.name} score`);
    homeInput.dataset.gameId = game.id; awayInput.dataset.gameId = game.id;
    homeInput.disabled = !current || game.stage === 'regular' && project.settings.rankingMode === 'manual' && !seasonRankingsReady(project);
    awayInput.disabled = homeInput.disabled;
    homeInput.addEventListener('change', () => updateManualScore(project, game, homeInput, awayInput));
    awayInput.addEventListener('change', () => updateManualScore(project, game, homeInput, awayInput));
    const separator = document.createElement('span'); separator.textContent='–'; score.append(homeInput, separator, awayInput);
    teamsRow.append(homeLabel, score, awayLabel);
    const actions = document.createElement('div'); actions.className='game-card-actions';
    const simulate = document.createElement('button'); simulate.className='mini-button'; simulate.textContent=gameComplete(game)?'Re-simulate':'Simulate'; simulate.disabled=!current||!seasonRankingsReady(project);
    simulate.addEventListener('click', () => { simulateOne(project,game); saveProjects(); renderSeason(project); });
    const watch = document.createElement('button'); watch.className='mini-button'; watch.textContent='Watch'; watch.disabled=!current||!seasonRankingsReady(project);
    watch.addEventListener('click', () => watchSeasonGame(project,game));
    actions.append(simulate,watch); const center=document.createElement('div');center.className='game-card-score-actions';center.append(score,actions); teamsRow.append(homeLabel,center,awayLabel); card.append(meta,teamsRow); return card;
  }

  function teamRecordText(project, teamId) {
    const season=project.season;if(!season)return '0-0';let wins=0,losses=0;
    (season.completedGames||[]).forEach((game)=>{if(!['regular','conference','playoff','g6playoff','bowl'].includes(game.stage)||!gameComplete(game))return;if(game.homeId===teamId){if(game.winnerId===teamId)wins++;else losses++;}else if(game.awayId===teamId){if(game.winnerId===teamId)wins++;else losses++;}});
    return `${wins}-${losses}`;
  }

  function createTeamLabel(team, ranks) {
    const label = document.createElement('div'); label.className='game-team-label';
    label.append(createMark(team,'small'));
    const name = document.createElement('span'); name.textContent=team.name; label.append(name);
    if (ranks.has(team.id)) { const rank=document.createElement('sup');rank.className='rank-subscript';rank.textContent=`#${ranks.get(team.id)}`;label.append(rank); }
    return label;
  }

  function scoreInput(value, label) {
    const input=document.createElement('input');input.type='number';input.min='0';input.step='1';input.placeholder='—';input.value=value===null?'':String(value);input.setAttribute('aria-label',label);return input;
  }

  function updateManualScore(project, game, homeInput, awayInput) {
    const hs=homeInput.value;const as=awayInput.value;
    if (hs===''&&as==='') { game.homeScore=null;game.awayScore=null;game.winnerId=null;saveProjects();renderSeason(project);return; }
    if (hs===''||as==='') return;
    game.homeScore=Number(hs);game.awayScore=Number(as);
    if (!validateGameScore(game)) { const error=Number(hs)===Number(as)?'Ties are not allowed. Change one score to record a winner.':'Scores must be nonnegative whole numbers.';game.homeScore=null;game.awayScore=null;game.winnerId=null;saveProjects();renderSeason(project);message('week-message',error,true);return; }
    persistCompletedGame(project,game); saveProjects(); renderSeason(project);
  }

  function renderByes(project, weekGames) {
    const container=$('bye-list');container.replaceChildren();
    if (!weekGames?.length) return;
    const played=new Set(weekGames.flatMap((game)=>[game.homeId,game.awayId]));
    const byes=project.teams.filter((team)=>!played.has(team.id));
    if (!byes.length) return;
    const label=document.createElement('strong');label.textContent='BYE WEEKS';container.append(label);
    byes.forEach((team)=>{const item=document.createElement('span');item.className='bye-chip';item.append(createMark(team,'small'),document.createTextNode(team.name));container.append(item);});
  }

  function renderWeeklyRankings(project, week) {
    const container=$('weekly-rankings');container.replaceChildren();
    const rankings=rankingsForWeek(project,week).slice(0,project.settings.rankedCount);
    const movement=new Map((project.season.rankingHistory[week]||[]).map((entry)=>[entry.id,entry.change]));
    rankings.forEach((entry)=>{
      const row=document.createElement('div');row.className='compact-rank-row';
      const number=document.createElement('span');number.className='rank-number';number.textContent=`${entry.rank}.`;
      row.append(number,createMark(entry.team,'small'));
      const name=document.createElement('span');name.textContent=entry.team.name;row.append(name);
      const record=document.createElement('span');record.className='compact-record';record.textContent=entry.record;row.append(record);
      const pointDiff=document.createElement('span');pointDiff.className='compact-diff';pointDiff.textContent=Number.isFinite(entry.pointDifferential)?`${entry.pointDifferential>0?'+':''}${Number(entry.pointDifferential.toFixed(1))}`:'—';row.append(pointDiff);container.append(row);
      const change=movement.get(entry.id);const trend=document.createElement('span');trend.className=`rank-movement${change>0?' up':change<0?' down':''}`;trend.textContent=change>0?`↑${change}`:change<0?`↓${Math.abs(change)}`:'—';row.append(trend);
    });
  }

  function renderManualRanking(project, week) {
    const season=project.season;const panel=$('manual-ranking-panel');
    const canEdit=project.settings.rankingMode==='manual' && season.phase!=='postseason' && season.phase!=='complete' && week !== null;
    panel.hidden=!canEdit;
    if (!canEdit) return;
    const container=$('manual-ranking-list');container.replaceChildren();
    const automatic=calculateAutomaticRankings(project,week);const saved=season.rankingsByWeek[week]||[];
    const rankMap=new Map(saved.map((id,index)=>[id,index+1]));
    automatic.forEach((entry,index)=>{
      const row=document.createElement('label');row.className='manual-rank-row';row.append(createMark(entry.team,'small'));
      const name=document.createElement('span');name.textContent=entry.team.name;
      const input=document.createElement('input');input.type='number';input.min='1';input.max=String(project.settings.rankedCount);input.placeholder='—';input.value=transientRanks[week]?.[entry.id] ?? rankMap.get(entry.id) ?? (index<project.settings.rankedCount?index+1:'');input.dataset.teamId=entry.id;
      input.addEventListener('input',()=>{transientRanks[week] ||= {};transientRanks[week][entry.id]=input.value;});
      row.append(name,input);container.append(row);
    });
    $('save-manual-rankings').textContent=week===0?'Save Week 0 rankings':'Save weekly rankings';
  }

  function saveManualRankings() {
    const project=activeProject();const season=project?.season;if(!season)return;
    const week=requiredManualRankingWeek(project);
    if(week===null){message('week-message','Finish the current games before setting rankings.',true);return;}
    const rows=[...$('manual-ranking-list').querySelectorAll('input')];
    const entries=rows.filter((input)=>input.value!=='').map((input)=>({id:input.dataset.teamId,rank:Number(input.value)}));
    const valid=entries.length===project.settings.rankedCount && entries.every((entry)=>Number.isInteger(entry.rank)&&entry.rank>=1&&entry.rank<=project.settings.rankedCount) && new Set(entries.map((entry)=>entry.rank)).size===entries.length;
    if(!valid){message('week-message',`Assign each of the ${project.settings.rankedCount} ranked teams a unique position from 1 to ${project.settings.rankedCount}.`,true);return;}
    const previous=season.rankingsByWeek[week-1]||[];
    const ordered=entries.sort((a,b)=>a.rank-b.rank);season.rankingsByWeek[week]=ordered.map((entry)=>entry.id);season.rankingHistory[week]=ordered.map((entry,index)=>{const oldRank=previous.indexOf(entry.id);return{id:entry.id,rank:index+1,change:previous.length?(oldRank<0?null:oldRank-index):0};});
    season.manualRankingsConfirmed ||= [];if(!season.manualRankingsConfirmed.includes(week))season.manualRankingsConfirmed.push(week);
    season.manualRankingPending=false;transientRanks[week]={};
    if(season.phase==='conference'&&week===season.weeks.length+1){
      finishConferenceChampionships(project);
      beginPostseason(project);
    }
    saveProjects();renderSeason(project);message('week-message',`Week ${week} rankings saved.`);
  }

  function computeStandings(project) {
    const season=project.season;const byConference=new Map();
    project.conferences.forEach((conference)=>byConference.set(conference.name,[]));
    project.teams.forEach((team)=>{
      const stats={team,wins:0,losses:0,pointsFor:0,pointsAgainst:0,overallWins:0,overallLosses:0,overallFor:0,overallAgainst:0,awayPoints:0,confGames:[]};
      if (!byConference.has(team.conference)) byConference.set(team.conference, []);
      byConference.get(team.conference).push(stats);
    });
    const statById=new Map([...byConference.values()].flat().map((stat)=>[stat.team.id,stat]));
    season.completedGames.filter((game)=>game.stage==='regular').forEach((game)=>{
      const home=statById.get(game.homeId);const away=statById.get(game.awayId);if(!home||!away)return;
      home.overallFor+=game.homeScore;home.overallAgainst+=game.awayScore;away.overallFor+=game.awayScore;away.overallAgainst+=game.homeScore;
      if(game.homeScore>game.awayScore){home.overallWins+=1;away.overallLosses+=1;}else{away.overallWins+=1;home.overallLosses+=1;}
      if(!game.conferenceGame || home.team.conference === 'Independent')return;
      home.pointsFor+=game.homeScore;home.pointsAgainst+=game.awayScore;away.pointsFor+=game.awayScore;away.pointsAgainst+=game.homeScore;
      home.confGames.push({opponent:away.team.id,won:game.homeScore>game.awayScore,home:true,for:game.homeScore,against:game.awayScore});
      away.confGames.push({opponent:home.team.id,won:game.awayScore>game.homeScore,home:false,for:game.awayScore,against:game.homeScore});
      away.awayPoints += game.awayScore;
      if(game.homeScore>game.awayScore){home.wins+=1;away.losses+=1;}else{away.wins+=1;home.losses+=1;}
    });
    const tieKey=(team)=>{let hash=2166136261;const value=`${season.id}|${team.id}`;for(const char of value){hash^=char.charCodeAt(0);hash=Math.imul(hash,16777619);}return hash>>>0;};
    const rankings=rankingsForWeek(project,season.phase==='regular'?Math.max(0,season.currentWeek-1):season.weeks.length);const globalRank=new Map(rankings.map((entry)=>[entry.id,entry.rank]));
    for(const [conference,stats] of byConference){
      stats.sort((a,b)=>{
        const aGames=a.wins+a.losses;const bGames=b.wins+b.losses;const aPct=aGames?a.wins/aGames:0;const bPct=bGames?b.wins/bGames:0;
        if(aPct!==bPct)return bPct-aPct;
      const tiedIds=stats.filter((item)=>{const n=item.wins+item.losses;return(n?item.wins/n:0)===aPct;}).map((item)=>item.team.id);
        const h2h=(stat)=>stat.confGames.filter((game)=>tiedIds.includes(game.opponent)&&game.won).length;
        if(h2h(a)!==h2h(b))return h2h(b)-h2h(a);
        const aDiff=a.pointsFor-a.pointsAgainst;const bDiff=b.pointsFor-b.pointsAgainst;if(aDiff!==bDiff)return bDiff-aDiff;
        if(a.pointsFor!==b.pointsFor)return b.pointsFor-a.pointsFor;
        if(a.awayPoints!==b.awayPoints)return b.awayPoints-a.awayPoints;
        return tieKey(a.team)-tieKey(b.team);
      });
      stats.forEach((stat,index)=>{stat.place=index+1;stat.overallRecord=`${stat.overallWins}-${stat.overallLosses}`;stat.confRecord=`${stat.wins}-${stat.losses}`;stat.globalRank=globalRank.get(stat.team.id)||null;stat.confPointDiff=stat.pointsFor-stat.pointsAgainst;});
    }
    byConference.delete('Independent');
    return byConference;
  }

  function renderStandings(project, teamRanks = new Map()) {
    const container=$('conference-standings');container.replaceChildren();
    const standings=computeStandings(project);
    for(const [conference,stats] of standings){
      const details=document.createElement('details');details.className='standing-conference';
      const summary=document.createElement('summary');summary.textContent=`${conference} · ${stats.length} teams`;
      const makeTable=(rows)=>{
        const table=document.createElement('table');table.className='standing-table';const body=document.createElement('tbody');
        rows.forEach((stat,index)=>{
          const row=document.createElement('tr');const position=document.createElement('td');position.textContent=String(index+1);
          const team=document.createElement('td');team.append(createMark(stat.team,'small'),document.createTextNode(stat.team.name));if(teamRanks.has(stat.team.id)){const superscript=document.createElement('sup');superscript.textContent=`#${teamRanks.get(stat.team.id)}`;team.append(superscript);}
          const confRecord=document.createElement('td');confRecord.textContent=stat.confRecord;
          const overall=document.createElement('td');overall.textContent=stat.overallRecord;
          const diff=document.createElement('td');diff.textContent=stat.confPointDiff>0?`+${stat.confPointDiff}`:String(stat.confPointDiff);
          row.append(position,team,confRecord,overall,diff);body.append(row);
        });
        table.append(body);return table;
      };
      const divisions=[...new Set(stats.map((stat)=>stat.team.division).filter(Boolean))];
      details.append(summary);
      if(divisions.length>=2){
        divisions.forEach((division)=>{
          const subsection=document.createElement('details');subsection.className='standing-division';
          const divisionSummary=document.createElement('summary');divisionSummary.textContent=`${division} standings`;
          subsection.append(divisionSummary,makeTable(stats.filter((stat)=>stat.team.division===division)));details.append(subsection);
        });
        const unassigned=stats.filter((stat)=>!stat.team.division);
        if(unassigned.length){const subsection=document.createElement('details');subsection.className='standing-division';const divisionSummary=document.createElement('summary');divisionSummary.textContent='Unassigned';subsection.append(divisionSummary,makeTable(unassigned));details.append(subsection);}
      }else details.append(makeTable(stats));
      container.append(details);
    }
  }

  function renderPostseasonPanels(project) {
    const season=project.season;
    $('conference-finals-panel').hidden=season.phase!=='conference'&&season.phase!=='postseason'&&season.phase!=='complete';
    $('playoff-panel').hidden=!season.mainBracket;
    $('g6-playoff-panel').hidden=!season.g6Bracket;
    $('bowl-panel').hidden=!season.settings.bowlsEnabled||!season.bowls?.length;
    if(season.conferenceGames?.length){
      const list=$('conference-finals');list.replaceChildren();season.conferenceGames.forEach((game)=>list.append(renderGameCard(project,game,new Map())));
      $('conference-finals-status').textContent=season.conferenceGames.every(gameComplete)?'ALL FINALS COMPLETE':'TOP TWO BY CONFERENCE STANDINGS';
    }
    if(season.mainBracket){$('playoff-status').textContent=`${season.mainBracket.entrants.length}-team bracket · ${season.mainBracket.championId?'COMPLETE':'ROUND '+(season.playoffRound+1)}`;renderBracket(project,season.mainBracket,$('playoff-bracket'),'main');}
    if(season.g6Bracket){$('g6-playoff-status').textContent=`${season.g6Bracket.entrants.length}-team bracket · ${season.g6Bracket.championId?'COMPLETE':'ROUND '+(season.playoffRound+1)}`;renderBracket(project,season.g6Bracket,$('g6-bracket'),'g6');}
    if(season.bowls?.length){const list=$('bowl-games');list.replaceChildren();season.bowls.forEach((game)=>list.append(renderGameCard(project,game,new Map())));$('bowl-status').textContent='BOWL GAMES · FIRST PLAYOFF WEEK';}
    $('start-next-season').hidden=season.phase!=='complete';
  }

  function renderBracket(project, bracket, container, kind) {
    container.replaceChildren();
    if(!bracket.started){
      const edit=document.createElement('button');edit.className='secondary-button';edit.textContent='Edit playoff teams and seeds';edit.addEventListener('click',()=>editBracket(project,kind));container.append(edit);
    }
    bracket.rounds.forEach((round,index)=>{
      const column=document.createElement('div');column.className='bracket-round';const title=document.createElement('h4');title.textContent=roundLabel(kind,index,bracket.rounds.length);column.append(title);
      round.forEach((game)=>{
        const slot=document.createElement('div');slot.className='bracket-matchup';
        const first=project.teams.find((team)=>team.id===game.homeId);const second=project.teams.find((team)=>team.id===game.awayId);
        if(!first||!second){const known=first||second;if(known&&game.resolved===false){slot.classList.add('bracket-pending');slot.append(createTeamLabel(known,new Map()),document.createTextNode(' · awaiting opponent'));}else if(known){slot.classList.add('bracket-bye');slot.append(createTeamLabel(known,new Map()),document.createTextNode(' · BYE'));}else{slot.classList.add('bracket-empty');slot.textContent='Winner advances';}}
        else {
          const tag=document.createElement('span');tag.className='bowl-name';tag.textContent=game.bowlName||game.siteName||'';
          slot.append(tag);
          [first,second].forEach((team,side)=>{const line=document.createElement('div');line.className='bracket-team-line';line.append(createTeamLabel(team,new Map()));if(gameComplete(game)){const points=document.createElement('strong');points.className='bracket-score';points.textContent=String(side===0?game.homeScore:game.awayScore);line.append(points);}slot.append(line);});
          if(gameComplete(game)){const winner=project.teams.find((team)=>team.id===game.winnerId);if(winner){const winnerLine=document.createElement('div');winnerLine.className='bracket-winner';const label=document.createElement('small');label.textContent='WINNER';winnerLine.append(label,createTeamLabel(winner,new Map()));slot.append(winnerLine);}}
        }
        column.append(slot);
      });
      container.append(column);
    });
  }

  function roundLabel(kind,index,total) {
    if(index===total-1)return kind==='main'?'National Championship':'Group of 6 Championship';
    if(index===total-2)return kind==='main'?'Semifinals':'Sun Bowl / Citrus Bowl';
    if(kind==='main'&&index===total-3)return 'Quarterfinals · Peach / Sugar / Fiesta / Orange';
    return kind==='main'?'First Round':'Group of 6 Playoff';
  }

  function playoffRoundTitle(season) {
    const names=[];
    if(season.mainBracket?.rounds[season.playoffRound])names.push(roundLabel('main',season.playoffRound,season.mainBracket.rounds.length));
    if(season.g6Bracket?.rounds[season.playoffRound])names.push(roundLabel('g6',season.playoffRound,season.g6Bracket.rounds.length));
    return names.join(' · ')||'Postseason';
  }

  function standingsChampionTeams(project) {
    const standings=computeStandings(project);const participants=[];
    for(const [conference,stats] of standings){
      if (conference === 'Independent') continue;
      const divided=stats.some((stat)=>stat.team.division);
      if(project.settings.conferenceChampionships){
        if(divided){const byDivision=new Map();stats.forEach((stat)=>{const key=stat.team.division||'Unassigned';if(!byDivision.has(key))byDivision.set(key,[]);byDivision.get(key).push(stat);});
          const winners=[...byDivision.values()].map((division)=>division[0]).filter(Boolean);
          if(winners.length===2)participants.push({conference,teams:winners.map((stat)=>stat.team)});else if(stats.length>1)participants.push({conference,teams:stats.slice(0,2).map((stat)=>stat.team)});
        }else if(stats.length>1)participants.push({conference,teams:stats.slice(0,2).map((stat)=>stat.team)});
      }
    }
    return {standings,participants};
  }

  function createConferenceChampionships(project) {
    const {standings,participants}=standingsChampionTeams(project);const season=project.season;season.standingsSnapshots.regular=Object.fromEntries([...standings].map(([name,stats])=>[name,stats.map((stat)=>({teamId:stat.team.id,place:stat.place,record:stat.confRecord,overall:stat.overallRecord,pointDiff:stat.confPointDiff}))]));
    season.conferenceChampions ||= {};
    if(project.settings.conferenceChampionships){
      season.conferenceGames=participants.map(({conference,teams})=>{const game=makeGame(project,teams[0].id,teams[1].id,true,'conference');game.conference=conference;game.week=season.weeks.length+1;game.neutral=true;return game;});
      season.phase='conference';season.currentWeek=season.weeks.length+1;
      return;
    }
    for(const [conference,stats] of standings)if(stats[0])season.conferenceChampions[conference]=stats[0].team.id;
    if(project.settings.rankingMode==='manual')season.manualRankingPending=true;
    else {
      storeAutomaticRanking(project,season.weeks.length);
      beginPostseason(project);
    }
  }

  function finishConferenceChampionships(project) {
    const season=project.season;const results=computeStandings(project);
    for(const [conference,stats] of results)if(stats[0])season.conferenceChampions[conference]=stats[0].team.id;
    season.conferenceGames.forEach((game)=>{if(game.winnerId)season.conferenceChampions[game.conference]=game.winnerId;});
    if(project.settings.rankingMode==='manual')season.manualRankingPending=true;
    else {storeAutomaticRanking(project,season.weeks.length+1);beginPostseason(project);}
  }

  function groupOf6Conferences(project) {
    return project.conferences.filter((conference)=>conference.name!=='Independent'&&!conference.power&&project.teams.some((team)=>team.conference===conference.name));
  }

  function groupOf6Qualifiers(project) {
    const perConference=project.settings.g6TeamsPerConference;if(!perConference)return [];
    const standings=computeStandings(project);const qualified=[];
    for(const conference of groupOf6Conferences(project)){
      const rows=standings.get(conference.name)||[];if(!rows.length)continue;
      const divisions=[...new Set(rows.map((row)=>row.team.division).filter(Boolean))];
      let order=[];
      if(project.settings.conferenceChampionships){
        const confGame=project.season.conferenceGames?.find((game)=>game.conference===conference.name);
        if(confGame){
          const winner=rows.find((row)=>row.team.id===confGame.winnerId);const loser=rows.find((row)=>row.team.id===(confGame.winnerId===confGame.homeId?confGame.awayId:confGame.homeId));
          order=[winner,loser].filter(Boolean);
          if(divisions.length===2){
            let nextDivision=null;
            while(order.length<rows.length){
              const candidate=rows.find((row)=>!order.includes(row));if(!candidate)break;
              order.push(candidate);nextDivision=divisions.find((division)=>division!==candidate.team.division);
              const alternate=rows.find((row)=>!order.includes(row)&&row.team.division===nextDivision);if(alternate)order.push(alternate);
            }
          } else order.push(...rows.filter((row)=>!order.includes(row)));
        }
      }
      if(!order.length&&divisions.length===2){
        const divisionRows=divisions.map((division)=>rows.filter((row)=>row.team.division===division));
        order=[divisionRows[0][0],divisionRows[1][0]];
        while(order.filter(Boolean).length<rows.length){
          const rest=rows.filter((row)=>!order.includes(row));
          const best=rest[0];if(!best)break;order.push(best);
          const otherDivision=divisions.find((division)=>division!==best.team.division);
          const other=rows.find((row)=>row.team.division===otherDivision&&!order.includes(row));if(other)order.push(other);
        }
      }
      if(!order.length)order=rows;
      order.filter(Boolean).slice(0,perConference).forEach((row,index)=>qualified.push({team:row.team,conferenceRank:index+1,conference:conference.name,winPercentage:(row.wins+row.losses)?row.wins/(row.wins+row.losses):0,pointDiff:row.confPointDiff}));
    }
    qualified.sort((a,b)=>a.conferenceRank-b.conferenceRank||b.winPercentage-a.winPercentage||b.pointDiff-a.pointDiff);
    return qualified.map((entry)=>entry.team);
  }

  function mainPlayoffQualifiers(project, rankings) {
    const size=Math.min(project.settings.playoffSize,project.teams.length);const rankById=new Map(rankings.map((entry)=>[entry.id,entry.rank]));
    const all=rankings.map((entry)=>entry.team);
    const g6Allowed=project.settings.g6Routing!=='g6';
    const eligible=all.filter((team)=>g6Allowed||!isGroupOf6(team,project));
    const bids=[];
    for(const conference of project.settings.autoBidConferences){const winnerId=project.season.conferenceChampions?.[conference];if(winnerId){const winner=project.teams.find((team)=>team.id===winnerId);if(winner&&!bids.some((team)=>team.id===winner.id))bids.push(winner);}}
    bids.sort((a,b)=>(rankById.get(a.id)||999)-(rankById.get(b.id)||999));
    const chosen=[...bids.slice(0,size)];
    eligible.forEach((team)=>{if(chosen.length<size&&!chosen.some((item)=>item.id===team.id))chosen.push(team);});
    if(chosen.length<size&&g6Allowed)all.forEach((team)=>{if(chosen.length<size&&!chosen.some((item)=>item.id===team.id))chosen.push(team);});
    return chosen.sort((a,b)=>(rankById.get(a.id)||999)-(rankById.get(b.id)||999));
  }

  function buildBracket(project, entrants, kind) {
    const size=2**Math.ceil(Math.log2(Math.max(2,entrants.length)));const seeds=[];
    function seedOrder(n){if(n===1)return[1];return seedOrder(n/2).flatMap((seed)=>[seed,n+1-seed]);}
    const seedList=seedOrder(size);const slots=Array(size).fill(null);
    entrants.forEach((team,index)=>{const seed=index+1;const slot=seedList.indexOf(seed);if(slot>=0)slots[slot]=team.id;});
    const rounds=[];let current=[];
    for(let index=0;index<slots.length;index+=2){const homeId=slots[index];const awayId=slots[index+1];const seedHome=homeId?entrants.findIndex((team)=>team.id===homeId)+1:null;const seedAway=awayId?entrants.findIndex((team)=>team.id===awayId)+1:null;const isBye=!(homeId&&awayId);current.push({id:randomId(),homeId,awayId,homeScore:null,awayScore:null,winnerId:homeId&&!awayId?homeId:awayId&&!homeId?awayId:null,winnerSeed:homeId&&!awayId?seedHome:awayId&&!homeId?seedAway:null,resolved:isBye,neutral:false,stage:kind==='main'?'playoff':'g6playoff',seedHome,seedAway});}
    rounds.push(current);
    while(current.length>1){const next=[];for(let i=0;i<current.length;i+=2)next.push({id:randomId(),homeId:null,awayId:null,homeScore:null,awayScore:null,winnerId:null,winnerSeed:null,resolved:false,neutral:false,stage:kind==='main'?'playoff':'g6playoff'});rounds.push(next);current=next;}
    advanceBracketRounds(rounds);
    rounds.forEach((round,index)=>round.forEach((game)=>{
      const total=rounds.length;
      if(index===total-1){game.neutral=true;game.siteName=kind==='main'?'National Championship':'Group of 6 Championship';}
      else if(index===total-2){game.neutral=true;game.siteName=kind==='main'?'Rose Bowl / Cotton Bowl':'Sun Bowl / Citrus Bowl';}
      else if(kind==='main'&&index===total-3){game.neutral=true;game.siteName='Peach / Sugar / Fiesta / Orange Bowls';}
      else game.neutral=false;
    }));
    if(kind==='main')assignMainBowlSites(rounds);
    if(kind==='g6')assignG6BowlSites(rounds);
    return {kind,entrants:entrants.map((team)=>team.id),rounds,championId:null,started:false};
  }

  function advanceBracketRounds(rounds) {
    rounds.forEach((round,index)=>{
      if(index===0){round.forEach((game)=>{if(gameComplete(game)){game.resolved=true;game.winnerSeed=game.winnerId===game.homeId?game.seedHome:game.seedAway;}else if(game.homeId&&!game.awayId){game.winnerId=game.homeId;game.winnerSeed=game.seedHome;game.resolved=true;}else if(game.awayId&&!game.homeId){game.winnerId=game.awayId;game.winnerSeed=game.seedAway;game.resolved=true;}else if(!game.homeId&&!game.awayId){game.winnerId=null;game.winnerSeed=null;game.resolved=true;}else{game.winnerId=null;game.winnerSeed=null;game.resolved=false;}});return;}
      const previous=rounds[index-1];
      round.forEach((game,gameIndex)=>{
        const first=previous[gameIndex*2];const second=previous[gameIndex*2+1];
        const sourceResolved=Boolean(first?.resolved&&second?.resolved);
        let homeId=first?.resolved?first.winnerId||null:null;let awayId=second?.resolved?second.winnerId||null:null;
        let homeSeed=first?.resolved?first.winnerSeed??null:null;let awaySeed=second?.resolved?second.winnerSeed??null:null;
        if(homeId&&awayId&&homeSeed!==null&&awaySeed!==null&&homeSeed>awaySeed){[homeId,awayId]=[awayId,homeId];[homeSeed,awaySeed]=[awaySeed,homeSeed];}
        const changed=game.homeId!==homeId||game.awayId!==awayId;
        if(changed){game.homeScore=null;game.awayScore=null;game.winnerId=null;game.winnerSeed=null;game.log=null;}
        game.homeId=homeId;game.awayId=awayId;game.seedHome=homeSeed;game.seedAway=awaySeed;
        if(sourceResolved){
          if(homeId&&awayId){game.resolved=gameComplete(game);if(game.resolved)game.winnerSeed=game.winnerId===game.homeId?game.seedHome:game.seedAway;else{game.winnerId=null;game.winnerSeed=null;}}
          else{game.winnerId=homeId||awayId||null;game.winnerSeed=homeId?homeSeed:awayId?awaySeed:null;game.resolved=true;}
        }else{game.winnerId=null;game.winnerSeed=null;game.resolved=false;}
      });
    });
  }

  function assignMainBowlSites(rounds) {
    const named=['Peach Bowl','Sugar Bowl','Fiesta Bowl','Orange Bowl'];
    for(let index=0;index<rounds.length;index+=1){
      const total=rounds.length;
      if(index===total-2)shuffle(['Rose Bowl','Cotton Bowl']).forEach((name,gameIndex)=>{if(rounds[index][gameIndex])rounds[index][gameIndex].siteName=name;});
      if(index===total-3)shuffle(named).forEach((name,gameIndex)=>{if(rounds[index][gameIndex])rounds[index][gameIndex].siteName=name;});
    }
  }

  function assignG6BowlSites(rounds) {
    if(rounds.length<2)return;
    const semiIndex=rounds.length-2;shuffle(['Sun Bowl','Citrus Bowl']).forEach((name,index)=>{if(rounds[semiIndex]?.[index])rounds[semiIndex][index].siteName=name;});
  }

  function makeBowls(project, rankings, mainEntrants, g6Entrants) {
    if (!project.settings.bowlsEnabled) return [];
    const excluded = new Set([...mainEntrants, ...g6Entrants].map((team) => team.id));
    const army = project.teams.find((team) => team.name === 'Army');
    const navy = project.teams.find((team) => team.name === 'Navy');
    const armedForcesBowl = army && navy && !excluded.has(army.id) && !excluded.has(navy.id);
    if (armedForcesBowl) { excluded.add(army.id); excluded.add(navy.id); }

    const records = new Map();
    for (const game of project.season.completedGames) {
      if (game.stage !== 'regular' || !gameComplete(game)) continue;
      for (const id of [game.homeId, game.awayId]) {
        const record = records.get(id) || { games: 0, wins: 0 };
        record.games++;
        if (game.winnerId === id) record.wins++;
        records.set(id, record);
      }
    }
    const eligible = project.teams.filter((team) => {
      const record = records.get(team.id);
      return !excluded.has(team.id) && record?.games > 0 && record.wins * 2 >= record.games;
    });
    const eligibleIds = new Set(eligible.map((team) => team.id));
    const priority = [];
    if (mainEntrants.length < 12) {
      priority.push(...rankings.slice(0, 12).map((entry) => entry.team).filter((team) => eligibleIds.has(team.id)));
      if (priority.length % 2) {
        const next = rankings.slice(12).find((entry) => eligibleIds.has(entry.id));
        if (next) priority.push(next.team);
        else priority.pop();
      }
    }
    const priorityIds = new Set(priority.map((team) => team.id));
    let names = shuffle(BOWL_NAMES);
    const games = [];
    const addBowl = (first, second, name) => {
      const [home, away] = shuffle([first, second]);
      const game = makeGame(project, home.id, away.id, false, 'bowl');
      game.neutral = true;
      game.week = project.season.weeks.length + (project.settings.conferenceChampionships ? 2 : 1);
      game.bowlName = name;
      games.push(game);
    };
    const pair = (teams) => {
      const pool = shuffle(teams);
      while (pool.length >= 2) {
        if (!names.length) names = shuffle(BOWL_NAMES);
        addBowl(pool.pop(), pool.pop(), names.pop());
      }
    };
    pair(priority);
    pair(eligible.filter((team) => !priorityIds.has(team.id)));
    if (armedForcesBowl) addBowl(army, navy, 'Armed Forces Bowl');
    return games;
  }

  function beginPostseason(project) {
    const season=project.season;const finalWeek=project.settings.conferenceChampionships?season.weeks.length+1:season.weeks.length;
    const rankings=rankingsForWeek(project,finalWeek);
    const main=mainPlayoffQualifiers(project,rankings);
    const mainIds = new Set(main.map((team) => team.id));
    const g6 = groupOf6Qualifiers(project).filter((team) => !mainIds.has(team.id));
    if(main.length<2)throw new Error('The main playoff needs at least two eligible teams.');
    season.mainBracket=buildBracket(project,main,'main');
    season.g6Bracket=g6.length>=2?buildBracket(project,g6,'g6'):null;
    season.bowls=makeBowls(project,rankings,main,season.g6Bracket?g6:[]);
    season.bowlPoolUpdated = true;
    season.phase='postseason';season.playoffRound=0;season.manualRankingPending=false;
    season.mainBracket.started=false;if(season.g6Bracket)season.g6Bracket.started=false;
    saveProjects();renderSeason(project);
  }

  function editBracket(project,kind) {
    const season=project.season;const bracket=kind==='main'?season.mainBracket:season.g6Bracket;if(!bracket||bracket.started)return;
    const dialog=document.createElement('dialog');dialog.className='seed-dialog';
    const heading=document.createElement('h3');heading.textContent=kind==='main'?'Edit main playoff field & seeds':'Edit Group of 6 playoff field & seeds';
    const note=document.createElement('p');note.textContent='Select a unique team for each seed. These edits apply before the tournament begins.';
    const list=document.createElement('div');list.className='seed-edit-list';
    bracket.entrants.forEach((id,index)=>{
      const row=document.createElement('label');row.className='seed-edit-row';const seed=document.createElement('strong');seed.textContent=`Seed ${index+1}`;
      const select=document.createElement('select');const eligible=kind==='g6'?project.teams.filter((team)=>isGroupOf6(team,project)):project.teams;
      eligible.forEach((team)=>select.append(new Option(team.name,team.id)));select.value=id;row.append(seed,select);list.append(row);
    });
    const actions=document.createElement('div');actions.className='seed-dialog-actions';
    const save=document.createElement('button');save.className='primary-button';save.textContent='Save field and seeds';
    const close=document.createElement('button');close.className='secondary-button';close.textContent='Cancel';close.addEventListener('click',()=>dialog.close());
    save.addEventListener('click',()=>{
      const selections=[...list.querySelectorAll('select')].map((select)=>select.value);
      if(new Set(selections).size!==selections.length){note.textContent='Each team can appear only once in the bracket.';note.classList.add('error');return;}
      const other = kind === 'main' ? season.g6Bracket : season.mainBracket;
      if (selections.some((id) => other?.entrants.includes(id))) {
        note.textContent = 'A team can only enter one playoff. Remove it from the other bracket first.';
        note.classList.add('error');
        return;
      }
      const entrants=selections.map((id)=>project.teams.find((team)=>team.id===id));const replacement=buildBracket(project,entrants,kind);
      replacement.started=false;if(kind==='main')season.mainBracket=replacement;else season.g6Bracket=replacement;
      const teamsById = new Map(project.teams.map((team) => [team.id, team]));
      const main = season.mainBracket.entrants.map((id) => teamsById.get(id));
      const g6 = (season.g6Bracket?.entrants || []).map((id) => teamsById.get(id));
      season.bowls = makeBowls(project, rankingsForWeek(project, season.weeks.length + Number(season.settings.conferenceChampionships)), main, g6);
      dialog.close();dialog.remove();saveProjects();renderSeason(project);
    });
    actions.append(save,close);dialog.append(heading,note,list,actions);document.body.append(dialog);dialog.showModal();dialog.addEventListener('close',()=>dialog.remove(),{once:true});
  }

  function watchSeasonGame(project,game) {
    if(!game.log){const previous={homeScore:game.homeScore,awayScore:game.awayScore,winnerId:game.winnerId};simulateOne(project,game);game.watchPrevious=previous;}
    const dialog=$('watch-dialog');$('watch-title').textContent=`${project.teams.find((team)=>team.id===game.homeId)?.name||'Home'} vs ${project.teams.find((team)=>team.id===game.awayId)?.name||'Away'}`;
    $('watch-home-name').textContent=project.teams.find((team)=>team.id===game.homeId)?.name||'';$('watch-away-name').textContent=project.teams.find((team)=>team.id===game.awayId)?.name||'';
    const log=$('watch-log');log.replaceChildren();$('watch-final').hidden=true;$('watch-final').textContent='';
    dialog.showModal();let index=0;const token=Date.now();dialog.dataset.watchToken=String(token);
    const advance=()=>{
      if(dialog.dataset.watchToken!==String(token)||index>=game.log.length){
        if(dialog.dataset.watchToken===String(token)){const final=$('watch-final');final.innerHTML=`${game.homeScore}–${game.awayScore}<small>FINAL SCORE</small>`;final.hidden=false;saveProjects();renderSeason(project);}
        return;
      }
      const drive=game.log[index++];const row=document.createElement('div');row.className=drive.type==='break'?'period-break':'drive-row';
      if(drive.type==='break'){row.textContent=`${drive.label} · ${drive.detail}`;}
      else {
        const quarter=document.createElement('span');quarter.className='play-quarter';quarter.textContent=drive.type==='overtime'?drive.period:`Q${drive.quarter} ${formatClock(drive.time)}`;
        const text=document.createElement('span');text.className='play-text';const offense=project.teams.find((team)=>team.name===drive.team);text.append(createMark(offense||{name:drive.team,abbr:'?'},'small'),document.createTextNode(`${drive.team} · ${drive.result}`));
        const score=document.createElement('span');score.className='drive-score drive-scoreline';const values=String(drive.score).split(/[–-]/).map((value)=>value.trim());
        [game.homeId,game.awayId].forEach((id,side)=>{const team=project.teams.find((item)=>item.id===id);const mark=createMark(team||{name:'?',abbr:'?'},'small');const points=document.createElement('span');points.textContent=values[side]||'0';if(side===0)score.append(mark,points,document.createTextNode('–'));else score.append(points,mark);});
        row.append(quarter,text,score);
      }
      log.append(row);log.scrollTop=log.scrollHeight;window.setTimeout(advance,1000);
    };advance();
  }

  function formatClock(seconds) { return `${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,'0')}`; }

  function simulateAllGames() {
    const project=activeProject();if(!project)return;
    const games=currentGames(project).filter((game)=>!gameComplete(game));
    games.forEach((game)=>simulateOne(project,game,false));
    const season=project.season;
    if(season.phase==='postseason'){
      [season.mainBracket,season.g6Bracket].forEach((bracket)=>{if(!bracket)return;bracket.started=true;advanceBracketRounds(bracket.rounds);});
    }
    saveProjects();renderSeason(project);message('week-message',`${games.length} remaining game${games.length===1?'':'s'} simulated.`);
  }

  function seasonCanAdvance(project) {
    const games=currentGames(project);
    if(games.length&&!games.every(gameComplete))return false;
    if(project.settings.rankingMode==='manual'&&project.season.phase!=='postseason'&&project.season.manualRankingPending)return false;
    return true;
  }

  function advanceWeek() {
    const project=activeProject();const season=project?.season;if(!season||!seasonCanAdvance(project)){message('week-message','Complete the games and save the required rankings before continuing.',true);return;}
    if(season.phase==='regular'){
      const week=season.currentWeek;
      if(project.settings.rankingMode==='automatic')storeAutomaticRanking(project,week);
      if(week<season.weeks.length){season.currentWeek+=1;season.manualRankingPending=project.settings.rankingMode==='manual';}
      else createConferenceChampionships(project);
      saveProjects();renderSeason(project);return;
    }
    if(season.phase==='conference'){
      finishConferenceChampionships(project);saveProjects();renderSeason(project);return;
    }
  }

  function advancePostseasonRound() {
    const project=activeProject();const season=project?.season;if(!season||season.phase!=='postseason')return;
    const games=currentGames(project);if(games.some((game)=>!gameComplete(game))){message('week-message','Finish every playoff and bowl game in this round first.',true);return;}
    [season.mainBracket,season.g6Bracket].forEach((bracket)=>{if(bracket){bracket.started=true;advanceBracketRounds(bracket.rounds);}});
    season.playoffRound+=1;
    const mainFinal=season.mainBracket?.rounds.at(-1)?.[0];if(mainFinal?.winnerId)season.mainBracket.championId=mainFinal.winnerId;
    const g6Final=season.g6Bracket?.rounds.at(-1)?.[0];if(g6Final?.winnerId)season.g6Bracket.championId=g6Final.winnerId;
    const mainDone=Boolean(season.mainBracket?.championId);const g6Done=!season.g6Bracket||Boolean(season.g6Bracket.championId);
    if(mainDone&&g6Done){completeSeason(project);return;}
    while(!currentGames(project).some((game)=>game.homeId&&game.awayId)){
      [season.mainBracket,season.g6Bracket].forEach((bracket)=>{if(bracket)advanceBracketRounds(bracket.rounds);});
      if(season.mainBracket?.rounds.at(-1)?.[0]?.winnerId)season.mainBracket.championId=season.mainBracket.rounds.at(-1)[0].winnerId;
      if(season.g6Bracket?.rounds.at(-1)?.[0]?.winnerId)season.g6Bracket.championId=season.g6Bracket.rounds.at(-1)[0].winnerId;
      if(season.mainBracket?.championId&&(!season.g6Bracket||season.g6Bracket.championId))break;
      season.playoffRound+=1;
    }
    saveProjects();renderSeason(project);
  }

  function completeSeason(project) {
    const season=project.season;
    season.phase='complete';season.championId=season.mainBracket?.championId||null;season.g6ChampionId=season.g6Bracket?.championId||null;
    project.homeAwayHistory ||= {};
    const annualPairs=new Map();
    season.weeks.flat().forEach((game)=>{const key=pairKey(game.teamAId,game.teamBId);if(!annualPairs.has(key))annualPairs.set(key,[]);annualPairs.get(key).push(game);});
    annualPairs.forEach((pairGames,key)=>{
      const history=project.homeAwayHistory[key]||[];
      history.push(pairGames.length===1?pairGames[0].homeId:null);
      project.homeAwayHistory[key]=history.slice(-6);
    });
    const championName = (id) => project.teams.find((team) => team.id === id)?.name || '';
    const rankSnapshot = (week) => rankingsForWeek(project, week).map((entry) => ({
      id: entry.id, rank: entry.rank, name: entry.team.name,
      record: `${entry.wins}-${entry.losses}`, pointDiff: entry.rawPointDifferential ?? entry.pointDifferential ?? '—'
    }));
    const final = {
      year: season.year,
      championId: season.championId, championName: championName(season.championId),
      g6ChampionId: season.g6ChampionId, g6ChampionName: championName(season.g6ChampionId),
      conferenceChampions: {}, teamRecords: {},
      finalEloByTeam: Object.fromEntries(calculateAutomaticRankings(project, season.weeks.length + Number(season.settings.conferenceChampionships)).map((entry) => [entry.id, entry.elo])),
      regularRankings: rankSnapshot(season.weeks.length),
      finalRankings: rankSnapshot(season.weeks.length + Number(season.settings.conferenceChampionships)),
      conferenceStandings: []
    };
    const placements = new Map();
    for (const [name, stats] of computeStandings(project)) {
      if (!stats.length) continue;
      const groups = new Map();
      const divided = stats.some((stat) => stat.team.division);
      for (const stat of stats) {
        const division = divided ? stat.team.division || 'Unassigned' : null;
        if (!groups.has(division)) groups.set(division, []);
        const rows = groups.get(division);
        const row = {
          name: stat.team.name, place: rows.length + 1, conferenceRecord: stat.confRecord,
          regularRecord: stat.overallRecord, pointDiff: stat.confPointDiff
        };
        rows.push(row);
        placements.set(stat.team.id, {
          conference: name, division, conferencePlace: row.place, conferenceRecord: row.conferenceRecord,
          conferenceChampion: season.conferenceChampions[name] === stat.team.id
        });
      }
      final.conferenceStandings.push({ name, groups: [...groups].map(([division, rows]) => ({ division, rows })) });
    }
    for (const [conference, id] of Object.entries(season.conferenceChampions || {})) {
      final.conferenceChampions[conference] = championName(id);
    }
    for (const team of project.teams) {
      const record = {
        record: teamRecordText(project, team.id),
        conferencePlace: null, conferenceRecord: '—', ...placements.get(team.id)
      };
      final.teamRecords[team.id] = record;
      team.history ||= [];
      team.history.push({
        ...record, year: season.year, nationalChampion: season.championId === team.id,
        g6Champion: season.g6ChampionId === team.id
      });
    }
    project.history.push(final);saveProjects();renderAll();
  }

  function renderCompletedSeason(project) {
    $('top-matchups').replaceChildren();
    $('other-games').replaceChildren();
    $('top-matchups-note').textContent = '';
    renderPostseasonPanels(project);renderHistory(project);
    const champion=project.teams.find((team)=>team.id===project.season.championId);
    const g6=project.teams.find((team)=>team.id===project.season.g6ChampionId);
    $('week-title').textContent=`${project.season.year} season complete`;
    $('week-message').textContent=`National Champion: ${champion?.name||'—'}${g6?` · Group of 6 Champion: ${g6.name}`:''}`;
    $('current-week-label').textContent='FINAL';
    $('simulate-all-games').hidden=true;$('advance-week').hidden=true;
  }

  function startNextSeason() {
    const project=activeProject();if(!project||project.season?.phase!=='complete')return;
    const saved = project.history.find((item) => item.year === project.season.year)?.finalEloByTeam;
    const finalElo = saved || Object.fromEntries(calculateAutomaticRankings(project, project.season.weeks.length + Number(project.season.settings.conferenceChampionships)).map((entry) => [entry.id, entry.elo]));
    project.teams.forEach((team)=>{
      if(project.settings.ratingMode==='automatic'){
        const seeded=(value)=>clampRating(value+Math.floor(Math.random()*5)-2);
        team.attack=seeded(team.attack);team.defense=seeded(team.defense);
      }
      team.previousFinalElo=finalElo[team.id]??team.previousFinalElo??null;
    });
    project.currentYear=project.season.year+1;project.season=null;saveProjects();renderAll();selectWorkspacePanel('season-setup-panel');
  }

  function renderBracketEditButtons(project) {
    void project;
  }

  function selectWorkspacePanel(target) {
    document.querySelectorAll('.workspace-tab').forEach((button)=>button.classList.toggle('active',button.dataset.target===target));
    document.querySelectorAll('.workspace-panel').forEach((panel)=>{const active=panel.id===target;panel.hidden=!active;panel.classList.toggle('active',active);});
  }

  function regenerateBeforeWeekOne() {
    const project=activeProject();if(!project?.season||project.season.currentWeek!==1||project.season.weeks[0].some((game)=>game.homeScore!==null))return;
    try{project.season.weeks=generateSchedule(project);project.season.scheduleCompromises=project.season.weeks.scheduleCompromises||[];saveProjects();renderSeason(project);message('week-message',`Schedule regenerated in ${project.season.weeks.length} regular-season weeks.${project.season.scheduleCompromises.length?` Schedule compromises: ${project.season.scheduleCompromises.join('; ')}.`:''}`);}
    catch(error){message('season-setup-message',error.message,true);}
  }

  function attachEvents() {
    $('leave-project').addEventListener('click',()=>{activeId='';saveProjects();renderAll();});
    document.querySelectorAll('.workspace-tab').forEach((button)=>button.addEventListener('click',()=>selectWorkspacePanel(button.dataset.target)));
    ['season-year','game-mode','ranking-mode','ranked-count','rating-mode','playoff-size','custom-playoff-size','g6-size','g6-custom-count','g6-routing','conference-championships','bowls-enabled'].forEach((id)=>$(id).addEventListener('change',saveSettingFields));
    $('g6-size').addEventListener('change',()=>{$('g6-custom-field').hidden=$('g6-size').value!=='custom';});
    $('autobid-other').addEventListener('click',()=>{const p=activeProject();if(p&&!locked(p))$('autobid-dialog').showModal();});
    $('autobid-other-save').addEventListener('click',()=>{const p=activeProject();if(!p)return;const power=[...$('autobid-conferences').querySelectorAll('input:checked')].map((input)=>input.value);const other=[...$('autobid-other-list').querySelectorAll('input:checked')].map((input)=>input.value);p.settings.autoBidConferences=[...new Set([...power,...other])];saveProjects();$('autobid-dialog').close();});
    $('autobid-other-cancel').addEventListener('click',()=>$('autobid-dialog').close());
    $('playoff-size').addEventListener('change',()=>{document.querySelector('.custom-size-field').hidden=$('playoff-size').value!=='custom';});
    $('start-season').addEventListener('click',startSeason);
    $('regenerate-schedule').addEventListener('click',regenerateBeforeWeekOne);
    $('team-search').addEventListener('input',()=>{const p=activeProject();if(p)renderTeams(p);});
    $('team-filter').addEventListener('change',()=>{const p=activeProject();if(p)renderTeams(p);});
    $('division-conference').addEventListener('change',()=>{const p=activeProject();if(p)renderDivisionControls(p);});
    $('create-conference').addEventListener('click',newConference);
    $('add-fcs-team').addEventListener('click',addFcsTeam);
    $('add-custom-team').addEventListener('click',addCustomTeam);
    $('week-game-mode').addEventListener('change',()=>{const p=activeProject();if(p?.season)setGameMode(p,$('week-game-mode').value);});
    $('simulate-all-games').addEventListener('click',simulateAllGames);
    $('advance-week').addEventListener('click',()=>{
      const p=activeProject();if(!p)return;
      if(p.season.phase==='postseason')advancePostseasonRound();else advanceWeek();
    });
    $('save-manual-rankings').addEventListener('click',saveManualRankings);
    $('start-next-season').addEventListener('click',startNextSeason);
    $('close-dialog').addEventListener('click',()=>{$('watch-dialog').dataset.watchToken='closed';$('watch-dialog').close();});
    $('watch-dialog').addEventListener('cancel',()=>{$('watch-dialog').dataset.watchToken='closed';});
  }

  function initialize() {
    activeId='';
    attachEvents();renderAll();
    selectWorkspacePanel('season-setup-panel');
  }

  initialize();
})();
