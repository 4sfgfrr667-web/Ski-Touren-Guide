/**
 * packlist.js – Packlisten-Generator (regelbasiert)
 * ------------------------------------------------------------
 * Eine Grundausrüstung gilt für jede Skitour. Weitere Gegenstände kommen
 * durch Regeln hinzu, die sich aus den Eigenschaften der Tour und der
 * Gruppe ergeben. Jeder Zusatzgegenstand trägt einen "grund", damit der
 * Nutzer sieht, WARUM er auf der Liste steht.
 */

/** Grundausrüstung: immer dabei. */
const BASIS = [
  { id: 'lvs', name: 'LVS-Gerät (eingeschaltet, Batterie geprüft)', kategorie: 'Notfall & Sicherheit' },
  { id: 'schaufel', name: 'Lawinenschaufel', kategorie: 'Notfall & Sicherheit' },
  { id: 'sonde', name: 'Lawinensonde', kategorie: 'Notfall & Sicherheit' },
  { id: 'erstehilfe', name: 'Erste-Hilfe-Set', kategorie: 'Notfall & Sicherheit' },
  { id: 'biwaksack', name: 'Biwaksack / Rettungsdecke', kategorie: 'Notfall & Sicherheit' },
  { id: 'handy', name: 'Handy (geladen), Notruf 112', kategorie: 'Notfall & Sicherheit' },
  { id: 'ski', name: 'Tourenski mit Bindung', kategorie: 'Ausrüstung' },
  { id: 'felle', name: 'Steigfelle', kategorie: 'Ausrüstung' },
  { id: 'stoecke', name: 'Tourenstöcke', kategorie: 'Ausrüstung' },
  { id: 'schuhe', name: 'Skitourenschuhe', kategorie: 'Ausrüstung' },
  { id: 'rucksack', name: 'Tourenrucksack', kategorie: 'Ausrüstung' },
  { id: 'helm', name: 'Helm', kategorie: 'Ausrüstung' },
  { id: 'baselayer', name: 'Funktionsunterwäsche', kategorie: 'Bekleidung' },
  { id: 'isolation', name: 'Isolationsjacke', kategorie: 'Bekleidung' },
  { id: 'hardshell', name: 'Wind- und wasserdichte Jacke', kategorie: 'Bekleidung' },
  { id: 'handschuhe', name: 'Handschuhe (dünn + warm)', kategorie: 'Bekleidung' },
  { id: 'muetze', name: 'Mütze / Stirnband', kategorie: 'Bekleidung' },
  { id: 'brille', name: 'Sonnenbrille und Skibrille', kategorie: 'Bekleidung' },
  { id: 'sonnencreme', name: 'Sonnencreme und Lippenschutz', kategorie: 'Bekleidung' },
  { id: 'proviant', name: 'Proviant', kategorie: 'Verpflegung' },
  { id: 'karte', name: 'Karte / Tourenbeschreibung (offline verfügbar)', kategorie: 'Orientierung' },
];

/**
 * Zusatzregeln. Jede Regel: Bedingung (wann?) + Gegenstände + Begründung.
 * `ctx` enthält die Tour und die Gruppengröße.
 */
