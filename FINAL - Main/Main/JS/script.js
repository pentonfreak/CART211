const STORAGE_KEY = 'archive-state';
const PAGE_PATHS = {
    1: 'index.html',
    2: 'page-02.html',
    3: 'page-03.html',
    4: 'page-04.html',
};
const APPLICANTS = ['aldric', 'elara', 'raven'];
const defaults = {
    hero: 'Clerk 071',
    role: 'Junior Clerk',
    gold: 150,
    badgeReceived: false,
    contract: '',
    applicants: { aldric: '', elara: '', raven: '' },
    inspected: { aldric: false, elara: false, raven: false },
    quest: '',
    signals: [],
};

function loadState() {
    try {
        const saved = JSON.parse(sessionStorage.getItem(STORAGE_KEY) || '{}');
        const savedApplicants = saved.applicants && typeof saved.applicants === 'object'
            ? saved.applicants
            : {};
        const savedInspections = saved.inspected && typeof saved.inspected === 'object'
            ? saved.inspected
            : {};

        return {
            ...defaults,
            badgeReceived: saved.badgeReceived === true,
            contract: ['sign', 'question'].includes(saved.contract) ? saved.contract : '',
            applicants: Object.fromEntries(APPLICANTS.map((name) => [
                name,
                ['approve', 'reject'].includes(savedApplicants[name]) ? savedApplicants[name] : '',
            ])),
            inspected: Object.fromEntries(APPLICANTS.map((name) => [
                name,
                savedInspections[name] === true,
            ])),
            quest: APPLICANTS.includes(saved.quest) ? saved.quest : '',
            signals: Array.isArray(saved.signals)
                ? saved.signals.filter((signal) => typeof signal === 'string')
                : [],
        };
    } catch (error) {
        console.warn('Could not read the Guild record from session storage.', error);
        return {
            ...defaults,
            applicants: { ...defaults.applicants },
            inspected: { ...defaults.inspected },
        };
    }
}

let state = loadState();

function recordSignal(signal) {
    if (!state.signals.includes(signal)) {
        state.signals.push(signal);
    }
}

