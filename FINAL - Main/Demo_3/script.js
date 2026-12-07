const STORAGE = 'signal_harbor_demo_v1';

const defaults = {
  clerk: 'Tidekeeper',
  division: 'SURVEY',
  contract: false,
  contractRead: false,
  route: '',
  cargoChoice: '',
  gold: 180,
  purchase: '',
  signals: [],
};

let state;
try {
  state = { ...defaults, ...JSON.parse(sessionStorage.getItem(STORAGE) || '{}') };
} catch {
  state = { ...defaults };
}

function save() {
  sessionStorage.setItem(STORAGE, JSON.stringify(state));
  refresh();
}

function refresh() {
  document.querySelectorAll('[data-clerk]').forEach(el => el.textContent = state.clerk);
  document.querySelectorAll('[data-division]').forEach(el => el.textContent = state.division);
  document.querySelectorAll('[data-gold]').forEach(el => el.textContent = state.gold);
  document.querySelectorAll('[data-signals]').forEach(el => el.textContent = state.signals.length);
  document.querySelectorAll('[data-contract]').forEach(el => el.textContent = state.contract ? 'ACCEPTED' : 'PENDING');
  document.querySelectorAll('[data-route]').forEach(el => el.textContent = state.route || 'UNASSIGNED');
  document.querySelectorAll('[data-cargo]').forEach(el => el.textContent = state.cargoChoice || 'UNDECIDED');
}

function signal(type, value) {
  state.signals.push({ type, value, at: new Date().toISOString().slice(11, 19) });
  save();
}

const page = Number(document.body.dataset.page || 1);

document.querySelector('#mobile-menu')?.addEventListener('click', () => {
  document.querySelector('#chapter-select').hidden =
    !document.querySelector('#chapter-select').hidden;
});

document.querySelectorAll('[data-chapter]').forEach(link => {
  if (Number(link.dataset.chapter) === page) link.classList.add('active');
});

if (page === 1) {
  const field = document.querySelector('#clerk-name');
  if (field) field.value = state.clerk === 'Tidekeeper' ? '' : state.clerk;

  document.querySelectorAll('[data-role-option]').forEach(button => {
    const choose = () => {
      state.division = button.dataset.roleOption;
      document.querySelectorAll('[data-role-option]').forEach(option => {
        option.classList.toggle('selected', option === button);
        option.setAttribute('aria-pressed', String(option === button));
      });
      save();
    };
    button.addEventListener('click', choose);
    if (button.dataset.roleOption === state.division) button.classList.add('selected');
  });

  document.querySelector('#start')?.addEventListener('click', () => {
    state.clerk = field.value.trim().slice(0, 22) || 'Tidekeeper';
    signal('registration', state.division);
    location.href = 'page-02.html';
  });
}

if (page === 2) {
  const contract = document.querySelector('#contract-text');
  contract?.addEventListener('scroll', () => {
    if (contract.scrollTop + contract.clientHeight >= contract.scrollHeight - 15) {
      state.contractRead = true;
      save();
      document.querySelector('#read-state').textContent = 'PROTOCOL REVIEWED';
    }
  }, { passive: true });

  document.querySelector('#read-state').textContent =
    state.contractRead ? 'PROTOCOL REVIEWED' : 'PROTOCOL UNREAD';

  const check = document.querySelector('#contract-check');
  const accept = document.querySelector('#accept');
  check?.addEventListener('change', () => accept.disabled = !check.checked);
  accept?.addEventListener('click', () => {
    state.contract = true;
    signal('protocol', 'harbor access granted');
    location.href = 'page-03.html';
  });
}

if (page === 3) {
  const choices = {
    calm: { title: 'Vessel 07: Dawn Lantern', body: 'Its captain asks to follow the calm northern channel. Your signal log records family photographs, a favorite radio station and repeated port visits.' },
    fast: { title: 'Vessel 12: Red Meridian', body: 'Its crew requests the fastest route through restricted fog. The harbor predicts a 61% chance they will accept a paid shortcut.' },
    research: { title: 'Vessel 31: Quiet Current', body: 'The vessel carries sealed research instruments. It also has no declared owner and a contract reference that should not exist.' },
  };

  document.querySelectorAll('[data-route-option]').forEach(button => {
    button.addEventListener('click', () => {
      state.route = button.dataset.routeOption;
      signal('route inspection', state.route);
      document.querySelectorAll('[data-route-option]').forEach(option =>
        option.classList.toggle('selected', option === button));
      const result = choices[state.route];
      document.querySelector('#route-result').classList.remove('hidden');
      document.querySelector('#route-title').textContent = result.title;
      document.querySelector('#route-body').textContent = result.body;
    });
  });

  document.querySelector('#next-route')?.addEventListener('click', () => {
    if (!state.route) return alert('Assign a vessel record before continuing.');
    location.href = 'page-04.html';
  });
}

