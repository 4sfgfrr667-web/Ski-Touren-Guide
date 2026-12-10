/**
 * finder.js – Intelligenter Tourenfinder (Frageprozess in 5 Schritten)
 * ------------------------------------------------------------
 * Jeder Schritt ist eine kleine Formularseite. Jede Änderung wird sofort
 * gespeichert (preferences.js). Dadurch gehen keine Eingaben verloren, wenn
 * man zurückblättert oder die Seite neu lädt.
 *
 * Die Fragen sind als DATEN beschrieben (Array STEPS). Die Darstellung
 * erzeugt daraus automatisch die Formularfelder. Neue Fragen lassen sich
 * so ergänzen, ohne HTML zu schreiben.
 */

import { icon, esc } from './components.js';
import { getSearch, saveSearch } from '../store/preferences.js';
import { getStartorte } from '../data/tourRepository.js';
import { navigate } from '../router.js';
import { askAssistant, rememberWish, isAiAvailable, MAX_TEXT_LENGTH } from '../services/ai.js';

const LEVELS = [
  { value: 1, label: 'Einsteiger', hint: 'erste Touren, sicher auf Pisten' },
  { value: 2, label: 'Fortgeschritten', hint: 'mehrere Touren, sicher im Gelände' },
  { value: 3, label: 'Erfahren', hint: 'auch steile, anspruchsvolle Hänge' },
  { value: 4, label: 'Experte', hint: 'alpines Gelände, Hochtouren' },
];

/* ------------------------------------------------------------------
 * Beschreibung der fünf Schritte
 * type: 'select' | 'range' | 'radio' | 'check' (Mehrfachauswahl) | 'bool'
 * ------------------------------------------------------------------ */
export const STEPS = [
  {
    title: 'Standort & Anreise',
    icon: 'pin',
    intro: 'Von wo startest du, und wie weit willst du fahren?',
    fields: [
      { key: 'startort', type: 'select', label: 'Startort', hint: 'Grundlage für die geschätzte Anfahrtszeit.' },
      { key: 'maxAnfahrtMin', type: 'range', label: 'Maximale Anfahrt', min: 30, max: 300, step: 15, format: (v) => `${Math.floor(v / 60)} h ${String(v % 60).padStart(2, '0')} min` },
      {
        key: 'laender', type: 'check', label: 'Länder', cols: 2,
        options: [
          { value: 'AT', label: 'Österreich' }, { value: 'DE', label: 'Deutschland' },
          { value: 'CH', label: 'Schweiz' }, { value: 'IT', label: 'Italien' },
        ],
      },
    ],
  },
  {
    title: 'Persönliches Können',
    icon: 'ski',
    intro: 'Ehrliche Angaben führen zu sicheren Empfehlungen.',
    fields: [
      { key: 'koennen', type: 'radio', label: 'Technisches Können', cols: 2, options: LEVELS },
      {
        key: 'maxHangneigung', type: 'radio', label: 'Bis zu welcher Steilheit fühlst du dich sicher?', cols: 2,
        hint: 'Ab 30° beginnt typisches Lawinengelände.',
        options: [
          { value: 25, label: 'bis 25°', hint: 'flach' }, { value: 30, label: 'bis 30°', hint: 'mäßig steil' },
          { value: 35, label: 'bis 35°', hint: 'steil' }, { value: 40, label: 'bis 40°', hint: 'sehr steil' },
        ],
      },
      { key: 'gletschererfahrung', type: 'bool', label: 'Gletschererfahrung (Seil, Spaltenbergung)', yes: 'Ja, vorhanden', no: 'Nein' },
    ],
  },
  {
    title: 'Tourenpräferenzen',
    icon: 'clock',
    intro: 'Wie viel Zeit und Kraft willst du investieren?',
    fields: [
      { key: 'maxHoehenmeter', type: 'range', label: 'Höhenmeter im Aufstieg (maximal)', min: 400, max: 2500, step: 50, format: (v) => `${v} Hm` },
      {
        key: 'zeitStunden', type: 'radio', label: 'Verfügbare Zeit am Tourentag', cols: 2,
        options: [
          { value: 3, label: 'Kurz', hint: 'bis 3 h' }, { value: 5, label: 'Halber Tag+', hint: 'bis 5 h' },
          { value: 7, label: 'Ganzer Tag', hint: 'bis 7 h' }, { value: 9, label: 'Langer Tag', hint: 'bis 9 h' },
        ],
      },
      { key: 'mehrtaegig', type: 'bool', label: 'Mehrtägige Touren mit Hüttenübernachtung', yes: 'Gerne', no: 'Nur Tagestouren' },
    ],
  },
  {
    title: 'Gruppe',
    icon: 'group',
    intro: 'Eine Gruppe richtet sich immer nach dem schwächsten Mitglied.',
    fields: [
      {
        key: 'gruppengroesse', type: 'radio', label: 'Wie viele seid ihr?', cols: 2,
        options: [
          { value: 1, label: 'Allein' }, { value: 2, label: 'Zu zweit' },
          { value: 4, label: '3–4 Personen' }, { value: 6, label: '5 oder mehr' },
        ],
      },
      {
        key: 'gruppeKoennen', type: 'radio', label: 'Können des schwächsten Mitglieds', cols: 2,
        showIf: (s) => s.gruppengroesse > 1, options: LEVELS,
      },
    ],
  },
  {
    title: 'Tourencharakter',
    icon: 'mountain',
    intro: 'Zum Schluss: Wie soll sich die Tour anfühlen?',
    fields: [
      {
        key: 'abfahrt', type: 'radio', label: 'Abfahrt', cols: 2,
        options: [
          { value: 'egal', label: 'Egal' }, { value: 'offen', label: 'Offene Hänge', hint: 'weite Pulverhänge' },
          { value: 'wald', label: 'Wald', hint: 'geschützt, gut bei Wind' }, { value: 'gletscher', label: 'Gletscher', hint: 'hochalpin' },
        ],
      },
      {
        key: 'frequentierung', type: 'radio', label: 'Andrang', cols: 1,
        options: [
          { value: 'egal', label: 'Egal' },
          { value: 'ruhig', label: 'Lieber ruhig', hint: 'wenig begangene Touren bevorzugen' },
          { value: 'belebt', label: 'Gerne gespurt', hint: 'beliebte Touren mit Spur und anderen Gruppen' },
        ],
      },
    ],
  },
];