function save() {
    try {
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (error) {
        console.error('Could not save the Guild record to session storage.', error);
    }
    refresh();
}

function allApplicantsReviewed() {
    return APPLICANTS.every((name) => state.applicants[name] !== '');
}

function canAccessPage(page) {
    if (page === 1) {
        return true;
    }
    if (page === 2) {
        return state.badgeReceived;
    }
    if (page === 3) {
        return state.contract !== '';
    }
    if (page === 4) {
        return allApplicantsReviewed();
    }
    return false;
}

function highestAvailablePage() {
    for (let page = 4; page > 1; page -= 1) {
        if (canAccessPage(page)) {
            return page;
        }
    }
    return 1;
}

function goToPage(page) {
    if (!canAccessPage(page)) {
        return;
    }
    window.location.href = PAGE_PATHS[page];
}

function textFor(selector, value) {
    document.querySelectorAll(selector).forEach((element) => {
        element.textContent = value;
    });
}

function refresh() {
    textFor('[data-hero]', state.hero);
    textFor('[data-role]', state.role);
    textFor('[data-gold]', String(state.gold));
    textFor('[data-signals]', String(state.signals.length));

    const currentPage = Number(document.body.dataset.page);
    const reviewedCount = APPLICANTS.filter((name) => state.applicants[name] !== '').length;
    const approvedCount = APPLICANTS.filter((name) => state.applicants[name] === 'approve').length;
    textFor('[data-reviewed-count]', `${reviewedCount} / ${APPLICANTS.length}`);
    textFor('[data-approved-count]', `${approvedCount} / ${APPLICANTS.length}`);

    document.querySelectorAll('.side-nav [data-chapter]').forEach((link) => {
        const page = Number(link.dataset.chapter);
        const available = canAccessPage(page);
        link.classList.toggle('locked', !available);
        link.setAttribute('aria-disabled', String(!available));
        if (page === currentPage) {
            link.setAttribute('aria-current', 'page');
        } else {
            link.removeAttribute('aria-current');
        }
    });

    document.querySelectorAll('[data-chapter-status]').forEach((status) => {
        const page = Number(status.dataset.chapterStatus);
        const completed = page === 1
            ? state.badgeReceived
            : page === 2
                ? state.contract !== ''
                : page === 3
                    ? allApplicantsReviewed()
                    : state.quest !== '';
        status.textContent = page === currentPage
            ? 'Current'
            : completed
                ? 'Filed'
                : canAccessPage(page)
                    ? 'Available'
                    : 'Locked';
    });

    let recordStatus;
    if (currentPage === 1) {
        recordStatus = state.badgeReceived ? 'Badge received' : 'Awaiting badge';
    } else if (currentPage === 2) {
        recordStatus = state.contract === '' ? 'Awaiting signature' : 'Contract filed';
    } else if (currentPage === 3) {
        recordStatus = `${reviewedCount} of ${APPLICANTS.length} applications reviewed`;
    } else if (state.quest !== '') {
        recordStatus = `Quest assigned to ${state.quest[0].toUpperCase()}${state.quest.slice(1)}`;
    } else if (approvedCount === 0) {
        recordStatus = 'No approved adventurers';
    } else {
        recordStatus = `${approvedCount} eligible; assignment pending`;
    }
    textFor('[data-record-status]', recordStatus);

    const badgeButton = document.querySelector('[data-badge-choice]');
    if (badgeButton) {
        badgeButton.disabled = state.badgeReceived;
        badgeButton.classList.toggle('selected', state.badgeReceived);
        document.querySelector('[data-badge-outcome]').hidden = !state.badgeReceived;
        document.querySelector('[data-next]').disabled = !state.badgeReceived;
    }

    const contractButtons = document.querySelectorAll('[data-contract-choice]');
    if (contractButtons.length > 0) {
        contractButtons.forEach((button) => {
            const selected = state.contract === button.dataset.contractChoice;
            button.disabled = state.contract !== '';
            button.classList.toggle('selected', selected);
        });

        const outcome = document.querySelector('[data-contract-outcome]');
        outcome.hidden = state.contract === '';
        if (state.contract !== '') {
            outcome.querySelector('p').textContent = document.querySelector(
                `[data-contract-result="${state.contract}"]`,
            ).textContent.trim();
        }
        document.querySelector('[data-next]').disabled = state.contract === '';
    }

    const applicantSections = document.querySelectorAll('[data-applicant]');
    if (applicantSections.length > 0) {
        applicantSections.forEach((section) => {
            const name = section.dataset.applicant;
            const decision = state.applicants[name];
            const inspection = section.querySelector('[data-inspection]');
            const outcome = section.querySelector('[data-applicant-outcome]');

            inspection.hidden = !state.inspected[name];
            section.querySelectorAll('[data-applicant-action]').forEach((button) => {
                const [buttonApplicant, action] = button.dataset.applicantAction.split(':');
                const selected = buttonApplicant === name && decision === action;
                button.disabled = decision !== '';
                button.classList.toggle('selected', selected);
            });

            const status = section.querySelector('[data-applicant-status]');
            if (decision === 'approve') {
                status.textContent = 'Application approved';
            } else if (decision === 'reject') {
                status.textContent = 'Application rejected';
            } else if (state.inspected[name]) {
                status.textContent = 'Records inspected — decision pending';
            } else {
                status.textContent = 'Decision pending';
            }

            outcome.hidden = decision === '';
            if (decision !== '') {
                outcome.querySelector('p').textContent = section.querySelector(
                    `[data-applicant-result="${name}:${decision}"]`,
                ).textContent.trim();
            }
        });
        document.querySelector('[data-next]').disabled = !allApplicantsReviewed();
    }

    const questButtons = document.querySelectorAll('[data-quest-assignment]');
    if (questButtons.length > 0) {
        const eligible = APPLICANTS.filter((name) => state.applicants[name] === 'approve');
        questButtons.forEach((button) => {
            const name = button.dataset.questAssignment;
            button.disabled = !eligible.includes(name) || state.quest !== '';
            button.classList.toggle('selected', state.quest === name);
        });

        document.querySelector('[data-no-eligible]').hidden =
            eligible.length > 0 || state.quest !== '';
        const outcome = document.querySelector('[data-quest-outcome]');
        outcome.hidden = state.quest === '';
        if (state.quest !== '') {
            outcome.querySelector('p').textContent = document.querySelector(
                `[data-quest-result="${state.quest}"]`,
            ).textContent.trim();
        }
    }
}

const page = Number(document.body.dataset.page);
if (!canAccessPage(page)) {
    window.location.replace(PAGE_PATHS[highestAvailablePage()]);
} else {
    refresh();
}

document.querySelectorAll('.side-nav [data-chapter]').forEach((link) => {
    link.addEventListener('click', (event) => {
        const targetPage = Number(link.dataset.chapter);
        if (!canAccessPage(targetPage)) {
            event.preventDefault();
            return;
        }
        event.preventDefault();
        goToPage(targetPage);
    });
});

const chapterMenuButton = document.querySelector('#mobile-menu');
const chapterNavigation = document.querySelector('#chapter-select');

if (chapterMenuButton && chapterNavigation) {
    function setChapterNavigationOpen(isOpen) {
        chapterNavigation.hidden = !isOpen;
        chapterMenuButton.setAttribute('aria-expanded', String(isOpen));
        chapterMenuButton.setAttribute(
            'aria-label',
            isOpen ? 'Close chapter navigation' : 'Open chapter navigation',
        );
    }

    chapterMenuButton.addEventListener('click', () => {
        setChapterNavigationOpen(chapterNavigation.hidden);
    });

    document.addEventListener('click', (event) => {
        if (
            !chapterNavigation.hidden
            && !chapterNavigation.contains(event.target)
            && !chapterMenuButton.contains(event.target)
        ) {
            setChapterNavigationOpen(false);
        }
    });

    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && !chapterNavigation.hidden) {
            setChapterNavigationOpen(false);
            chapterMenuButton.focus();
        }
    });
}

