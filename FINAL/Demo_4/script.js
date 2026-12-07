const storageKey = 'guild-registry-demo-v1';
const chapters = Array.from(document.querySelectorAll('.chapter'));
const chapterButtons = Array.from(document.querySelectorAll('.chapter-list [data-go]'));
const scoreBounds = {
  humanity: [-14, 14],
  guild: [-6, 14],
  surveillance: [-13, 15]
};

let state = { decisions: {} };

try {
  const saved = JSON.parse(localStorage.getItem(storageKey));
  if (saved && saved.decisions && typeof saved.decisions === 'object') {
    state = saved;
  }
} catch (error) {
  // Local storage may be unavailable in private or file mode.
}

const validDecisions = {};
for (let index = 0; index < 9; index += 1) {
  const choice = state.decisions[index];
  const choiceCount = chapters[index].querySelectorAll('[data-choice]').length;
  if (!Number.isInteger(choice) || choice < 0 || choice >= choiceCount) {
    break;
  }
  validDecisions[index] = choice;
}
state.decisions = validDecisions;

function save() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(state));
  } catch (error) {
    // The story remains usable when local storage is unavailable.
  }
}

function frontier() {
  for (let index = 0; index < 9; index += 1) {
    if (state.decisions[index] === undefined) {
      return index;
    }
  }
  return 9;
}