const REGELN = [
  {
    wenn: ({ tour }) => tour.gletscher,
    grund: 'Gletschertour',
    items: [
      { id: 'gurt', name: 'Klettergurt', kategorie: 'Hochtour' },
      { id: 'seil', name: 'Seil (pro Seilschaft)', kategorie: 'Hochtour' },
      { id: 'spaltenbergung', name: 'Spaltenbergung: Eisschraube, Prusik, Karabiner, Rolle', kategorie: 'Hochtour' },
    ],
  },
  {
    wenn: ({ tour }) => tour.gletscher || tour.maxHangneigung >= 38 || tour.technischeSchwierigkeit >= 3,
    grund: 'steile oder vergletscherte Passagen',
    items: [
      { id: 'steigeisen', name: 'Steigeisen (passend zum Schuh)', kategorie: 'Hochtour' },
      { id: 'pickel', name: 'Leichtpickel', kategorie: 'Hochtour' },
    ],
  },
  {
    wenn: ({ tour }) => tour.maxHangneigung >= 30,
    grund: `Hangneigung ab 30°`,
    items: [{ id: 'harscheisen', name: 'Harscheisen', kategorie: 'Ausrüstung' }],
  },
  {
    wenn: ({ tour }) => tour.tage > 1,
    grund: 'Hüttenübernachtung',
    items: [
      { id: 'huettenschlafsack', name: 'Hüttenschlafsack', kategorie: 'Übernachtung' },
      { id: 'wechselwaesche', name: 'Wechselwäsche, Hüttenschuhe', kategorie: 'Übernachtung' },
      { id: 'hygiene', name: 'Zahnbürste, Ohrstöpsel', kategorie: 'Übernachtung' },
      { id: 'reservierung', name: 'Hüttenreservierung, Alpenvereinsausweis', kategorie: 'Übernachtung' },
    ],
  },
  {
    wenn: ({ tour }) => tour.tage > 1 || tour.dauerStunden >= 6,
    grund: 'lange Tour, Gefahr der Dunkelheit',
    items: [{ id: 'stirnlampe', name: 'Stirnlampe', kategorie: 'Notfall & Sicherheit' }],
  },
  {
    wenn: ({ tour }) => tour.gipfelhoehe >= 3000,
    grund: 'Gipfel über 3000 m (Kälte, Wind)',
    items: [
      { id: 'daune', name: 'Zusätzliche warme Schicht (Daunen-/Kunstfaserjacke)', kategorie: 'Bekleidung' },
      { id: 'faeustlinge', name: 'Fäustlinge', kategorie: 'Bekleidung' },
    ],
  },
  {
    wenn: ({ gruppengroesse }) => gruppengroesse > 1,
    grund: 'Gruppentour',
    items: [
      { id: 'reparatur', name: 'Reparaturset (Tape, Kabelbinder, Werkzeug, Ersatz-Fellkleber)', kategorie: 'Ausrüstung' },
      { id: 'gruppenapotheke', name: 'Erweiterte Gruppenapotheke', kategorie: 'Notfall & Sicherheit' },
    ],
  },
  {
    wenn: ({ tour }) => tour.land === 'AT',
    grund: 'Tour in Österreich',
    items: [{ id: 'notruf-at', name: 'Alpinnotruf Österreich: 140 (zusätzlich zu 112)', kategorie: 'Notfall & Sicherheit' }],
  },
  {
    wenn: ({ tour }) => tour.land === 'CH',
    grund: 'Tour in der Schweiz',
    items: [{ id: 'notruf-ch', name: 'Rettungsflugwacht Schweiz (Rega): 1414 (zusätzlich zu 112)', kategorie: 'Notfall & Sicherheit' }],
  },
];

/** Trinkmenge: 0,5 l pro 2 Stunden Tour, mindestens 1 l (gerundet auf 0,5 l). */
export function drinkLiters(tour) {
  const hours = tour.tage > 1 ? 8 : tour.dauerStunden; // bei Mehrtagestouren pro Tag
  return Math.max(1, Math.ceil((hours / 2) * 0.5 * 2) / 2);
}

/**
 * Erzeugt die Packliste.
 * @returns {Array<{id, name, kategorie, grund?}>}
 */
export function generatePacklist(tour, gruppengroesse = 1) {
  const ctx = { tour, gruppengroesse };
  const list = BASIS.map((item) => ({ ...item }));
  list.push({ id: 'getraenk', name: `Warmes Getränk, mind. ${String(drinkLiters(tour)).replace('.', ',')} l`, kategorie: 'Verpflegung', grund: `ca. ${String(tour.dauerStunden).replace('.', ',')} h Tour` });

  for (const regel of REGELN) {
    if (!regel.wenn(ctx)) continue;
    for (const item of regel.items) {
      if (!list.some((x) => x.id === item.id)) list.push({ ...item, grund: regel.grund });
    }
  }
  return list;
}

export const KATEGORIEN = ['Notfall & Sicherheit', 'Ausrüstung', 'Hochtour', 'Bekleidung', 'Verpflegung', 'Orientierung', 'Übernachtung'];