document.querySelector('[data-badge-choice]')?.addEventListener('click', () => {
    state.badgeReceived = true;
    recordSignal('badge-received');
    save();
});

document.querySelectorAll('[data-contract-choice]').forEach((button) => {
    button.addEventListener('click', () => {
        if (state.contract !== '') {
            return;
        }
        state.contract = button.dataset.contractChoice;
        recordSignal(`contract-${state.contract}`);
        save();
    });
});

document.querySelectorAll('[data-applicant-action]').forEach((button) => {
    button.addEventListener('click', () => {
        const [name, action] = button.dataset.applicantAction.split(':');
        if (state.applicants[name] !== '') {
            return;
        }

        if (action === 'inspect') {
            state.inspected[name] = true;
            recordSignal(`${name}-records-inspected`);
        } else {
            state.applicants[name] = action;
            recordSignal(`${name}-${action}`);
        }
        save();
    });
});

document.querySelectorAll('[data-quest-assignment]').forEach((button) => {
    button.addEventListener('click', () => {
        const name = button.dataset.questAssignment;
        if (state.applicants[name] !== 'approve' || state.quest !== '') {
            return;
        }
        state.quest = name;
        recordSignal(`quest-assigned-${name}`);
        save();
    });
});

document.querySelectorAll('[data-next]').forEach((button) => {
    button.addEventListener('click', () => {
        if (button.disabled) {
            return;
        }
        const targetPage = Object.keys(PAGE_PATHS).find(
            (number) => PAGE_PATHS[number] === button.dataset.next,
        );
        if (targetPage) {
            goToPage(Number(targetPage));
        }
    });
});

document.querySelectorAll('[data-previous]').forEach((button) => {
    button.addEventListener('click', () => {
        const targetPage = Object.keys(PAGE_PATHS).find(
            (number) => PAGE_PATHS[number] === button.dataset.previous,
        );
        if (targetPage) {
            goToPage(Number(targetPage));
        }
    });
});

document.querySelector('[data-reset]')?.addEventListener('click', () => {
    if (!confirm('Erase this Guild record and begin again?')) {
        return;
    }
    state = {
        ...defaults,
        applicants: { ...defaults.applicants },
        inspected: { ...defaults.inspected },
        signals: [],
    };
    save();
    window.location.href = PAGE_PATHS[1];
});
