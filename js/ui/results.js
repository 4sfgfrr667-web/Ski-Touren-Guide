/**
 * results.js – Ergebnisseite
 * ------------------------------------------------------------
 * Führt die Suche aus (logic/search.js) und zeigt die passenden Touren
 * als Tourenkarten. Oben kann umsortiert werden. Unten stehen die
 * ausgeschlossenen Touren mit ihren Gründen (Transparenz).
 */

import { icon, esc, tourCard, bindFavButtons, COUNTRY } from './components.js';
import { getSearch, hasSearch } from '../store/preferences.js';
import { getAllTours, getStartorte } from '../data/tourRepository.js';
import { runSearch } from '../logic/search.js';
import { SORTERS } from '../logic/matching.js';
import { effectiveSkill } from '../logic/filter.js';
import { askRecommendation, getWish, rememberWish, isAiAvailable } from '../services/ai.js';

let currentSort = 'match';
let rec = { key: '', status: 'idle', data: null, message: '' }; // Zustand der KI-Empfehlung
const SKILL_TEXT = { 1: 'Einsteiger', 2: 'Fortgeschritten', 3: 'Erfahren', 4: 'Experte' };

export function renderResults(container) {
  if (!hasSearch()) {
    container.innerHTML = `<div class="page empty">${icon('compass')}
      <h2>Noch keine Suche</h2><p>Beantworte ein paar Fragen und wir finden passende Touren.</p>
      <a class="btn btn-primary" href="#/finder/1">Tourenfinder starten</a></div>`;
    return;
  }
  draw(container);
}

function draw(container) {
  const prefs = getSearch();
  const { start, results, excluded } = runSearch(getAllTours(), prefs, getStartorte(), currentSort);

  const summary = [
    start ? `ab ${esc(start.name)}` : 'ohne Startort',
    `max. ${prefs.maxAnfahrtMin} min Anfahrt`,
    `Können: ${SKILL_TEXT[effectiveSkill(prefs)]}`,
    `≤ ${prefs.maxHoehenmeter} Hm`,
    prefs.laender.map((l) => COUNTRY[l]).join(', '),
  ].map((t) => `<span class="chip">${t}</span>`).join('');

  const sortButtons = Object.entries(SORTERS)
    .map(([key, s]) => `<button class="seg ${key === currentSort ? 'active' : ''}" data-sort="${key}">${s.label}</button>`).join('');

  const cards = results.length
    ? `<div class="grid cols-2 cols-3 stagger">${results.map((r) => tourCard(r.tour, { score: r.match.total, travelMin: r.travelMin })).join('')}</div>`
    : `<div class="card empty">${icon('mountain')}<h3>Keine passende Tour</h3>
        <p>Versuche, die Anfahrt, die Höhenmeter oder die Länderauswahl zu erweitern.</p>
        <a class="btn btn-dark" href="#/finder/1">Angaben ändern</a></div>`;

  const excludedHtml = excluded.length ? `
    <details class="excluded">
      <summary>${excluded.length} Tour(en) ausgeschlossen. Warum?</summary>
      <ul>${excluded.map((e) => `<li><strong>${esc(e.tour.name)}</strong>: ${e.gruende.map(esc).join('; ')}</li>`).join('')}</ul>
    </details>` : '';

  container.innerHTML = `
  <div class="page">
    <div class="results-head">
      <div>
        <div class="eyebrow">Deine Ergebnisse</div>
        <h1 style="margin-bottom:6px">${results.length} passende Tour${results.length === 1 ? '' : 'en'}</h1>
        <div class="chips">${summary}</div>
      </div>
      <div class="toolbar" role="group" aria-label="Sortierung">${sortButtons}</div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <a class="btn btn-ghost" href="#/finder/1" style="padding:9px 16px">${icon('compass')} Angaben ändern</a>
      </div>
    </div>
    <div class="notice" style="margin-bottom:18px">${icon('info')}
      <div><strong>Datenherkunft.</strong> Alle Touren stammen aus offenen Routendaten (swisstopo/SAC, ÖAV, AVS, DAV), Höhenwerte, Steilheit und Dauer sind berechnet. Anfahrtszeiten sind aus der Luftlinie geschätzt (simuliert).
      Prüfe vor jeder Tour den aktuellen <a href="#/bedingungen">Lawinenlagebericht</a>.</div>
    </div>
    ${results.length && isAiAvailable() ? '<section class="ai-box" id="rec-box" aria-labelledby="rec-title"></section>' : ''}
    ${cards}
    ${excludedHtml}
  </div>`;

  container.querySelectorAll('[data-sort]').forEach((btn) => {
    btn.addEventListener('click', () => {
      currentSort = btn.dataset.sort;
      draw(container);
    });
  });
  bindFavButtons(container);
  if (results.length && isAiAvailable()) drawRecommendation(container, prefs, start, results);
}

