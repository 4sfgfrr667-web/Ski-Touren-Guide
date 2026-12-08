/**
 * router.js – Seitenwechsel ohne Neuladen
 * ------------------------------------------------------------
 * Die App besteht technisch aus EINER HTML-Seite (index.html).
 * Welche "Seite" der Nutzer sieht, steht in der Adresse hinter dem
 * Rautezeichen (#), dem sogenannten "Hash":
 *
 *   #/                 → Startseite
 *   #/finder/2         → Tourenfinder, Schritt 2
 *   #/tour/glungezer   → Detailseite der Tour mit der ID "glungezer"
 *
 * Ändert sich der Hash (Klick auf einen Link, Zurück-Taste), meldet der
 * Browser das Ereignis "hashchange". Der Router sucht dann die passende
 * Seite in der Routen-Tabelle und lässt sie sich in <main id="app"> zeichnen.
 */

const routes = [];

/**
 * Registriert eine Route.
 * @param {string} pattern  z. B. "/tour/:id" – ":id" ist ein Platzhalter
 * @param {Function} view   Funktion (container, params) => void
 * @param {string} navKey   welcher Navigationspunkt hervorgehoben wird
 */
export function addRoute(pattern, view, navKey) {
  routes.push({ parts: pattern.split('/').filter(Boolean), view, navKey });
}

/** Vergleicht die aktuelle Adresse mit allen Routen und liefert Treffer + Parameter. */
export function matchRoute(hash) {
  const path = hash.replace(/^#/, '').split('?')[0];
  const decode = (part) => {
    try { return decodeURIComponent(part); } catch { return part; } // z. B. "%" allein: Text unverändert lassen
  };
  const parts = path.split('/').filter(Boolean).map(decode);

  for (const route of routes) {
    // Platzhalter mit "?" am Ende (z. B. ":schritt?") sind optional.
    const required = route.parts.filter((p) => !p.endsWith('?')).length;
    if (parts.length < required || parts.length > route.parts.length) continue;

    const params = {};
    const ok = route.parts.every((p, i) => {
      if (p.startsWith(':')) {
        if (parts[i] !== undefined) params[p.replace(/[:?]/g, '')] = parts[i];
        return true;
      }
      return p === parts[i];
    });
    if (ok) return { route, params };
  }
  return null;
}

/** Startet den Router: zeichnet die aktuelle Seite und reagiert auf Adressänderungen. */
export function startRouter(container, onNavigate, notFound) {
  async function render() {
    const match = matchRoute(location.hash || '#/');
    container.innerHTML = '';
    delete container.dataset.loadToken; // laufende Ladevorgänge der alten Seite ungültig machen
    container.classList.remove('view-enter');
    void container.offsetWidth; // erzwingt Neustart der Einblend-Animation
    container.classList.add('view-enter');

    if (!match) {
      notFound(container);
      onNavigate(null);
      return;
    }
    onNavigate(match.route.navKey);
    window.scrollTo({ top: 0 });
    await match.route.view(container, match.params);
  }

  window.addEventListener('hashchange', render);
  render();
}

/** Hilfsfunktion: zu einer Seite wechseln. */
export function navigate(path) {
  location.hash = '#' + path;
}