if (page === 4) {
  const results = {
    rescue: { title: 'Send rescue', body: 'You reroute the patrol vessel. The crew is saved, but the harbor log lists the decision as “inefficient trust behavior.”', inference: 'PROFILE: UNREWARDED CARE / HIGH VALUE' },
    freight: { title: 'Protect the cargo', body: 'You keep the patrol at the trade lane. Cargo arrives intact and the Harbor Authority marks a record of reliable economic obedience.', inference: 'PROFILE: CAPITAL-ALIGNED / HIGH VALUE' },
    trace: { title: 'Trace the signal', body: 'You isolate the distress source. It is an old Authority broadcast predicting exactly when you would intervene.', inference: 'PROFILE: CURIOUS / COERCION RISK' },
  };

  document.querySelectorAll('[data-cargo-option]').forEach(button => {
    button.addEventListener('click', () => {
      state.cargoChoice = button.dataset.cargoOption;
      signal('dispatch choice', state.cargoChoice);
      document.querySelectorAll('[data-cargo-option]').forEach(option =>
        option.classList.toggle('selected', option === button));
      const result = results[state.cargoChoice];
      document.querySelector('#dispatch-result').classList.remove('hidden');
      document.querySelector('#dispatch-title').textContent = result.title;
      document.querySelector('#dispatch-body').textContent = result.body;
      document.querySelector('#guild-inference').textContent = result.inference;
    });
  });

  document.querySelector('#next-dispatch')?.addEventListener('click', () => {
    if (!state.cargoChoice) return alert('Choose a dispatch response first.');
    location.href = 'page-05.html';
  });
}

if (page === 5) {
  const offers = {
    rescue: { text: 'A beacon suited to those who move toward danger.', item: 'Rescue Beacon', cost: 55 },
    freight: { text: 'A precision gauge for someone trusted to protect valuable cargo.', item: 'Cargo Gauge', cost: 45 },
    trace: { text: 'A filter that reveals repeated signals hidden beneath normal noise.', item: 'Trace Filter', cost: 70 },
  };
  const offer = offers[state.cargoChoice];
  if (offer) {
    document.querySelector('#merchant-line').textContent = offer.text;
    document.querySelector('#offer-item').textContent = `${offer.item} · ${offer.cost} credits`;
  }

  document.querySelector('#buy')?.addEventListener('click', () => {
    if (!offer) return;
    if (state.purchase) {
      document.querySelector('#purchase-status').textContent = 'Your purchase is already recorded.';
      return;
    }
    if (state.gold < offer.cost) {
      document.querySelector('#purchase-status').textContent = 'Insufficient harbor credits.';
      return;
    }
    state.gold -= offer.cost;
    state.purchase = offer.item;
    signal('purchase', offer.item);
    document.querySelector('#purchase-status').textContent =
      `${offer.item} purchased. The harbor has added the preference to your file.`;
  });

  document.querySelector('#ledger')?.addEventListener('click', () => {
    alert('LOCAL HARBOR RECORD\n\n' +
      (state.signals.map((entry, i) => `${i + 1}. ${entry.type}: ${entry.value}`).join('\n') || 'No records'));
  });
}

if (page === 6) {
  const evaluate = document.querySelector('#evaluate');
  evaluate?.addEventListener('click', () => {
    const score = state.signals.length * 18 + (state.contract ? 12 : 0) + (state.route ? 10 : 0);
    document.querySelector('#evaluation-score').textContent = `${Math.min(score, 96)}%`;
    document.querySelector('#evaluation-copy').textContent =
      'The Harbor predicts reliable repeat behavior and a high response to tailored incentives.';
  });
}

if (page === 7) {
  document.querySelectorAll('[data-formula]').forEach(button => {
    button.addEventListener('click', () => {
      document.querySelectorAll('[data-formula]').forEach(option =>
        option.classList.toggle('selected', option === button));
      signal('formula inspected', button.dataset.formula);
      document.querySelector('#formula-copy').textContent =
        `${button.dataset.formula.toUpperCase()} is weighted by previous choices, clock time and purchase response.`;
    });
  });
}

if (page === 8) {
  document.querySelector('#unlock')?.addEventListener('click', () => {
    document.querySelector('#archive-lock').textContent = 'RESTRICTED RECORDS OPEN';
    document.querySelector('#archive-copy').innerHTML =
      '<strong>AUTHORITY MEMO 41:</strong> Merchant contracts, route outcomes and clerk hesitation are sold to insurers, shippers and municipal brokers.';
  });
}

if (page === 9) {
  document.querySelectorAll('[data-offer]').forEach(button => {
    button.addEventListener('click', () => {
      document.querySelectorAll('[data-offer]').forEach(option =>
        option.classList.toggle('selected', option === button));
      state.purchase = button.dataset.offer;
      signal('final offer', state.purchase);
      document.querySelector('#offer-result').textContent =
        button.dataset.offer === 'accept'
          ? 'You accept a privileged assignment. The Authority gains control of your future decisions.'
          : 'You preserve some distance, but the Authority keeps the profile it already built.';
    });
  });
}

if (page === 10) {
  document.querySelector('#report-name').textContent = state.clerk;
  document.querySelector('#report-route').textContent = state.route || 'No route record';
  document.querySelector('#report-choice').textContent = state.cargoChoice || 'No dispatch record';
  document.querySelector('#report-signals').textContent = state.signals.length;
}

document.querySelector('#clear-data')?.addEventListener('click', () => {
  sessionStorage.removeItem(STORAGE);
  location.href = 'page-01.html';
});

refresh();
