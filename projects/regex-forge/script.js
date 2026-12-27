const storageKey = 'regex-forge-state-v1';
const themeKey = 'regex-forge-theme-v1';

const dom = {
    themeToggle: document.getElementById('theme-toggle'),
    copyRegexBtn: document.getElementById('copy-regex-btn'),
    shareBtn: document.getElementById('share-btn'),
    saveRegexBtn: document.getElementById('save-regex-btn'),
    clearBtn: document.getElementById('clear-btn'),
    statusPill: document.getElementById('status-pill'),
    regexInput: document.getElementById('regex-input'),
    testText: document.getElementById('test-text'),
    highlightLayer: document.getElementById('highlight-layer'),
    replacementInput: document.getElementById('replacement-input'),
    resultText: document.getElementById('result-text'),
    copyReplacementBtn: document.getElementById('copy-replacement-btn'),
    copyShareBtn: document.getElementById('copy-share-btn'),
    shareUrl: document.getElementById('share-url'),
    flagsDisplay: document.getElementById('flags-display'),
    languageNote: document.getElementById('language-note'),
    errorBanner: document.getElementById('error-banner'),
    matchList: document.getElementById('match-list'),
    explanationList: document.getElementById('explanation-list'),
    savedList: document.getElementById('saved-list'),
    cheatSheet: document.getElementById('cheat-sheet'),
    testCasesList: document.getElementById('test-cases-list'),
    addCaseBtn: document.getElementById('add-case-btn'),
    matchCount: document.getElementById('match-count'),
    performanceMs: document.getElementById('performance-ms'),
    performanceStatus: document.getElementById('performance-status'),
    languageButtons: document.querySelectorAll('[data-language]'),
    flagInputs: {
        g: document.getElementById('flag-g'),
        i: document.getElementById('flag-i'),
        m: document.getElementById('flag-m'),
        s: document.getElementById('flag-s')
    },
    savedTemplate: document.getElementById('saved-item-template'),
    caseTemplate: document.getElementById('case-item-template')
};

const state = {
    pattern: '\\b\\w+\\b',
    text: 'Find every matching word, color the hits, and keep the feedback live.',
    replacement: '[$&]',
    language: 'javascript',
    theme: 'light',
    flags: { g: true, i: false, m: false, s: false },
    saved: [],
    testCases: []
};