/** Beste fünf Touren nach Bewertung: nur aus diesen darf die KI auswählen. */
function topCandidates(results) {
  return [...results].sort((a, b) => b.match.total - a.match.total).slice(0, 5);
}

function profileText(prefs, start) {
  const parts = [
    `Können (schwächstes Mitglied): ${SKILL_TEXT[effectiveSkill(prefs)]}`,
    `bis ${prefs.maxHoehenmeter} Hm`,
    prefs.mehrtaegig ? 'mehrtägig gewünscht' : `ca. ${prefs.zeitStunden} h Zeit`,
    `bis ${prefs.maxHangneigung}° Neigung`,
    `Gruppe: ${prefs.gruppengroesse} Person(en)`,
    start ? `Anfahrt max. ${prefs.maxAnfahrtMin} min ab ${start.name}` : '',
    `Länder: ${prefs.laender.join(', ')}`,
  ];
  return parts.filter(Boolean).join('; ');
}

/** KI-Empfehlung: Auswahl und Begründung aus den regelbasiert passenden Touren. */
function drawRecommendation(container, prefs, start, results) {
  const box = container.querySelector('#rec-box');
  if (!box) return;
  const cands = topCandidates(results);
  const wish = getWish();
  const key = JSON.stringify([cands.map((c) => c.tour.id), wish]);
  if (rec.key !== key) rec = { key, status: 'idle', data: null, message: '' };

  const byId = new Map(cands.map((c) => [c.tour.id, c]));
  let body;
  if (rec.status === 'loading') {
    body = '<p class="muted" role="status">Die KI vergleicht deine besten Touren …</p>';
  } else if (rec.status === 'done') {
    const items = rec.data.auswahl.map((a, i) => {
      const c = byId.get(a.id);
      return `<li class="ai-pick"><a href="#/tour/${encodeURIComponent(a.id)}"><strong>${i + 1}. ${esc(c.tour.name)}</strong></a>
        <span class="chip">${Math.round(c.match.total)} %</span><div>${esc(a.begruendung)}</div></li>`;
    }).join('');
    body = `<ol class="ai-picks">${items}</ol>${rec.data.fazit ? `<p>${esc(rec.data.fazit)}</p>` : ''}
      <p class="hint">Von der KI formuliert. Sie wählt nur aus den ${cands.length} bestbewerteten, regelbasiert zulässigen Touren. Lawinenlage und Verhältnisse prüfst du selbst.</p>`;
  } else {
    body = `${rec.status === 'error' ? `<div class="ai-result ai-error" role="status">${esc(rec.message)}</div>` : ''}
      <p class="muted">${wish ? `Aus deinem Wunsch („${esc(wish.slice(0, 120))}“) und den Regeln wählt die KI die besten Touren aus. <button type="button" class="linklike" id="rec-clear-wish">Wunsch entfernen</button>` : 'Die KI wählt aus deinen besten Touren die passendsten aus und begründet das.'}</p>
      <button type="button" class="btn btn-dark" id="rec-go">${rec.status === 'error' ? 'Noch einmal versuchen' : 'KI-Empfehlung anzeigen'}</button>`;
  }
  box.innerHTML = `<h2 id="rec-title" class="ai-title">KI-Empfehlung <span class="badge">Beta</span></h2>${body}`;

  const clear = box.querySelector('#rec-clear-wish');
  if (clear) clear.addEventListener('click', () => {
    rememberWish('');
    drawRecommendation(container, prefs, start, results);
  });

  const go = box.querySelector('#rec-go');
  if (go) go.addEventListener('click', async () => {
    const myKey = key;
    rec = { key, status: 'loading', data: null, message: '' };
    drawRecommendation(container, prefs, start, results);
    try {
      const data = await askRecommendation({
        wunsch: wish, profil: profileText(prefs, start),
        kandidaten: cands.map((c) => ({ id: c.tour.id, punkte: c.match.total })),
      });
      if (rec.key !== myKey) return; // Nutzer hat inzwischen etwas anderes gewählt
      rec = data.auswahl.length
        ? { key, status: 'done', data, message: '' }
        : { key, status: 'error', data: null, message: data.fazit || 'Die KI konnte keine passende Tour auswählen.' };
    } catch (err) {
      if (rec.key !== myKey) return;
      rec = { key, status: 'error', data: null, message: err.message };
    }
    if (container.querySelector('#rec-box')) drawRecommendation(container, prefs, start, results);
  });
}