/* ------------------------------------------------------------------
 * Formularfelder als HTML
 * ------------------------------------------------------------------ */
export function fieldHtml(field, state) {
  const value = state[field.key];
  const hint = field.hint ? `<div class="hint">${esc(field.hint)}</div>` : '';
  const head = `<span class="label">${esc(field.label)}</span>${hint}`;

  if (field.type === 'select') {
    const opts = getStartorte()
      .map((s) => `<option value="${s.id}" ${s.id === value ? 'selected' : ''}>${esc(s.name)} (${s.land})</option>`).join('');
    const gpsSelected = value === 'gps' ? 'selected' : '';
    return `<div class="field">${head}
      <select class="input" name="${field.key}">
        <option value="gps" ${gpsSelected}>📍 Aktueller Standort (GPS)</option>${opts}
      </select>
      <div class="hint" id="gps-status" style="margin-top:8px">${value === 'gps' && state.startKoordinaten ? 'Standort übernommen.' : ''}</div>
    </div>`;
  }

  if (field.type === 'range') {
    return `<div class="field">${head}
      <div class="range-row">
        <input type="range" name="${field.key}" min="${field.min}" max="${field.max}" step="${field.step}" value="${value}" aria-label="${esc(field.label)}">
        <output>${field.format(value)}</output>
      </div></div>`;
  }

  const options = field.type === 'bool'
    ? [{ value: true, label: field.yes }, { value: false, label: field.no }]
    : field.options;
  const inputType = field.type === 'check' ? 'checkbox' : 'radio';
  const isChecked = (v) => (field.type === 'check' ? (value || []).includes(v) : value === v);

  const items = options.map((o, i) => {
    const id = `${field.key}-${i}`;
    return `<div class="option">
      <input type="${inputType}" id="${id}" name="${field.key}" value="${esc(o.value)}" ${isChecked(o.value) ? 'checked' : ''}>
      <label for="${id}"><strong>${esc(o.label)}</strong>${o.hint ? `<small class="muted">${esc(o.hint)}</small>` : ''}</label>
    </div>`;
  }).join('');
  const cols = field.cols ? `cols-${field.cols}` : '';
  return `<fieldset class="field" style="border:0;padding:0;margin-inline:0"><legend class="label" style="padding:0;font-weight:600;color:var(--green-900)">${esc(field.label)}</legend>${hint}
    <div class="options ${cols}">${items}</div></fieldset>`;
}