function requestedChapter() {
  const match = location.hash.match(/^#document-(\d+)$/);
  return match ? Number(match[1]) - 1 : 0;
}

function go(index) {
  if (index < 0 || index > frontier()) {
    return;
  }

  const hash = `#document-${index + 1}`;
  if (location.hash === hash) {
    render();
  } else {
    location.hash = hash;
  }
}

function getScores() {
  const scores = { humanity: 0, guild: 0, surveillance: 0 };

  for (let index = 2; index <= 8; index += 1) {
    const choiceIndex = state.decisions[index];
    if (choiceIndex === undefined) {
      continue;
    }

    const choice = chapters[index].querySelector(`[data-choice="${choiceIndex}"]`);
    scores.humanity += Number(choice.dataset.humanity);
    scores.guild += Number(choice.dataset.guild);
    scores.surveillance += Number(choice.dataset.surveillance);
  }

  return scores;
}

function getEnding() {
  const { humanity, guild, surveillance } = getScores();
  let title;
  let body;

  if (surveillance >= 7 && humanity <= -4) {
    title = 'The Architect of Control';
    body = 'Under your administration, the Guild becomes a powerful commercial empire. Its Oracle anticipates every contract, purchase and hesitation. Adventurers appear free, but their choices are increasingly shaped by hidden incentives. The Guildmaster rewards your loyalty with a seat on the council. Your own record, however, is never yours to see.';
  } else if (humanity >= 9 && surveillance <= -8 && guild <= 0) {
    title = 'The Keeper of Free Will';
    body = 'Your insistence on human dignity inspires a movement within the Guild. The Oracle loses its hidden influence, private records receive protection, and adventurers begin demanding a voice in the institution that governs their lives. Profits decline in the short term. You may never become Guildmaster, but your work helps restore a freedom the Guild once promised to protect.';
  } else if (humanity >= 7 && surveillance <= 0 && guild > 0) {
    title = 'The Reformist';
    body = 'You help transform the Guild into an institution that remains financially viable without treating adventurers merely as products. Honest recommendations, limited records and informed consent become part of its new charter. The reforms remain fragile, however: the council still wants growth, and the temptation to collect more information never disappears.';
  } else if (guild >= 8) {
    title = 'The Merchant of Compromise';
    body = 'Your decisions make the Guild more profitable, and your reputation improves. Some of your choices protect adventurers, while others quietly trade autonomy for efficiency. The Oracle learns to profit from these compromises. As the institution grows, you must confront whether its prosperity justifies the price paid by the people whose data sustains it.';
  } else if (humanity >= 6 && surveillance <= 1) {
    title = 'The Quiet Dissenter';
    body = 'Your choices preserve many individual freedoms, but they do not fully change the institution. Some adventurers remember your kindness, while the Guild continues searching for new ways to profit from information. Your resistance matters, even as the structure of power remains largely intact.';
  } else {
    title = 'The Uncertain Clerk';
    body = 'Your record contains both acts of care and concessions to the Guild. Neither a complete reform nor a complete surrender follows. The council adapts to your contradictions, keeping some safeguards while expanding its most valuable systems. The next generation of clerks inherits an institution still deciding what a person’s freedom is worth.';
  }

  const callbacks = {
    mira: [
      'Mira remembers that you protected her on her first assignment.',
      'Mira remembers that you allowed her to choose her own assignment.',
      'Mira still bears the injuries from the expedition you promoted.'
    ],
    archive: [
      'The evidence you preserved becomes a possible basis for public accountability.',
      'The internal investigation remains dependent on the Guild’s willingness to act.',
      'The hidden evidence leaves the affected adventurers without an explanation.'
    ],
    offer: [
      'Your refusal of the promotion becomes part of your legacy.',
      'Your negotiated safeguards face their first serious test.',
      'Your endorsement gives the council a mandate to expand its system.'
    ]
  };

  return {
    title,
    body,
    mira: callbacks.mira[state.decisions[3]],
    archive: callbacks.archive[state.decisions[7]],
    offer: callbacks.offer[state.decisions[8]],
    scores: { humanity, guild, surveillance }
  };
}

function updateEnding() {
  const ending = getEnding();
  document.querySelector('[data-ending-title]').textContent = ending.title;
  document.querySelector('[data-ending-body]').textContent = ending.body;
  document.querySelector('[data-ending-mira]').textContent = ending.mira;
  document.querySelector('[data-ending-archive]').textContent = ending.archive;
  document.querySelector('[data-ending-offer]').textContent = ending.offer;

  Object.entries(ending.scores).forEach(([name, score]) => {
    const [minimum, maximum] = scoreBounds[name];
    const percentage = ((score - minimum) / (maximum - minimum)) * 100;
    document.querySelector(`[data-score-value="${name}"]`).textContent =
      `${score > 0 ? '+' : ''}${score}`;
    document.querySelector(`[data-score-bar="${name}"]`).style.width =
      `${Math.max(0, Math.min(100, percentage))}%`;
  });

  for (let index = 2; index <= 8; index += 1) {
    const choice = chapters[index].querySelector(
      `[data-choice="${state.decisions[index]}"]`
    );
    document.querySelector(`[data-log-choice="${index}"]`).textContent =
      choice.querySelector('strong').textContent;
    document.querySelector(`[data-log-consequence="${index}"]`).textContent =
      choice.querySelector('[data-consequence]').textContent;
  }
}

function render() {
  let current = requestedChapter();
  const lastAvailable = frontier();

  if (!Number.isInteger(current) || current < 0 || current > lastAvailable) {
    go(lastAvailable);
    return;
  }

  chapters.forEach((chapter, index) => {
    chapter.hidden = index !== current;
    chapter.querySelectorAll('[data-choice]').forEach((choice) => {
      const selected = state.decisions[index];
      const isSelected = selected === Number(choice.dataset.choice);
      choice.classList.toggle('selected', isSelected);
      choice.disabled = selected !== undefined;
      choice.querySelector('.arrow').textContent = isSelected ? '✓' : '›';
    });

    const outcome = chapter.querySelector('[data-outcome]');
    if (outcome) {
      const selected = state.decisions[index];
      outcome.hidden = selected === undefined;
      if (selected !== undefined) {
        const choice = chapter.querySelector(`[data-choice="${selected}"]`);
        outcome.querySelector('p').textContent =
          choice.querySelector('[data-consequence]').textContent;
      }
    }
  });

  chapterButtons.forEach((button) => {
    const index = Number(button.dataset.go);
    button.disabled = index > lastAvailable;
    button.classList.toggle('current', index === current);
    if (index === current) {
      button.setAttribute('aria-current', 'page');
    } else {
      button.removeAttribute('aria-current');
    }

    const number = button.querySelector('.num');
    number.textContent = `${String(index + 1).padStart(2, '0')}${
      state.decisions[index] !== undefined ? ' ✓' : ''
    }`;
  });

  const chapter = chapters[current];
  const selected = state.decisions[current];
  const completed = Object.keys(state.decisions).length;
  document.title = `${chapter.querySelector('h1').textContent} | The Guild Registry`;
  document.querySelector('[data-document-number]').textContent =
    String(current + 1).padStart(2, '0');
  document.querySelector('[data-progress]').style.width = `${(current + 1) * 10}%`;
  document.querySelector('[data-sidebar-notice]').textContent = chapter.dataset.notice;
  document.querySelector('[data-records]').textContent = `${completed} / 9`;
  document.querySelector('[data-current-status]').textContent =
    current === 9 ? 'Finalized' : selected === undefined ? 'Awaiting decision' : 'Decision recorded';
  document.querySelector('[data-access]').textContent = current >= 6 ? 'Restricted' : 'Standard';
  document.querySelector('[data-stamp]').textContent =
    current >= 6 ? 'CONFIDENTIAL' : 'AUTHORIZED PERSONNEL';
  document.querySelector('[data-rank]').textContent =
    current === 9 ? 'Assessment complete' : 'Registry personnel';
  document.querySelector('[data-sidebar-note]').textContent =
    current >= 8
      ? 'All personnel activity is subject to review.'
      : 'Your cooperation ensures the continued prosperity of the Guild.';
  document.querySelector('[data-count]').textContent =
    current === 9 ? 'End of record' : `Document ${current + 1} of 10`;

  const previous = document.querySelector('[data-previous]');
  previous.disabled = current === 0;

  const next = document.querySelector('[data-next]');
  next.disabled = current === 9 || selected === undefined;
  next.textContent = `${current === 8 ? 'View final report' : 'Next file'} ›`;

  if (current === 9) {
    updateEnding();
  }
}

document.querySelectorAll('[data-choice]').forEach((button) => {
  button.addEventListener('click', (event) => {
    event.preventDefault();
    const chapterIndex = Number(button.closest('.chapter').dataset.chapter);
    if (state.decisions[chapterIndex] !== undefined) {
      return;
    }

    state.decisions[chapterIndex] = Number(button.dataset.choice);
    save();
    render();
    const outcome = chapters[chapterIndex].querySelector('[data-outcome]');
    outcome.scrollIntoView({ block: 'nearest' });
    outcome.focus({ preventScroll: true });
  });
});

chapterButtons.forEach((button) => {
  button.addEventListener('click', () => go(Number(button.dataset.go)));
});

document.querySelector('[data-previous]').addEventListener('click', () => {
  go(requestedChapter() - 1);
});

document.querySelector('[data-next]').addEventListener('click', () => {
  go(requestedChapter() + 1);
});

document.querySelectorAll('[data-restart]').forEach((button) => {
  button.addEventListener('click', () => {
    if (!confirm('Erase all decisions and begin a new record?')) {
      return;
    }
    state = { decisions: {} };
    save();
    go(0);
  });
});

window.addEventListener('hashchange', () => {
  render();
  window.scrollTo(0, 0);
});

render();
