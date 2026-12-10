/**
 * profile.js – Persönliches Profil
 * ------------------------------------------------------------
 * Das Profil speichert die eigenen Standardangaben. Sie werden
 *   - im Tourenfinder vorausgefüllt,
 *   - für die "Tour des Tages" genutzt (nur passende Touren),
 *   - können mit einem Klick als Suche gestartet werden.
 *
 * Die Formularfelder werden aus denselben Beschreibungen (STEPS) erzeugt
 * wie im Tourenfinder. So sehen beide Seiten gleich aus und es gibt
 * keinen doppelten Code.
 */

import { icon } from './components.js';
import { STEPS, fieldHtml, parseValue } from './finder.js';
import { getProfile, saveProfile, hasProfile, saveSearch, getFavorites } from '../store/preferences.js';
import { getTourById } from '../data/tourRepository.js';
import { navigate } from '../router.js';

// Profilfelder: alles außer den gruppenbezogenen Fragen (die ändern sich von Tour zu Tour)
const PROFILE_FIELDS = STEPS.filter((s) => s.title !== 'Gruppe').flatMap((s) => s.fields);

export function renderProfile(container) {
  const profile = getProfile();

  container.innerHTML = `
  <div class="page finder">
    <div class="eyebrow">Persönliches Profil</div>
    <h1>Dein Profil<img class="h-ski" src="assets/ski-weiss.png" alt="" aria-hidden="true" width="164" height="176"></h1>
    <p class="muted">Deine Standardangaben für den Tourenfinder und die Tour des Tages. Gespeichert wird nur in diesem Browser.</p>

    <div class="quick-grid" style="grid-template-columns:repeat(2,1fr)">
      <a class="card quick" href="#/merkliste">${icon('heart')}<strong>${getFavorites().filter(getTourById).length} gemerkt</strong><span>Zur Merkliste</span></a>
      <div class="card quick">${icon(hasProfile() ? 'check' : 'info')}<strong>${hasProfile() ? 'Profil gespeichert' : 'Noch kein Profil'}</strong><span>${hasProfile() ? 'wird im Finder genutzt' : 'Standardwerte aktiv'}</span></div>
    </div>

    <form id="profile-form" novalidate>
      ${PROFILE_FIELDS.map((f) => fieldHtml(f, profile)).join('')}
    </form>

    <div class="finder-nav">
      <button class="btn btn-ghost" id="profile-search">${icon('compass')} Mit Profil suchen</button>
      <button class="btn btn-primary" id="profile-save">${icon('check')} Speichern</button>
    </div>

    <section class="section card card-pad">
      <h3>Daten & Datenschutz</h3>
      <p class="muted" style="font-size:.9rem">Profil, Merkliste und Packlisten liegen ausschließlich im lokalen Speicher dieses Browsers. Es gibt keinen Server und kein Konto.</p>
      <button class="btn btn-ghost" id="profile-clear">Alle lokalen Daten löschen</button>
    </section>
  </div>`;
  fitSkiToLetter(container.querySelector('h1 .h-ski'));

  // Im Profil keine GPS-Option: ein fester Heimatort ist hier sinnvoller
  container.querySelector('option[value="gps"]')?.remove();
  container.querySelector('#gps-status')?.remove();

  const form = container.querySelector('#profile-form');
  const readForm = () => {
    const result = { ...profile };
    for (const field of PROFILE_FIELDS) {
      const inputs = [...form.querySelectorAll(`[name="${field.key}"]`)];
      if (!inputs.length) continue;
      if (field.type === 'check') result[field.key] = inputs.filter((i) => i.checked).map((i) => i.value);
      else if (field.type === 'select' || field.type === 'range') result[field.key] = parseValue(field, inputs[0].value);
      else {
        const sel = inputs.find((i) => i.checked);
        if (sel) result[field.key] = parseValue(field, sel.value);
      }
    }
    return result;
  };

  // Schieberegler-Anzeige live aktualisieren
  form.addEventListener('input', (e) => {
    const field = PROFILE_FIELDS.find((f) => f.key === e.target.name);
    if (field && field.type === 'range') e.target.nextElementSibling.textContent = field.format(Number(e.target.value));
  });

  container.querySelector('#profile-save').addEventListener('click', () => {
    saveProfile(readForm());
    const btn = container.querySelector('#profile-save');
    btn.innerHTML = `${icon('check')} Gespeichert`;
    setTimeout(() => renderProfile(container), 900);
  });

  container.querySelector('#profile-search').addEventListener('click', () => {
    const p = readForm();
    saveProfile(p);
    saveSearch({ ...p, gruppengroesse: 1, gruppeKoennen: 4 });
    navigate('/ergebnisse');
  });

  container.querySelector('#profile-clear').addEventListener('click', () => {
    if (confirm('Profil, Merkliste, letzte Suche und Packlisten in diesem Browser löschen?')) {
      localStorage.removeItem('skitouren-guide/v1');
      renderProfile(container);
    }
  });
}

/**
 * Die Ski-Zeichnung in der Überschrift soll so hoch sein wie ein "l" der Schrift
 * (Skispitze oben = Oberkante des l, Skienden unten = Grundlinie). Die Höhe wird aus der
 * tatsächlich verwendeten Schrift gemessen, damit es mit Century Gothic und mit
 * Ersatzschriften stimmt. Ohne Messung gilt der CSS-Wert (0,74 em).
 */
export function fitSkiToLetter(img) {
  if (!img || !img.parentElement) return;
  try {
    const cs = getComputedStyle(img.parentElement);
    const ctx = document.createElement('canvas').getContext('2d');
    ctx.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    const ascent = ctx.measureText('l').actualBoundingBoxAscent;
    if (Number.isFinite(ascent) && ascent > 4) img.style.height = `${ascent.toFixed(2)}px`;
  } catch { /* Messung nicht möglich: CSS-Höhe bleibt */ }
}