function newId() {
    return typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : `id-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

const storage = {
    load() {
        try {
            const raw = localStorage.getItem(storageKey);
            return raw ? JSON.parse(raw) : null;
        } catch {
            return null;
        }
    },

    save() {
        const payload = {
            pattern: state.pattern,
            text: state.text,
            replacement: state.replacement,
            language: state.language,
            theme: state.theme,
            flags: state.flags,
            saved: state.saved,
            testCases: state.testCases
        };

        localStorage.setItem(storageKey, JSON.stringify(payload));
        localStorage.setItem(themeKey, state.theme);
    },

    loadTheme() {
        return localStorage.getItem(themeKey) || 'light';
    }
};

const engine = {
    flagString() {
        return ['g', 'i', 'm', 's'].filter((flag) => state.flags[flag]).join('');
    },

    normalizePattern(pattern) {
        const notes = [];
        let output = pattern;

        if (state.language === 'python') {
            output = output.replace(/\(\?P<([A-Za-z_][\w]*)>/g, '(?<$1>');
            output = output.replace(/\\A/g, '^').replace(/\\Z/g, '$').replace(/\\z/g, '$');
            output = output.replace(/\(\?P=([A-Za-z_][\w]*)\)/g, '\\k<$1>');

            if (/\(\?x\)/.test(pattern) || /\(\?#/.test(pattern)) {
                notes.push('Verbose Python syntax is only partially simulated.');
            }
            if (/\(\?>/.test(pattern)) {
                notes.push('Atomic groups are not supported in native JavaScript regex.');
            }
        }

        if (/\(\?P<([A-Za-z_][\w]*)>/.test(pattern) && state.language === 'javascript') {
            notes.push('Use (?<name>...) for named groups in JavaScript mode.');
        }

        return { pattern: output, notes };
    },

    compile(pattern, flags) {
        const normalized = this.normalizePattern(pattern);
        const regex = new RegExp(normalized.pattern, flags);
        return { regex, normalized };
    },

    execAll(regex, text) {
        const matches = [];
        const clone = new RegExp(regex.source, regex.flags);

        if (!clone.global) {
            const match = clone.exec(text);
            if (match) matches.push(match);
            return matches;
        }

        let match;
        // Cap the list so patterns like \w? on long text cannot freeze the tab.
        const MAX_MATCHES = 2000;
        while (matches.length < MAX_MATCHES && (match = clone.exec(text)) !== null) {
            matches.push(match);
            if (match[0] === '') clone.lastIndex += 1;
        }

        return matches;
    },

    explain(pattern) {
        const tokens = [];
        let index = 0;

        const push = (token, kind, text) => tokens.push({ token, kind, text });

        while (index < pattern.length) {
            const current = pattern[index];
            const next = pattern[index + 1];
            const pair = current + (next || '');

            if (current === '\\' && next) {
                const shorthand = {
                    '\\d': 'Digit character',
                    '\\D': 'Non-digit character',
                    '\\w': 'Word character',
                    '\\W': 'Non-word character',
                    '\\s': 'Whitespace character',
                    '\\S': 'Non-whitespace character',
                    '\\b': 'Word boundary',
                    '\\B': 'Non-word boundary'
                };

                if (shorthand[pair]) {
                    push(pair, pair === '\\b' || pair === '\\B' ? 'anchor' : 'class', shorthand[pair]);
                    index += 2;
                    continue;
                }

                const pythonAnchors = {
                    '\\A': 'Start of the string in Python-style syntax',
                    '\\Z': 'End of the string in Python-style syntax',
                    '\\z': 'Absolute end of the string in Python-style syntax'
                };

                if (pythonAnchors[pair]) {
                    push(pair, 'anchor', pythonAnchors[pair]);
                    index += 2;
                    continue;
                }

                const backreference = pattern.slice(index + 1).match(/^\d+/);
                if (backreference) {
                    push(`\\${backreference[0]}`, 'group', `Backreference to group ${backreference[0]}`);
                    index += 1 + backreference[0].length;
                    continue;
                }

                const namedBackref = pattern.slice(index).match(/^\\k<([^>]+)>/);
                if (namedBackref) {
                    push(namedBackref[0], 'group', `Named backreference to ${namedBackref[1]}`);
                    index += namedBackref[0].length;
                    continue;
                }

                push(pair, 'escape', `Escaped literal ${next}`);
                index += 2;
                continue;
            }

            if (current === '[') {
                let end = index + 1;
                let escaped = false;
                while (end < pattern.length) {
                    const char = pattern[end];
                    if (!escaped && char === ']') break;
                    escaped = !escaped && char === '\\';
                    end += 1;
                }
                const token = pattern.slice(index, Math.min(end + 1, pattern.length));
                push(token, 'class', 'Character class or set');
                index = Math.min(end + 1, pattern.length);
                continue;
            }

            if (current === '(') {
                const namedGroup = pattern.slice(index).match(/^\(\?<([^>]+)>/);
                if (namedGroup) {
                    push(namedGroup[0], 'group', `Named capturing group ${namedGroup[1]}`);
                    index += namedGroup[0].length;
                    continue;
                }

                const groupTokens = {
                    '(?:': 'Non-capturing group',
                    '(?=': 'Positive lookahead',
                    '(?!': 'Negative lookahead',
                    '(?<=': 'Positive lookbehind',
                    '(?<!': 'Negative lookbehind'
                };
                const token = Object.keys(groupTokens).find((key) => pattern.startsWith(key, index));
                if (token) {
                    push(token, 'group', groupTokens[token]);
                    index += token.length;
                    continue;
                }

                push('(', 'group', 'Capturing group start');
                index += 1;
                continue;
            }

            if (current === ')') {
                push(')', 'group', 'Group end');
                index += 1;
                continue;
            }

            if (current === '{') {
                const quantifier = pattern.slice(index).match(/^\{(\d+)(,)?(\d*)?\}(\?)?/);
                if (quantifier) {
                    const [, min, comma, max, lazy] = quantifier;
                    let description = '';
                    if (!comma) description = `Exactly ${min} repetitions`;
                    else if (!max) description = `${min} or more repetitions`;
                    else description = `Between ${min} and ${max} repetitions`;
                    if (lazy) description += ' with lazy matching';
                    push(quantifier[0], 'quantifier', description);
                    index += quantifier[0].length;
                    continue;
                }
            }

            if (current === '*' || current === '+' || current === '?') {
                const token = current + (next === '?' ? '?' : '');
                const descriptions = {
                    '*': 'Zero or more repetitions',
                    '+': 'One or more repetitions',
                    '?': 'Zero or one repetition',
                    '*?': 'Zero or more repetitions, lazy',
                    '+?': 'One or more repetitions, lazy',
                    '??': 'Zero or one repetition, lazy'
                };
                push(token, 'quantifier', descriptions[token]);
                index += token.length;
                continue;
            }

            if (current === '^' || current === '$' || current === '.') {
                const descriptions = {
                    '^': 'Start of string or line',
                    '$': 'End of string or line',
                    '.': 'Any character except a line break unless dotall is enabled'
                };
                push(current, 'anchor', descriptions[current]);
                index += 1;
                continue;
            }

            if (current === '|') {
                push('|', 'group', 'Alternation: match either side');
                index += 1;
                continue;
            }

            push(current, 'literal', `Literal character ${JSON.stringify(current)}`);
            index += 1;
        }

        return tokens;
    }
};

function escapeHtml(text) {
    return String(text)
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;')
        .replaceAll("'", '&#39;');
}

function clampSourceText(text) {
    return String(text).replace(/\r\n/g, '\n');
}

function buildShareUrl() {
    const url = new URL(window.location.href);
    url.searchParams.set('pattern', state.pattern);
    url.searchParams.set('text', state.text);
    url.searchParams.set('replacement', state.replacement);
    url.searchParams.set('lang', state.language);
    url.searchParams.set('theme', state.theme);
    url.searchParams.set('flags', engine.flagString());
    return url.toString();
}

function setStatus(message, tone = 'success') {
    dom.statusPill.textContent = message;
    dom.statusPill.style.background = tone === 'error'
        ? 'var(--danger)'
        : tone === 'warn'
            ? 'var(--warning)'
            : 'var(--success)';
}

function setError(message) {
    if (!message) {
        dom.errorBanner.hidden = true;
        dom.errorBanner.textContent = '';
        return;
    }

    dom.errorBanner.hidden = false;
    dom.errorBanner.textContent = message;
}

function parseQueryState() {
    const params = new URLSearchParams(window.location.search);
    const pattern = params.get('pattern');
    const text = params.get('text');
    const replacement = params.get('replacement');
    const lang = params.get('lang');
    const theme = params.get('theme');
    const flags = params.get('flags');

    if (pattern !== null) state.pattern = pattern;
    if (text !== null) state.text = text;
    if (replacement !== null) state.replacement = replacement;
    if (lang === 'javascript' || lang === 'python') state.language = lang;
    if (theme === 'light' || theme === 'dark') state.theme = theme;
    if (flags) {
        state.flags.g = flags.includes('g');
        state.flags.i = flags.includes('i');
        state.flags.m = flags.includes('m');
        state.flags.s = flags.includes('s');
    }
}

function hydrateState() {

    const stored = storage.load();
    if (stored) {
        state.pattern = stored.pattern ?? state.pattern;
        state.text = stored.text ?? state.text;
        state.replacement = stored.replacement ?? state.replacement;
        state.language = stored.language ?? state.language;
        state.theme = stored.theme ?? state.theme;
        state.flags = { ...state.flags, ...(stored.flags ?? {}) };
        state.saved = Array.isArray(stored.saved) ? stored.saved : [];
        state.testCases = Array.isArray(stored.testCases) ? stored.testCases : [];
    }

    state.theme = storage.loadTheme() || state.theme;

    // A shared link wins over what was saved in this browser.
    parseQueryState();

    if (!state.testCases.length) {
        state.testCases = [
            { id: newId(), text: 'regex forge', expect: 'match' },
            { id: newId(), text: '12345', expect: 'not-match' }
        ];
    }
}

function syncControls() {
    dom.regexInput.value = state.pattern;
    dom.testText.value = state.text;
    dom.replacementInput.value = state.replacement;
    dom.flagInputs.g.checked = state.flags.g;
    dom.flagInputs.i.checked = state.flags.i;
    dom.flagInputs.m.checked = state.flags.m;
    dom.flagInputs.s.checked = state.flags.s;
    dom.languageButtons.forEach((button) => {
        button.classList.toggle('active', button.dataset.language === state.language);
    });
    document.body.dataset.theme = state.theme;
    dom.shareUrl.value = buildShareUrl();
}

function highlightText(text, matches) {
    if (!text) return '&nbsp;';
    if (!matches.length) return escapeHtml(text);

    let output = '';
    let cursor = 0;

    for (const match of matches) {
        output += escapeHtml(text.slice(cursor, match.index));
        output += `<span class="match-hit">${escapeHtml(match.value || '')}</span>`;
        cursor = match.index + match.value.length;
    }

    output += escapeHtml(text.slice(cursor));
    return output;
}

function renderExplanation(tokens, notes) {
    if (!tokens.length) {
        dom.explanationList.innerHTML = '<div class="empty-state">Type a pattern to see a friendly breakdown.</div>';
        return;
    }

    const tokenMarkup = tokens.map((token) => `
        <article class="explanation-item">
            <div class="explain-head">
                <span class="token-badge">${escapeHtml(token.token)}</span>
                <span class="micro-copy">${escapeHtml(token.kind)}</span>
            </div>
            <div class="explain-text">${escapeHtml(token.text)}</div>
        </article>
    `).join('');

    const noteMarkup = notes.map((note) => `
        <article class="explanation-item">
            <div class="explain-head"><span class="token-badge">Python note</span></div>
            <div class="explain-text">${escapeHtml(note)}</div>
        </article>
    `).join('');

    dom.explanationList.innerHTML = tokenMarkup + noteMarkup;
}

function renderMatches(matches, text) {
    if (!text) {
        dom.matchList.innerHTML = '<div class="empty-state">Paste some test text to inspect matches.</div>';
        return;
    }

    if (!matches.length) {
        dom.matchList.innerHTML = '<div class="empty-state">No matches found.</div>';
        return;
    }

    dom.matchList.innerHTML = matches.map((match, index) => {
        const groups = [];
        for (let groupIndex = 1; groupIndex < match.length; groupIndex += 1) {
            groups.push(`<div class="match-group"><strong>Group ${groupIndex}:</strong> ${escapeHtml(match[groupIndex] ?? '(empty)')}</div>`);
        }

        if (match.groups) {
            for (const [name, value] of Object.entries(match.groups)) {
                groups.push(`<div class="match-group"><strong>${escapeHtml(name)}:</strong> ${escapeHtml(value ?? '(empty)')}</div>`);
            }
        }

        return `
            <article class="match-item">
                <div class="match-head">
                    <span class="match-badge">Match ${index + 1}</span>
                    <span class="micro-copy">${match.index} - ${match.index + match[0].length}</span>
                </div>
                <div class="match-snippet">${escapeHtml(match[0] || '(empty match)')}</div>
                <div class="match-groups">${groups.join('')}</div>
            </article>
        `;
    }).join('');
}

function renderSavedList() {
    if (!state.saved.length) {
        dom.savedList.innerHTML = '<div class="empty-state">Save patterns to reuse them later.</div>';
        return;
    }

    dom.savedList.innerHTML = '';
    state.saved.forEach((item) => {
        const node = dom.savedTemplate.content.firstElementChild.cloneNode(true);
        const applyButton = node.querySelector('.saved-apply');
        const deleteButton = node.querySelector('.saved-delete');

        applyButton.textContent = `${item.pattern} /${item.flags}`;
        applyButton.title = item.pattern;
        applyButton.setAttribute('aria-label', `Use saved pattern ${item.pattern}`);

        applyButton.addEventListener('click', () => {
            state.pattern = item.pattern;
            state.flags = {
                g: item.flags.includes('g'),
                i: item.flags.includes('i'),
                m: item.flags.includes('m'),
                s: item.flags.includes('s')
            };
            state.language = item.language;
            syncControls();
            render();
        });

        deleteButton.addEventListener('click', () => {
            state.saved = state.saved.filter((saved) => saved.id !== item.id);
            storage.save();
            renderSavedList();
            updateShareField();
        });

        dom.savedList.appendChild(node);
    });
}

function renderTestCases(regex, text, isRegexValid) {
    dom.testCasesList.innerHTML = '';

    state.testCases.forEach((testCase) => {
        const node = dom.caseTemplate.content.firstElementChild.cloneNode(true);
        const textInput = node.querySelector('.case-text');
        const expectSelect = node.querySelector('.case-expect');
        const status = node.querySelector('.case-status');
        const removeButton = node.querySelector('.case-remove');

        textInput.value = testCase.text;
        expectSelect.value = testCase.expect;

        const updateCase = () => {
            testCase.text = textInput.value;
            testCase.expect = expectSelect.value;

            if (!isRegexValid) {
                status.textContent = 'Regex error';
                status.className = 'case-status fail';
                return;
            }

            let passed = false;
            try {
                const clone = new RegExp(regex.source, regex.flags);
                passed = engine.execAll(clone, testCase.text).length > 0;
            } catch {
                status.textContent = 'Regex error';
                status.className = 'case-status fail';
                return;
            }

            const shouldMatch = testCase.expect === 'match';
            const ok = passed === shouldMatch;
            status.textContent = ok ? 'Pass' : 'Fail';
            status.className = `case-status ${ok ? 'pass' : 'fail'}`;
        };

        textInput.addEventListener('input', updateCase);
        expectSelect.addEventListener('change', updateCase);
        removeButton.addEventListener('click', () => {
            state.testCases = state.testCases.filter((item) => item.id !== testCase.id);
            render();
        });

        updateCase();
        dom.testCasesList.appendChild(node);
    });
}

function updateShareField() {
    const url = buildShareUrl();
    dom.shareUrl.value = url;
    return url;
}

function syncScroll() {
    dom.highlightLayer.scrollTop = dom.testText.scrollTop;
    dom.highlightLayer.scrollLeft = dom.testText.scrollLeft;
}

function render() {
    const start = performance.now();
    const flags = engine.flagString();
    dom.flagsDisplay.textContent = flags || 'none';

    let regex = null;
    let notes = [];
    let matches = [];
    let replacementOutput = '';
    let isRegexValid = true;

    try {
        const compiled = engine.compile(state.pattern, flags);
        regex = compiled.regex;
        notes = compiled.normalized.notes;
        const text = clampSourceText(state.text);
        matches = engine.execAll(regex, text).map((match) => ({
            index: match.index,
            value: match[0],
            raw: match,
            groups: match.groups || null
        }));
        replacementOutput = text.replace(regex, state.replacement);
        renderExplanation(engine.explain(state.pattern), notes);
        renderMatches(matches.map((entry) => entry.raw), text);
        dom.highlightLayer.innerHTML = highlightText(text, matches);
        dom.matchCount.textContent = String(matches.length);
        dom.resultText.textContent = replacementOutput || 'Replacement output will appear here.';
        dom.performanceStatus.textContent = regex.global ? 'Global scan' : 'Single match';
        dom.performanceMs.textContent = (performance.now() - start).toFixed(2);
        dom.languageNote.textContent = state.language === 'python'
            ? 'Python-style mode simulates named groups and boundary anchors where possible.'
            : 'JavaScript mode uses native RegExp semantics.';
        setError('');
        setStatus(notes.length ? 'Python notes available' : 'Live', notes.length ? 'warn' : 'success');
    } catch (error) {
        isRegexValid = false;
        const friendly = error instanceof Error ? error.message : 'Invalid regular expression.';
        setError(`Invalid regex: ${friendly}`);
        dom.matchList.innerHTML = '<div class="empty-state">Fix the regex to see matches.</div>';
        dom.explanationList.innerHTML = '<div class="empty-state">The explanation engine updates after the regex compiles.</div>';
        dom.highlightLayer.innerHTML = escapeHtml(state.text || '');
        dom.matchCount.textContent = '0';
        dom.performanceStatus.textContent = 'Error';
        dom.performanceMs.textContent = (performance.now() - start).toFixed(2);
        dom.resultText.textContent = 'Replacement output unavailable until the regex is valid.';
        setStatus('Regex error', 'error');
    }

    const shareUrl = updateShareField();
    storage.save();
    renderSavedList();
    renderTestCases(regex || /(?:)/, clampSourceText(state.text), isRegexValid);
    syncScroll();
    if (window.location.href !== shareUrl) {
        window.history.replaceState({}, '', shareUrl);
    }
}

function addSavedPattern() {
    const existing = state.saved.some((item) => item.pattern === state.pattern && item.flags === engine.flagString() && item.language === state.language);
    if (existing) {
        setStatus('Already saved', 'warn');
        return;
    }

    state.saved.unshift({
        id: newId(),
        pattern: state.pattern,
        flags: engine.flagString(),
        language: state.language,
        createdAt: Date.now()
    });

    storage.save();
    renderSavedList();
    setStatus('Saved', 'success');
}

function clearAll() {
    state.pattern = '';
    state.text = '';
    state.replacement = '';
    state.flags = { g: true, i: false, m: false, s: false };
    state.language = 'javascript';
    syncControls();
    render();
    setStatus('Cleared', 'warn');
}

async function copyText(value, successMessage) {
    try {
        await navigator.clipboard.writeText(value);
        setStatus(successMessage || 'Copied');
    } catch {
        setStatus('Copy failed', 'error');
    }
}

function hydrateState() {
    const stored = storage.load();

    if (stored) {
        state.pattern = stored.pattern ?? state.pattern;
        state.text = stored.text ?? state.text;
        state.replacement = stored.replacement ?? state.replacement;
        state.language = stored.language ?? state.language;
        state.theme = stored.theme ?? state.theme;
        state.flags = { ...state.flags, ...(stored.flags ?? {}) };
        state.saved = Array.isArray(stored.saved) ? stored.saved : [];
        state.testCases = Array.isArray(stored.testCases) ? stored.testCases : [];
    }

    state.theme = storage.loadTheme() || state.theme;

    // A shared link wins over what was saved in this browser.
    parseQueryState();

    if (!state.testCases.length) {
        state.testCases = [
            { id: newId(), text: 'regex forge', expect: 'match' },
            { id: newId(), text: '12345', expect: 'not-match' }
        ];
    }
}

function syncControls() {
    dom.regexInput.value = state.pattern;
    dom.testText.value = state.text;
    dom.replacementInput.value = state.replacement;
    dom.flagInputs.g.checked = state.flags.g;
    dom.flagInputs.i.checked = state.flags.i;
    dom.flagInputs.m.checked = state.flags.m;
    dom.flagInputs.s.checked = state.flags.s;
    dom.languageButtons.forEach((button) => {
        button.classList.toggle('active', button.dataset.language === state.language);
    });
    document.body.dataset.theme = state.theme;
    updateShareField();
}

function registerEvents() {
    const rerenderFromControls = () => {
        state.pattern = dom.regexInput.value;
        state.text = dom.testText.value;
        state.replacement = dom.replacementInput.value;
        state.flags.g = dom.flagInputs.g.checked;
        state.flags.i = dom.flagInputs.i.checked;
        state.flags.m = dom.flagInputs.m.checked;
        state.flags.s = dom.flagInputs.s.checked;
        render();
    };

    dom.regexInput.addEventListener('input', rerenderFromControls);
    dom.testText.addEventListener('input', rerenderFromControls);
    dom.testText.addEventListener('scroll', syncScroll);
    dom.replacementInput.addEventListener('input', rerenderFromControls);
    Object.values(dom.flagInputs).forEach((input) => input.addEventListener('change', rerenderFromControls));

    dom.languageButtons.forEach((button) => {
        button.addEventListener('click', () => {
            state.language = button.dataset.language;
            syncControls();
            render();
        });
    });

    dom.themeToggle.addEventListener('click', () => {
        state.theme = state.theme === 'dark' ? 'light' : 'dark';
        syncControls();
        storage.save();
        setStatus(state.theme === 'dark' ? 'Dark mode' : 'Light mode');
    });

    dom.copyRegexBtn.addEventListener('click', () => copyText(`/${state.pattern}/${engine.flagString()}`, 'Regex copied'));
    dom.copyReplacementBtn.addEventListener('click', () => copyText(dom.resultText.textContent || '', 'Replacement copied'));
    dom.copyShareBtn.addEventListener('click', () => copyText(dom.shareUrl.value, 'Share URL copied'));
    dom.shareBtn.addEventListener('click', () => copyText(dom.shareUrl.value, 'Share URL copied'));
    dom.saveRegexBtn.addEventListener('click', addSavedPattern);
    dom.clearBtn.addEventListener('click', clearAll);
    dom.addCaseBtn.addEventListener('click', () => {
        state.testCases.push({ id: newId(), text: '', expect: 'match' });
        render();
    });

    dom.cheatSheet.addEventListener('click', (event) => {
        const button = event.target.closest('[data-pattern]');
        if (!button) return;
        state.pattern = button.dataset.pattern || '';
        state.text = button.dataset.sample || state.text;
        syncControls();
        render();
    });

    window.addEventListener('resize', syncScroll);

    document.addEventListener('keydown', (event) => {
        const isMeta = event.metaKey || event.ctrlKey;
        if (!isMeta) return;

        if (event.key.toLowerCase() === 's') {
            event.preventDefault();
            addSavedPattern();
        }

        if (event.key === 'Enter') {
            event.preventDefault();
            render();
        }

        if (event.key.toLowerCase() === 'l') {
            event.preventDefault();
            state.theme = state.theme === 'dark' ? 'light' : 'dark';
            syncControls();
            storage.save();
        }
    });
}

function boot() {
    hydrateState();
    syncControls();
    registerEvents();
    render();
    setStatus('Ready');
}

boot();
