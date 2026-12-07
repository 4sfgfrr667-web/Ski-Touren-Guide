/**
 * packlist.js (Oberfläche) – Packlisten-Generator
 * ------------------------------------------------------------
 * Erzeugt mit logic/packlist.js eine Liste für die gewählte Tour und
 * speichert abgehakte Gegenstände pro Tour im Browser.
 */

import { icon, esc, COUNTRY } from './components.js';
import { getAllTours, getTourById } from '../data/tourRepository.js';
import { getSearch, getPackChecks, setPackChecks, getFavorites } from '../store/preferences.js';
import { generatePacklist, KATEGORIEN } from '../logic/packlist.js';
import { navigate } from '../router.js';

function tourOptions(selectedId) {
  const favs = getFavorites();
  const tours = [...getAllTours()].sort((a, b) => (favs.includes(b.id) - favs.includes(a.id)) || a.name.localeCompare(b.name, 'de'));
  return tours.map((t) => `<option value="${t.id}" ${t.id === selectedId ? 'selected' : ''}>${favs.includes(t.id) ? '♥ ' : ''}${esc(t.name)} (${COUNTRY[t.land]})</option>`).join('');
}

export function renderPacklist(container, params) {
  const tour = params.id ? getTourById(params.id) : null;

  if (!tour) {
    container.innerHTML = `
    <div class="page" style="max-width:680px">
      <div class="eyebrow">Ausrüstung</div>
      <h1>Packlisten-Generator</h1>
      <p class="muted">Wähle eine Tour. Die Liste passt sich an Gletscher, Steilheit, Dauer, Höhe und Gruppengröße an.</p>
      <label class="visually-hidden" for="pack-tour">Tour wählen</label>
      <select class="input" id="pack-tour"><option value="">Tour wählen …</option>${tourOptions(null)}</select>
    </div>`;
    container.querySelector('#pack-tour').addEventListener('change', (e) => e.target.value && navigate(`/packliste/${e.target.value}`));
    return;
  }

  const gruppe = getSearch().gruppengroesse || 1;
  const items = generatePacklist(tour, gruppe);
  const checked = new Set(getPackChecks(tour.id));

  const sections = KATEGORIEN.map((kat) => {
    const inKat = items.filter((i) => i.kategorie === kat);
    if (!inKat.length) return '';
    return `<section class="card card-pad section" style="margin-top:14px">
      <h3>${esc(kat)}</h3>
      <ul class="check-list">${inKat.map((i) => `<li><label>
        <input type="checkbox" data-item="${i.id}" ${checked.has(i.id) ? 'checked' : ''}>
        <span>${esc(i.name)}${i.grund ? `<span class="why">wegen: ${esc(i.grund)}</span>` : ''}</span>
      </label></li>`).join('')}</ul></section>`;
  }).join('');

  container.innerHTML = `
  <div class="page" style="max-width:680px">
    <a class="back-link" href="#/tour/${tour.id}">${icon('back')} Zur Tour</a>
    <div class="eyebrow">Packliste</div>
    <h1 style="margin-bottom:6px">${esc(tour.name)}</h1>
    <label class="visually-hidden" for="pack-tour">Andere Tour wählen</label>
    <select class="input" id="pack-tour" style="margin:6px 0 14px">${tourOptions(tour.id)}</select>
    <div class="card card-pad" style="display:flex;align-items:center;gap:14px">
      ${icon('backpack')}
      <div style="flex:1"><strong id="pack-count"></strong>
        <div class="bar"><span id="pack-bar" style="width:0"></span></div></div>
      <button class="btn btn-ghost" id="pack-reset" style="padding:8px 14px">Zurücksetzen</button>
    </div>
    <p class="source-line">Für Gruppengröße ${gruppe} (aus deiner letzten Suche). Orange markierte Gegenstände wurden wegen einer Tour-Eigenschaft ergänzt.</p>
    ${sections}
    <p class="footer-note">Die Liste ist eine Gedächtnisstütze und ersetzt nicht die Planung nach aktuellen Bedingungen.</p>
  </div>`;

  const updateCount = () => {
    const done = container.querySelectorAll('[data-item]:checked').length;
    container.querySelector('#pack-count').textContent = `${done} von ${items.length} gepackt`;
    container.querySelector('#pack-bar').style.width = `${(done / items.length) * 100}%`;
  };
  updateCount();

  container.querySelectorAll('[data-item]').forEach((box) => box.addEventListener('change', () => {
    setPackChecks(tour.id, [...container.querySelectorAll('[data-item]:checked')].map((b) => b.dataset.item));
    updateCount();
  }));
  container.querySelector('#pack-reset').addEventListener('click', () => {
    setPackChecks(tour.id, []);
    renderPacklist(container, params);
  });
  container.querySelector('#pack-tour').addEventListener('change', (e) => navigate(`/packliste/${e.target.value}`));
}