/** Wandelt den Text aus einem Formularfeld zurück in den richtigen Datentyp. */
export function parseValue(field, raw) {
  if (field.type === 'bool') return raw === 'true';
  if (field.type === 'range') return Number(raw);
  if (field.type === 'radio') return Number.isNaN(Number(raw)) ? raw : Number(raw);
  return raw;
}

/* ------------------------------------------------------------------
 * KI-Assistent (nur sichtbar, wenn in js/config.js ein Proxy eingetragen ist)
 * ------------------------------------------------------------------ */
let aiMessage = null; // letzte Rückmeldung des Assistenten (überlebt das Neuzeichnen)

const FIELD_LABELS = Object.fromEntries(STEPS.flatMap((st) => st.fields.map((f) => [f.key, f.label])));

function assistantHtml() {
  const msg = aiMessage
    ? `<div class="ai-result ${aiMessage.error ? 'ai-error' : ''}" role="status">${esc(aiMessage.text)}${aiMessage.set && aiMessage.set.length
      ? `<div class="hint">Übernommen: ${aiMessage.set.map((k) => esc(FIELD_LABELS[k] || k)).join(', ')}. Bitte prüfe die Angaben unten.</div>` : ''}</div>`
    : '';
  return `<section class="ai-box" aria-labelledby="ai-title">
    <h2 id="ai-title" class="ai-title">KI-Assistent <span class="badge">Beta</span></h2>
    <p class="muted">Beschreibe deine Wunschtour in einem Satz. Die KI füllt die Fragen vor, die Auswahl der Touren bleibt regelbasiert.</p>
    <textarea id="ai-text" class="input" rows="3" maxlength="${MAX_TEXT_LENGTH}" placeholder="z. B. Wir sind zu zweit, ich bin Anfänger, wollen eine ruhige Tour bei Innsbruck, nicht länger als 4 Stunden."></textarea>
    <button type="button" class="btn btn-dark" id="ai-submit">Fragen ausfüllen lassen</button>
    <div id="ai-status" aria-live="polite">${msg}</div>
    <div class="hint">Dein Text wird zur Verarbeitung an einen KI-Dienst (Anthropic) gesendet. Bitte keine persönlichen Daten eingeben.</div>
  </section>`;
}

function bindAssistant(container, params) {
  const button = container.querySelector('#ai-submit');
  if (!button) return;
  button.addEventListener('click', async () => {
    const text = container.querySelector('#ai-text').value;
    button.disabled = true;
    container.querySelector('#ai-status').textContent = 'Die KI liest deine Beschreibung …';
    try {
      const { eingaben, hinweis } = await askAssistant(text);
      rememberWish(text);
      const set = Object.keys(eingaben);
      saveSearch({ ...getSearch(), ...eingaben });
      aiMessage = { text: hinweis || (set.length ? 'Fertig.' : 'Ich konnte keine konkreten Angaben erkennen.'), set };
    } catch (err) {
      aiMessage = { text: err.message, error: true, set: [] };
    }
    renderFinder(container, params);
  });
}

/* ------------------------------------------------------------------
 * Seite zeichnen
 * ------------------------------------------------------------------ */
