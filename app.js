setInterval (() => {
    const clockEl = document.getElementById('clock');
    if (clockEl) {
        clockEl.textContent = new Date().toLocaleTimeString();
    }
}, 1000);
const STORAGE_KEY ='hc_ship_state';
const COMMIT_DURATION_MS = 60 * 60 * 1000;
let state=JSON.parse(localStorage.getItem(STORAGE_KEY)) || {
    projects: [],
    ideas: [],
    timerRunning: true,
    timerEndAt: Date.now() + COMMIT_DURATION_MS,
    remainingWhenPausedMs:COMMIT_DURATION_MS,
    lastAlertedEndAt:null
}
function saveState() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    render();
}
document.getElementById('project-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const nameInput =  document.getElementById('proj-name');
    const programInput =document.getElementById('proj-program');
    const name = nameInput.value.trim();
    const program = programInput.value.trim() || 'Personal';
    if (!name) return;
    state.projects.unshift({ id: Date.now(), name, program });
    e.target.reset();
    saveState();
});
document.getElementById('idea-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const ideaInput = document.getElementById('idea-input');
    const text = ideaInput.value.trim();
    if (!text) return;
    state.ideas.unshift({ id: Date.now(), text });
    e.target.reset();
    saveState();
});
function promoteIdea(id) {
    const idea = state.ideas.find((i) => i.id === id);
    if (!idea) return;
    state.projects.unshift({ id: Date.now(), name: idea.text, program: 'From Backlog'});
    state.ideas =  state.ideas.filter((i) => i.id !== id);
    saveState();
}
function deleteProject(id) {
    state.projects = state.projects.filter((p) => p.id !== id);
    saveState();
}
function deleteIdea(id) {
    state.ideas = state.ideas.filter((i) => i.id !== id);
    saveState();
}
function updateNotifBadge() {
    const statusEl = document.getElementById('notif-status');
    if (!statusEl) return;
    if (!('Notification' in window)) { statusEl.textContent = 'ALERTS: UNSUPPORTED';    
    }else if (Notification.permission ==='granted'){statusEl.textContent = 'ALERTS: ON';
    }else if (Notification.permission ==='denied'){statusEl.textContent = 'ALERTS: BLOCKED';   
    }else { statusEl.textContent = 'ALERTS: OFF';}
}
async function enableNotifications() {
    if (!('Notification' in window)) return;
    if (Notification.permission === 'default') {await Notification.requestPermission();}
    updateNotifBadge();
}
function sendCommitReminder() {
    const activeProject = state.projects[0]?.name || 'your current project';
    if ('Notification' in window && Notification.permission ==='granted') {
        new Notification('HC // RemindHack: Time to commit!', {
            body: `60m check-in for "${activeProject}". Push your progress!`
        });
    }
}
function resetCommitTimer() {
    state.timerRunning = true;
    state.timerEndAt = Date.now() + COMMIT_DURATION_MS;
    state.remainingWhenPausedMs = COMMIT_DURATION_MS;
    state.lastAlertedEndAt =null;
    saveState();
}
function toggleTimer(){
    if (state.timerRunning) {
        const left =Math.max(0, state.timerEndAt - Date.now());
        state.remainingWhenPausedMs = left;
        state.timerRunning = false;
    }else {
        const startFrom = state.remainingWhenPausedMs > 0 ? state.remainingWhenPausedMs : COMMIT_DURATION_MS;
        state.timerEndAt = Date.now() + startFrom;
        state.timerRunning = true;
        state.lastAlertedEndAt = null;
    }
    saveState();
}
function formatDuration(ms) {
    const totalSec = Math.max(0, Math.ceil(ms / 1000));
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
function updateTimerUI() {
    const readoutEl = document.getElementById('timer-readout');
    const subEl = document.getElementById('timer-sub');
    const toggleBtn = document.getElementById('timer-toggle-btn');
    if (!readoutEl || !subEl || !toggleBtn) return;
    let remainingMs = state.remainingWhenPausedMs;
    if (state.timerRunning) {
        remainingMs = state.timerEndAt - Date.now();
        if(remainingMs <= 0) {
            remainingMs =0;
            readoutEl.classList.add('timer-readout--alert');
            subEl.textContent = '60M REACHED - COMMIT YOUR CODE NOW';
            if (state.lastAlertedEndAt !== state.timerEndAt) {
                state.lastAlertedEndAt = state.timerEndAt;
                localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
                sendCommitReminder();
            }
        }else{
            readoutEl.classList.remove('timer-readout--alert');
            subEl.textContent ='Countdown active until next commit check';
        }
        toggleBtn.textContent ='PAUSE';
    }else {
        readoutEl.classList.remove('timer-readout--alert');
        subEl.textContent ="Timer paused";
        toggleBtn.textContent = 'RESUME';
    }
    readoutEl.textContent = formatDuration(remainingMs);
}
function createButton(label, className, onClick) {
    const btn = document.createElement('button');
    btn.textContent = label;
    if (className) btn.className = className;
    btn.type ='button';
    btn.addEventListener('click', onClick);
    return btn;
}
function render() {
    const projList = document.getElementById('project-list');
    const ideaList = document.getElementById('idea-list');
    const countEl = document.getElementById('project-count');
    countEl.textContent = `${state.projects.length} active`;
    projList.replaceChildren();
    ideaList.replaceChildren();
    if (!state.projects.length) {
        const empty = document.createElement('div');
        empty.className = 'item-meta';
        empty.textContent = 'No active projects. Pick an idea or start one above.';
        projList.appendChild(empty);
    }else {
        state.projects.forEach((p) => {
            const row = document.createElement('div');
            row.className = 'item';
            const info = document.createElement('div');
            const title = document.createElement('div');
            title.className = "item-title";
            title.textContent = p.name;
            const meta = document.createElement("div");
            meta.className = 'item-meta';
            meta.textContent = `TARGET: ${p.program}`;
            info.append(title, meta);
            const doneBtn = createButton('SHIP / DONE', 'secondary', () => deleteProject(p.id));
            row.append(info, doneBtn);
            projList.appendChild(row);
        });
    }
    if (!state.ideas.length) {
        const empty =document.createElement('div');
        empty.className ='item-meta';
        empty.textContent = 'Scratchpad empty.';
        ideaList.appendChild(empty);
    }else{
        state.ideas.forEach((i) => {
            const row =document.createElement('div');
            row.className = 'item';
            const title =document.createElement('div');
            title.className = "item-title item-title--idea";
            title.textContent = i.text;
            const actions = document.createElement('div');
            actions.className = 'item-actions';
            const buildBtn = createButton('BUILD ->', '', () => promoteIdea(i.id));
            const delBtn =createButton('X', 'secondary', () => deleteIdea(i.id));
            actions.append(buildBtn, delBtn);
            row.append(title, actions);
            ideaList.appendChild(row);
        });
    }
}
document.addEventListener('keydown', (e) => {
    if(e.key.toLowerCase() === 'n' && document.activeElement.tagName !== 'INPUT') {
        e.preventDefault();
        document.getElementById('idea-input').focus();
    }
});

document.getElementById('commit-reset-btn').addEventListener('click', resetCommitTimer);
document.getElementById('timer-toggle-btn').addEventListener('click', toggleTimer);
document.getElementById('enable-notif-btn').addEventListener('click', enableNotifications);
setInterval(updateTimerUI, 1000);
render();
updateTimerUI();
updateNotifBadge();