setInterval (() => {
    const clockEl = document.getElementById('clock');
    if (clockEl) {
        clockEl.textContent = new Date().toLocaleTimeString();
    }
}, 1000);
const STORAGE_KEY ='hc_ship_state';
let state = JSON.parse(localStorage.getItem(STORAGE_KEY)) || { projects: [], ideas:[]};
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
render();