export function renderFinder(container, params) {
  const requested = Number.parseInt(params.schritt, 10); // "abc" oder "1.5" → gültiger Schritt
  const stepIndex = Math.min(Math.max(Number.isFinite(requested) ? requested : 1, 1), STEPS.length) - 1;
  const step = STEPS[stepIndex];
  const state = getSearch();
  const isLast = stepIndex === STEPS.length - 1;

  const progress = STEPS.map((_, i) => `<span class="${i < stepIndex ? 'done' : i === stepIndex ? 'current' : ''}"></span>`).join('');
  const visibleFields = step.fields.filter((f) => !f.showIf || f.showIf(state));

  container.innerHTML = `
  <div class="page finder">
    <div class="eyebrow">Tourenfinder · Schritt ${stepIndex + 1} von ${STEPS.length}</div>
    <div class="progress" aria-hidden="true">${progress}</div>
    ${stepIndex === 0
      ? `<div class="page-head"><div class="step-title">${icon(step.icon)}<h1 style="margin:0">${esc(step.title)}</h1></div>${'<img class="page-art" src="assets/art-anreise.png" alt="" aria-hidden="true" width="384" height="520">'}</div>`
      : `<div class="step-title">${icon(step.icon)}<h1 style="margin:0">${esc(step.title)}</h1></div>`}
    <p class="muted">${esc(step.intro)}</p>
    ${stepIndex === 0 && isAiAvailable() ? assistantHtml() : ''}
    <form id="finder-form" novalidate>
      ${visibleFields.map((f) => fieldHtml(f, state)).join('')}
    </form>
    <div class="finder-nav">
      ${stepIndex > 0
    ? `<a class="btn btn-ghost" href="#/finder/${stepIndex}">${icon('back')} Zurück</a>`
    : '<a class="btn btn-ghost" href="#/">Abbrechen</a>'}
      ${isLast
    ? `<a class="btn btn-primary" id="finder-submit" href="#/ergebnisse">${icon('compass')} Touren finden</a>`
    : `<a class="btn btn-dark" href="#/finder/${stepIndex + 2}">Weiter ${icon('next')}</a>`}
    </div>
  </div>`;

  const form = container.querySelector('#finder-form');
  if (stepIndex === 0) bindAssistant(container, params);

  // Jede Änderung sofort übernehmen und speichern
  form.addEventListener('input', (event) => {
    const input = event.target;
    const field = step.fields.find((f) => f.key === input.name);
    if (!field) return;
    const current = getSearch();

    if (field.type === 'check') {
      current[field.key] = [...form.querySelectorAll(`[name="${field.key}"]:checked`)].map((el) => el.value);
    } else {
      current[field.key] = parseValue(field, input.value);
    }
    if (field.type === 'range') input.nextElementSibling.textContent = field.format(current[field.key]);
    saveSearch(current);

    if (field.key === 'startort' && input.value === 'gps') requestGps(container);
    // Felder mit Bedingung (z. B. Gruppen-Können) ein-/ausblenden
    if (step.fields.some((f) => f.showIf)) renderFinder(container, params);
  });

  // Mindestens ein Land muss gewählt sein
  const submit = container.querySelector('#finder-submit');
  if (submit) {
    submit.addEventListener('click', (event) => {
      const s = getSearch();
      // Auch wer nichts geändert hat, hat damit eine Suche (mit den angezeigten Werten)
      saveSearch(s);
      if (!s.laender || s.laender.length === 0) {
        event.preventDefault();
        alert('Bitte im ersten Schritt mindestens ein Land auswählen.');
        navigate('/finder/1');
      }
    });
  }
}

/** Fragt den Browser nach der aktuellen Position (nur mit Zustimmung des Nutzers). */
function requestGps(container) {
  const status = container.querySelector('#gps-status');
  if (!('geolocation' in navigator)) {
    status.textContent = 'Dein Browser unterstützt keine Standortabfrage. Bitte einen Startort wählen.';
    return;
  }
  status.textContent = 'Standort wird ermittelt …';
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      const s = getSearch();
      s.startort = 'gps';
      s.startKoordinaten = { lat: pos.coords.latitude, lon: pos.coords.longitude };
      saveSearch(s);
      status.textContent = 'Standort übernommen (wird nur lokal gespeichert).';
    },
    () => {
      status.textContent = 'Standort nicht verfügbar. Bitte einen Startort aus der Liste wählen.';
    },
    { timeout: 10000 },
  );
}
