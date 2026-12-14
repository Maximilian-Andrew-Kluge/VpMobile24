// VpMobile24 Card v2.6.9.5
console.info('%c VpMobile24-CARD %c v2.6.9.5 ', 'color: orange; font-weight: bold; background: black', 'color: white; font-weight: bold; background: dimgray');

// Global registry — CSP-safe, no inline onclick needed
window._vpm24 = window._vpm24 || {};

class VpMobile24Card extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this._config = {};
    this._t = null;
    this._weekOffset = 0;
    this._uid = '_vpm24_' + Math.random().toString(36).slice(2);
    window._vpm24[this._uid] = this;
    // One persistent click handler on shadowRoot — never re-added
    this._bound_click = (e) => this._handleClick(e);
    this.shadowRoot.addEventListener('click', this._bound_click);
  }

  static get _THEMES() {
    // ── VpMobile24 Next-Gen Theme-System ─────────────────────────────────
    // Jedes Theme: id, name, category, description, keywords, light-Flag und
    // eine vollständige Oberflächen-Palette. Statusfarben (Unterricht/Vtg/
    // Ausfall/Pause) sind NICHT hier — sie sind projektweit fix (siehe
    // _designTokens). Nur der Primary-Akzent ist theme-spezifisch.
    // Kein Pink/Magenta außerhalb von Dark Rose / Soft Rose.
    return {
      // ── SYSTEM THEME ─────────────────────────────────────────────────────
      ha_default: {
        name: 'HA Standard', category: 'System', light: null,
        description: 'Folgt dem aktiven Home Assistant Theme automatisch',
        keywords: 'Home Assistant · System · Automatisch',
        bg: '', card: '', surface: '', elevated: '', primary: '', primary_2: '',
        text: '', text_secondary: '', text_muted: '', border: '', shadow: '',
        ha_mode: true,
      },
      // ── DARK THEMES ──────────────────────────────────────────────────────
      navy: {
        name: 'Standard (Dunkel)', category: 'Dark', light: false,
        description: 'Modernes VpMobile24 Standard-Theme',
        keywords: 'Standard · Blau · Dunkel',
        bg: '#0B0F19', card: '#111827', surface: '#151C2B', elevated: '#1A2233',
        primary: '#4F7CFF', primary_2: '#6D8DFF',
        text: '#F8FAFC', text_secondary: '#94A3B8', text_muted: '#64748B',
        border: 'rgba(255,255,255,0.07)', shadow: '0 8px 30px rgba(0,0,0,0.18)',
      },
      graphite: {
        name: 'Anthrazit', category: 'Dark', light: false,
        description: 'Neutrales Anthrazit-Theme',
        keywords: 'Anthrazit · Grau · Minimal',
        bg: '#090A0C', card: '#121416', surface: '#191B1F', elevated: '#202328',
        primary: '#E5E7EB', primary_2: '#F3F4F6',
        text: '#F5F5F5', text_secondary: '#A1A1AA', text_muted: '#71717A',
        border: 'rgba(255,255,255,0.08)', shadow: '0 8px 30px rgba(0,0,0,0.30)',
      },
      ocean_blue: {
        name: 'Ozeanblau', category: 'Dark', light: false,
        description: 'Tiefblaues modernes Theme',
        keywords: 'Blau · Ozean · Dunkel',
        bg: '#07111F', card: '#0D1A2B', surface: '#12253B', elevated: '#172E47',
        primary: '#3B82F6', primary_2: '#60A5FA',
        text: '#F8FAFC', text_secondary: '#93C5FD', text_muted: '#64748B',
        border: 'rgba(96,165,250,0.14)', shadow: '0 8px 30px rgba(0,0,0,0.22)',
      },
      deep_purple: {
        name: 'Violett', category: 'Dark', light: false,
        description: 'Elegantes Theme mit violetten Akzenten',
        keywords: 'Violett · Dunkel · Elegant',
        bg: '#0F0B18', card: '#171222', surface: '#211A30', elevated: '#291F3B',
        primary: '#8B5CF6', primary_2: '#A78BFA',
        text: '#FAF8FF', text_secondary: '#C4B5FD', text_muted: '#7C7391',
        border: 'rgba(167,139,250,0.14)', shadow: '0 8px 30px rgba(0,0,0,0.24)',
      },
      forest_green: {
        name: 'Waldgrün', category: 'Dark', light: false,
        description: 'Ruhiges Theme mit natürlichen Grüntönen',
        keywords: 'Grün · Natur · Dunkel',
        bg: '#07130D', card: '#0D1E16', surface: '#14281F', elevated: '#193428',
        primary: '#22C55E', primary_2: '#4ADE80',
        text: '#F0FDF4', text_secondary: '#86EFAC', text_muted: '#5B7466',
        border: 'rgba(74,222,128,0.14)', shadow: '0 8px 30px rgba(0,0,0,0.22)',
      },
      ruby: {
        name: 'Rubinrot', category: 'Dark', light: false,
        description: 'Dunkles Theme mit tiefrotem Akzent',
        keywords: 'Rot · Dunkel · Elegant',
        bg: '#13090B', card: '#211013', surface: '#2A1619', elevated: '#341A1F',
        primary: '#EF4444', primary_2: '#F87171',
        text: '#FFF5F5', text_secondary: '#FCA5A5', text_muted: '#8A6A6E',
        border: 'rgba(248,113,113,0.14)', shadow: '0 8px 30px rgba(0,0,0,0.24)',
      },
      sunset: {
        name: 'Sonnenuntergang', category: 'Dark', light: false,
        description: 'Warmes Theme mit orangefarbenem Akzent',
        keywords: 'Orange · Warm · Dunkel',
        bg: '#140D08', card: '#21160D', surface: '#2A1D12', elevated: '#352317',
        primary: '#F97316', primary_2: '#FB923C',
        text: '#FFF7ED', text_secondary: '#FDBA74', text_muted: '#8A7259',
        border: 'rgba(251,146,60,0.14)', shadow: '0 8px 30px rgba(0,0,0,0.24)',
      },
      deep_teal: {
        name: 'Petrol', category: 'Dark', light: false,
        description: 'Modernes Teal-Theme mit kühlen Türkistönen',
        keywords: 'Türkis · Petrol · Dunkel',
        bg: '#061315', card: '#0C1F22', surface: '#122C30', elevated: '#17373B',
        primary: '#14B8A6', primary_2: '#2DD4BF',
        text: '#F0FDFA', text_secondary: '#5EEAD4', text_muted: '#5B7A78',
        border: 'rgba(45,212,191,0.14)', shadow: '0 8px 30px rgba(0,0,0,0.22)',
      },
      dark_rose: {
        name: 'Rosé Dunkel', category: 'Dark', light: false,
        description: 'Elegantes Theme mit dezenten Rosé-Akzenten',
        keywords: 'Rosé · Dunkel · Elegant',
        bg: '#140B11', card: '#21121A', surface: '#2A1722', elevated: '#351D29',
        primary: '#EC4899', primary_2: '#F472B6',
        text: '#FDF2F8', text_secondary: '#F9A8D4', text_muted: '#8A6579',
        border: 'rgba(244,114,182,0.14)', shadow: '0 8px 30px rgba(0,0,0,0.24)',
      },
      // ── LIGHT THEMES ─────────────────────────────────────────────────────
      light: {
        name: 'Standard (Hell)', category: 'Light', light: true,
        description: 'Klares Standard-Theme',
        keywords: 'Standard · Hell · Blau',
        bg: '#F1F4F8', card: '#FFFFFF', surface: '#F8FAFC', elevated: '#FFFFFF',
        primary: '#4F6FE8', primary_2: '#4169E1',
        text: '#0F172A', text_secondary: '#64748B', text_muted: '#94A3B8',
        border: 'rgba(15,23,42,0.08)', shadow: '0 8px 30px rgba(15,23,42,0.08)',
      },
      sky_blue: {
        name: 'Himmelblau', category: 'Light', light: true,
        description: 'Helles, frisches Theme mit blauen Akzenten',
        keywords: 'Blau · Hell · Frisch',
        bg: '#F1F7FF', card: '#FFFFFF', surface: '#F5F9FF', elevated: '#FFFFFF',
        primary: '#2563EB', primary_2: '#3B82F6',
        text: '#0F172A', text_secondary: '#64748B', text_muted: '#94A3B8',
        border: 'rgba(37,99,235,0.12)', shadow: '0 6px 24px rgba(15,23,42,0.07)',
      },
      fresh_green: {
        name: 'Frühlingsgrün', category: 'Light', light: true,
        description: 'Helles, natürliches Theme mit grünen Akzenten',
        keywords: 'Grün · Hell · Natur',
        bg: '#F1FAF4', card: '#FFFFFF', surface: '#F6FBF8', elevated: '#FFFFFF',
        primary: '#16A34A', primary_2: '#22C55E',
        text: '#102017', text_secondary: '#64746A', text_muted: '#94A39A',
        border: 'rgba(22,163,74,0.12)', shadow: '0 6px 24px rgba(16,32,23,0.07)',
      },
      soft_purple: {
        name: 'Lavendel', category: 'Light', light: true,
        description: 'Helles, elegantes Theme mit violetten Akzenten',
        keywords: 'Violett · Hell · Elegant',
        bg: '#F7F4FC', card: '#FFFFFF', surface: '#FAF8FD', elevated: '#FFFFFF',
        primary: '#7C3AED', primary_2: '#8B5CF6',
        text: '#18111F', text_secondary: '#64596F', text_muted: '#948AA0',
        border: 'rgba(124,58,237,0.12)', shadow: '0 6px 24px rgba(24,17,31,0.07)',
      },
      soft_rose: {
        name: 'Rosé Hell', category: 'Light', light: true,
        description: 'Helles, warmes Theme mit Rosé-Akzenten',
        keywords: 'Rosé · Hell · Warm',
        bg: '#FFF5F8', card: '#FFFFFF', surface: '#FFF9FB', elevated: '#FFFFFF',
        primary: '#DB2777', primary_2: '#EC4899',
        text: '#1F1118', text_secondary: '#6F5963', text_muted: '#A08A94',
        border: 'rgba(219,39,119,0.12)', shadow: '0 6px 24px rgba(31,17,24,0.07)',
      },
      warm_orange: {
        name: 'Herbst', category: 'Light', light: true,
        description: 'Helles, freundliches Theme mit orangenen Akzenten',
        keywords: 'Orange · Hell · Warm',
        bg: '#FFF8F1', card: '#FFFFFF', surface: '#FFFAF6', elevated: '#FFFFFF',
        primary: '#EA580C', primary_2: '#F97316',
        text: '#1C120B', text_secondary: '#6F5B4E', text_muted: '#A0907E',
        border: 'rgba(234,88,12,0.12)', shadow: '0 6px 24px rgba(28,18,11,0.07)',
      },
    };
  }

  // Legacy-Alias-Tabelle: alte Theme-IDs → neue IDs (Bestandsschutz für
  // bereits konfigurierte Karten mit theme: dark_blue etc.).
  static get _THEME_ALIASES() {
    return {
      ha: 'ha_default',
      home_assistant: 'ha_default',
      system: 'ha_default',
      ha_default: 'ha_default',
      dark: 'graphite',
      dark_blue: 'ocean_blue',
      dark_purple: 'deep_purple',
      dark_green: 'forest_green',
      dark_red: 'ruby',
      dark_orange: 'sunset',
      dark_teal: 'deep_teal',
      dark_pink: 'dark_rose',
      light_blue: 'sky_blue',
      light_green: 'fresh_green',
      light_purple: 'soft_purple',
      light_pink: 'soft_rose',
      light_orange: 'warm_orange',
    };
  }

  static _resolveThemeId(name) {
    const themes = VpMobile24Card._THEMES;
    if (themes[name]) return name;
    const alias = VpMobile24Card._THEME_ALIASES[name];
    if (alias && themes[alias]) return alias;
    return 'navy';
  }

  static _lessonTypography(config = {}) {
    // The visual editor saves weekly card options inside header_settings.
    // Prefer those values over defaults left at the root by older cards.
    const header = config.header_settings;
    const rawSize = Number(header?.lesson_font_size ?? config.lesson_font_size ?? 15);
    const font = header?.lesson_font_family ?? config.lesson_font_family;
    const sizePx = Number.isFinite(rawSize) ? Math.min(24, Math.max(12, Math.round(rawSize))) : 15;
    const families = {
      system: 'initial',
      roboto: 'Roboto, "Segoe UI", sans-serif',
      arial: 'Arial, Helvetica, sans-serif',
      verdana: 'Verdana, Geneva, sans-serif',
      tahoma: 'Tahoma, Geneva, sans-serif',
      georgia: 'Georgia, serif',
      times: '"Times New Roman", serif',
      courier: '"Courier New", monospace',
    };
    return { sizePx, family: Object.hasOwn(families, font) ? families[font] : families.system };
  }

  static _fontFamilyOptions() {
    return [
      { value: 'system', label: 'Home Assistant / System' },
      { value: 'roboto', label: 'Roboto' },
      { value: 'arial', label: 'Arial' },
      { value: 'verdana', label: 'Verdana' },
      { value: 'tahoma', label: 'Tahoma' },
      { value: 'georgia', label: 'Georgia' },
      { value: 'times', label: 'Times New Roman' },
      { value: 'courier', label: 'Courier New' },
    ];
  }

  _getTheme() {
    const themeName = (this._config && this._config.theme) || 'ha_default';
    return VpMobile24Card._THEMES[VpMobile24Card._resolveThemeId(themeName)];
  }

  // Options-Liste für die HA-Config-Form: Name + Schlagworte, gruppiert nach
  // Dark/Light, ohne Emojis. Reihenfolge wie im Theme-System definiert.
  static _themeSelectOptions() {
    const THEMES = VpMobile24Card._THEMES;
    const order = [
      'ha_default',
      'navy', 'graphite', 'ocean_blue', 'deep_purple', 'forest_green',
      'ruby', 'sunset', 'deep_teal', 'dark_rose',
      'light', 'sky_blue', 'fresh_green', 'soft_purple', 'soft_rose', 'warm_orange',
    ];
    return order.map((id) => {
      const t = THEMES[id];
      if (id === 'ha_default') return { value: id, label: 'HA Standard – folgt dem aktiven HA Theme' };
      const suffix = id === 'navy' ? ' (Standard)' : '';
      const cat = t.light ? 'Hell' : 'Dunkel';
      return { value: id, label: `${t.name}${suffix} – ${cat}` };
    });
  }

  // ── Globales VpMobile24 Design-System ────────────────────────────────────
  // Liefert den kompletten --vpm-* Variablenblock für :host.
  // Option B: Ohne explizites theme: folgt automatisch Dark/Light der
  // HA-/System-Präferenz. Mit theme: überschreiben die Theme-Farben (Bestandsschutz).
  // Baut den vollständigen --vpm-* Variablenblock (Inhalt für einen :host{}
  // oder @media-Selektor) aus einem Theme-Objekt. Statusfarben sind fix je
  // nach Dark/Light — nur der Primary-Akzent und die Oberflächen kommen aus
  // dem Theme. Tile-Tokens werden daraus abgeleitet.
  // Resolve contrast against the actual rendered surfaces, including custom HA
  // themes whose light mode retains dark text variables. Recalculate on hass
  // updates so mode switches do not retain corrections from the previous mode.
  static _scheduleContrast(card) {
    if (card._contrastFrame) cancelAnimationFrame(card._contrastFrame);
    card._contrastFrame = requestAnimationFrame(() => {
      card._contrastFrame = null;
      if (!card.isConnected || !card.shadowRoot) return;
      const pairs = [
        ['text', 'card'], ['text-muted', 'card'], ['text-faint', 'card'],
        ['primary', 'card'], ['success', 'card'], ['warning', 'card'], ['error', 'card'], ['info', 'card'], ['pause', 'card'],
        ['tile-normal-color', 'tile-normal'], ['tile-sub-color', 'tile-sub'],
        ['tile-cancelled-color', 'tile-cancelled'], ['tile-current-color', 'tile-current'],
        ['on-primary', 'primary'],
      ];
      // Resolve theme fallbacks in an isolated sibling. Never temporarily reset
      // the visible card: HA updates can arrive on every animation frame.
      const managed = [...new Set(pairs.map(([fg]) => fg).concat(
        ['surface','elevated','tile-bg','tile-normal','popup-bg',
         'border','border-strong','hairline','card-border','divider']))];
      const measurement = document.createElement('div');
      measurement.style.cssText = card.style.cssText;
      for (const token of managed) measurement.style.removeProperty('--vpm-' + token);
      measurement.style.setProperty('position', 'fixed');
      measurement.style.setProperty('visibility', 'hidden');
      measurement.style.setProperty('pointer-events', 'none');
      measurement.attachShadow({mode:'open'});
      for (const style of card.shadowRoot.querySelectorAll('style')) {
        measurement.shadowRoot.append(style.cloneNode(true));
      }
      const probe = document.createElement('span');
      measurement.shadowRoot.append(probe);
      card.parentNode.append(measurement);
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 1;
      const ctx = canvas.getContext('2d', {willReadFrequently:true});
      const read = token => {
        probe.style.color = 'var(--vpm-' + token + ')';
        ctx.clearRect(0,0,1,1);
        ctx.fillStyle = getComputedStyle(probe).color;
        ctx.fillRect(0,0,1,1);
        const v = ctx.getImageData(0,0,1,1).data;
        return [v[0],v[1],v[2],v[3]/255];
      };
      const blend = (a,b) => a.slice(0,3).map((v,i) => v*a[3]+b[i]*(1-a[3]));
      const lum = rgb => rgb.slice(0,3).map(v => v/255).map(v => v <= .04045 ? v/12.92 : ((v+.055)/1.055)**2.4).reduce((v,c,i) => v+c*[.2126,.7152,.0722][i],0);
      const ratio = (a,b) => (Math.max(lum(a),lum(b))+.05)/(Math.min(lum(a),lum(b))+.05);
      try {
        const base = blend(read('card'), card._hass?.themes?.darkMode ? [28,28,28] : [255,255,255]);
        // A dialog must remain opaque even with translucent HA card themes.
        measurement.style.setProperty('--vpm-popup-bg', 'rgb(' + base.join(',') + ')');
        const selected = VpMobile24Card._resolveThemeId(card._config?.theme || 'ha_default');
        if (selected === 'ha_default') {
          // Derive subordinate surfaces from the active card background. Some
          // HA themes leave secondary-background-color dark in light mode.
          const target = lum(base) > .179 ? 0 : 255;
          const amount = lum(base) > .179 ? .035 : .055;
          const surface = base.map(v => Math.round(v+(target-v)*amount));
          for (const token of ['surface','elevated','tile-bg','tile-normal']) {
            const tileSurface = lum(base) > .179 && ['tile-bg','tile-normal'].includes(token)
              ? base.map(v => Math.round(v * .93)) : surface;
            measurement.style.setProperty('--vpm-' + token, 'rgb(' + tileSurface.join(',') + ')');
          }
        }
        // Theme divider variables may be transparent or intended for dark mode.
        // Use an opaque, visible separator on the actual resolved surface.
        const edge = base.map(v => Math.round(v + ((lum(base) > .179 ? 0 : 255) - v) * .22));
        for (const token of ['border','border-strong','hairline','card-border','divider']) {
          measurement.style.setProperty('--vpm-' + token, 'rgb(' + edge.join(',') + ')');
        }
        for (const [fg,bg] of pairs) {
          const surface = blend(read(bg), base), color = blend(read(fg),surface);
          if (ratio(color,surface) < 4.5) {
            const dark = [0,0,0], light = [255,255,255];
            const chosen = ratio(dark,surface) > ratio(light,surface) ? dark : light;
            let adjusted = chosen;
            for (let step=1; step<=20; step++) {
              const candidate = color.map((v,i) => Math.round(v+(chosen[i]-v)*step/20));
              if (ratio(candidate,surface) >= 4.5) { adjusted = candidate; break; }
            }
            measurement.style.setProperty('--vpm-' + fg, 'rgb(' + adjusted.join(',') + ')');
          }
        }
        // Commit only final values, together. Stable HA updates do not mutate
        // the card's inline styles at all.
        const next = document.createElement('div').style;
        next.cssText = card.style.cssText;
        for (const token of managed) {
          const name = '--vpm-' + token;
          const value = measurement.style.getPropertyValue(name);
          if (value) next.setProperty(name, value);
          else next.removeProperty(name);
        }
        if (card.style.cssText !== next.cssText) card.style.cssText = next.cssText;
      } finally { measurement.remove(); }
    });
  }

  static _onPrimary(color) {
    const rgb = color.replace('#', '').match(/../g).map(v => parseInt(v, 16) / 255);
    const linear = rgb.map(v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
    const luminance = linear[0] * 0.2126 + linear[1] * 0.7152 + linear[2] * 0.0722;
    return luminance > 0.179 ? '#000000' : '#ffffff';
  }

  static _themeVars(theme) {
    if (theme.ha_mode) return VpMobile24Card._themeVarsHA();
    const light = !!theme.light;
    if (light) return VpMobile24Card._themeVarsLight(theme) + '--vpm-on-primary: ' + VpMobile24Card._onPrimary(theme.primary) + ';';
    return VpMobile24Card._themeVarsDark(theme) + '--vpm-on-primary: ' + VpMobile24Card._onPrimary(theme.primary) + ';';
  }


  // ── HA Standard Theme: follow the active Home Assistant theme ──────────
  // Resolve the selected HA theme through inherited CSS variables. This works
  // for both explicit light/dark HA modes and theme-specific palettes, regardless
  // of the browser's prefers-color-scheme setting.
  static _themeVarsHA() {
    return `
  --vpm-on-primary: var(--text-primary-color, #ffffff);
  --vpm-bg: var(--primary-background-color, #fafafa);
  --vpm-card: var(--ha-card-background, var(--card-background-color, #ffffff));
  --vpm-surface: var(--secondary-background-color, #f5f5f5);
  --vpm-elevated: var(--ha-card-background, var(--card-background-color, #ffffff));
  --vpm-popup-bg: var(--ha-card-background, var(--card-background-color, #ffffff));
  --vpm-border: var(--ha-card-border-color, var(--divider-color, rgba(0,0,0,0.12)));
  --vpm-border-strong: var(--divider-color, rgba(0,0,0,0.16));
  --vpm-hairline: var(--divider-color, rgba(0,0,0,0.08));
  --vpm-card-border: var(--ha-card-border-color, var(--divider-color, rgba(0,0,0,0.12)));
  --vpm-divider: var(--divider-color, rgba(0,0,0,0.08));
  --vpm-hover: rgba(128,128,128,0.08);
  --vpm-shadow: var(--ha-card-box-shadow, none);
  --vpm-shadow-popup: 0 12px 40px rgba(0,0,0,0.24);
  --vpm-header-bg: transparent;
  --vpm-text: var(--primary-text-color, #212121);
  --vpm-text-muted: var(--secondary-text-color, #757575);
  --vpm-text-faint: var(--disabled-text-color, #9e9e9e);
  --vpm-primary: var(--primary-color, #03a9f4);
  --vpm-primary-2: var(--dark-primary-color, #0288d1);
  --vpm-primary-soft: color-mix(in srgb, var(--primary-color, #03a9f4) 12%, transparent);
  --vpm-primary-border: color-mix(in srgb, var(--primary-color, #03a9f4) 34%, transparent);
  --vpm-success: var(--success-color, #43A047);
  --vpm-warning: var(--warning-color, #FB8C00);
  --vpm-error: var(--error-color, #E53935);
  --vpm-pause: var(--info-color, #039BE5);
  --vpm-info: var(--info-color, var(--primary-color, #03a9f4));
  --vpm-c-normal: var(--success-color, #43A047);
  --vpm-c-sub: var(--warning-color, #FB8C00);
  --vpm-c-cancel: var(--error-color, #E53935);
  --vpm-c-current: var(--primary-color, #03a9f4);
  --vpm-c-holiday: var(--warning-color, #FB8C00);
  --vpm-tile-bg: var(--secondary-background-color, #f5f5f5);
  --vpm-tile-normal: var(--secondary-background-color, #f5f5f5);
  --vpm-tile-normal-color: var(--primary-text-color, #212121);
  --vpm-tile-normal-border: var(--divider-color, rgba(0,0,0,0.12));
  --vpm-tile-sub: color-mix(in srgb, var(--warning-color, #FB8C00) 16%, transparent);
  --vpm-tile-sub-color: var(--warning-color, #e65100);
  --vpm-tile-sub-border: color-mix(in srgb, var(--warning-color, #FB8C00) 40%, transparent);
  --vpm-tile-cancelled: color-mix(in srgb, var(--error-color, #E53935) 14%, transparent);
  --vpm-tile-cancelled-color: var(--error-color, #b71c1c);
  --vpm-tile-cancelled-border: color-mix(in srgb, var(--error-color, #E53935) 40%, transparent);
  --vpm-tile-current: color-mix(in srgb, var(--primary-color, #03a9f4) 16%, transparent);
  --vpm-tile-current-color: var(--primary-text-color, #0d47a1);
  --vpm-tile-current-border: var(--primary-color, #03a9f4);
  --vpm-tile-empty: transparent;
  --vpm-tile-empty-border: transparent;`;
  }

  // ── Dark-Zweig (unverändert) ─────────────────────────────────────────────
  static _themeVarsDark(theme) {
    const success = '#22C55E', warning = '#F59E0B', error = '#EF4444', pause = '#38BDF8';
    const nColor = theme.text, sColor = '#FCD34D', cColor = '#FCA5A5';
    const primarySoft = 'color-mix(in srgb, ' + theme.primary + ' 16%, transparent)';
    const primaryBorder = 'color-mix(in srgb, ' + theme.primary + ' 35%, transparent)';
    const curTxt = 'color-mix(in srgb, ' + theme.primary + ' 45%, #fff)';
    const headerBg = 'linear-gradient(180deg, color-mix(in srgb, ' + theme.primary + ' 9%, transparent) 0%, transparent 100%)';
    return `
  /* Oberflächen (Theme) */
  --vpm-bg: ${theme.bg};
  --vpm-card: ${theme.card};
  --vpm-surface: ${theme.surface};
  --vpm-elevated: ${theme.elevated};
  --vpm-popup-bg: ${theme.card};
  --vpm-border: ${theme.border};
  --vpm-border-strong: rgba(255,255,255,0.12);
  --vpm-hairline: rgba(255,255,255,0.06);
  --vpm-card-border: ${theme.border};
  --vpm-divider: ${theme.border};
  --vpm-hover: rgba(255,255,255,0.04);
  --vpm-shadow: ${theme.shadow};
  --vpm-shadow-popup: 0 20px 60px rgba(0,0,0,.4);
  --vpm-header-bg: ${headerBg};
  /* Text (Theme) */
  --vpm-text: ${theme.text};
  --vpm-text-muted: color-mix(in srgb, ${theme.text_secondary} 85%, #fff);
  --vpm-text-faint: color-mix(in srgb, ${theme.text_muted} 60%, #fff);
  /* Primary-Akzent (Theme) */
  --vpm-primary: ${theme.primary};
  --vpm-primary-2: ${theme.primary_2 || theme.primary};
  --vpm-primary-soft: ${primarySoft};
  --vpm-primary-border: ${primaryBorder};
  /* Statusfarben — projektweit konsistent (nicht theme-abhängig) */
  --vpm-success: ${success};
  --vpm-warning: ${warning};
  --vpm-error: ${error};
  --vpm-pause: ${pause};
  --vpm-info: ${theme.primary};
  /* Legacy-Aliase */
  --vpm-c-normal: ${success};
  --vpm-c-sub: ${warning};
  --vpm-c-cancel: ${error};
  --vpm-c-current: ${theme.primary};
  --vpm-c-holiday: ${warning};
  /* Tiles (Status als dezenter Akzent, aktuell = Primary) */
  --vpm-tile-bg: ${theme.elevated};
  --vpm-tile-normal: color-mix(in srgb, ${success} 10%, transparent);
  --vpm-tile-normal-color: ${nColor};
  --vpm-tile-normal-border: color-mix(in srgb, ${success} 30%, transparent);
  --vpm-tile-sub: color-mix(in srgb, ${warning} 12%, transparent);
  --vpm-tile-sub-color: ${sColor};
  --vpm-tile-sub-border: color-mix(in srgb, ${warning} 35%, transparent);
  --vpm-tile-cancelled: color-mix(in srgb, ${error} 12%, transparent);
  --vpm-tile-cancelled-color: ${cColor};
  --vpm-tile-cancelled-border: color-mix(in srgb, ${error} 40%, transparent);
  --vpm-tile-current: ${primarySoft};
  --vpm-tile-current-color: ${curTxt};
  --vpm-tile-current-border: ${theme.primary};
  --vpm-tile-empty: rgba(255,255,255,0.02);
  --vpm-tile-empty-border: rgba(255,255,255,0.05);`;
  }

  // ── Light Mode 2.0 ───────────────────────────────────────────────────────
  // Mehr Tiefe durch dezente Flächen + feine Borders. Statusfarben satter und
  // klar lesbar, aber ohne kräftige Vollflächen. Nur Oberflächen/Primary sind
  // theme-spezifisch — die Status-Tönungen sind projektweit fix (§34/§40).
  static _themeVarsLight(theme) {
    const success = '#16A34A', warning = '#D97706', error = '#DC2626', pause = '#0284C7';
    // Statuspunkte (etwas weicher als die Textfarbe)
    const sDot = '#E09A16', cDot = '#DC4C4C', nDot = '#4CAF62';
    const primarySoft = 'color-mix(in srgb, ' + theme.primary + ' 9%, #fff)';
    const primaryBorder = 'color-mix(in srgb, ' + theme.primary + ' 30%, #fff)';
    const headerBg = 'linear-gradient(180deg, #FFFFFF 0%, color-mix(in srgb, ' + theme.bg + ' 45%, #fff) 100%)';
    return `
  /* Oberflächen (Theme) — mehrstufige Helligkeits-Hierarchie */
  --vpm-bg: ${theme.bg};
  --vpm-card: ${theme.card};
  --vpm-surface: ${theme.surface};
  --vpm-elevated: ${theme.elevated};
  --vpm-popup-bg: ${theme.card};
  --vpm-border: ${theme.border};
  --vpm-border-strong: rgba(15,23,42,0.14);
  --vpm-hairline: rgba(15,23,42,0.08);
  /* Light Mode: kräftigere Außen-Card + Trennlinien (nur diese) */
  --vpm-card-border: rgba(15,23,42,0.14);
  --vpm-divider: rgba(15,23,42,0.10);
  --vpm-hover: rgba(15,23,42,0.04);
  --vpm-shadow: ${theme.shadow};
  --vpm-shadow-popup: 0 12px 40px rgba(15,23,42,0.12);
  --vpm-header-bg: ${headerBg};
  /* Text-Hierarchie */
  --vpm-text: ${theme.text};
  --vpm-text-muted: color-mix(in srgb, ${theme.text_secondary} 85%, #000);
  --vpm-text-faint: color-mix(in srgb, ${theme.text_muted} 70%, #000);
  /* Primary-Akzent (Theme) */
  --vpm-primary: ${theme.primary};
  --vpm-primary-2: ${theme.primary_2 || theme.primary};
  --vpm-primary-soft: ${primarySoft};
  --vpm-primary-border: ${primaryBorder};
  /* Statusfarben — fix, projektweit konsistent */
  --vpm-success: ${success};
  --vpm-warning: ${warning};
  --vpm-error: ${error};
  --vpm-pause: ${pause};
  --vpm-info: ${theme.primary};
  --vpm-c-normal: #16A34A;
  --vpm-c-sub: #B45309;
  --vpm-c-cancel: #DC2626;
  --vpm-c-current: ${theme.primary};
  --vpm-c-holiday: ${sDot};
  /* Tiles — deutlich sichtbare Borders, weißer Hintergrund für normale Zellen */
  --vpm-tile-bg: #FFFFFF;
  --vpm-tile-normal: #FFFFFF;
  --vpm-tile-normal-color: #111827;
  --vpm-tile-normal-border: #86C997;
  --vpm-tile-sub: #FFFBEB;
  --vpm-tile-sub-color: #7C4A00;
  --vpm-tile-sub-border: #D4A017;
  --vpm-tile-cancelled: #FEF2F2;
  --vpm-tile-cancelled-color: #991B1B;
  --vpm-tile-cancelled-border: #F87171;
  --vpm-tile-current: #EFF6FF;
  --vpm-tile-current-color: #1E3A8A;
  --vpm-tile-current-border: ${theme.primary};
  --vpm-tile-empty: transparent;
  --vpm-tile-empty-border: transparent;`;
  }

  static _designTokens(theme, hasExplicitTheme) {
    return VpMobile24Card._baseDesignTokens(theme, hasExplicitTheme) + `
:host .vp-popup {
  background: var(--vpm-popup-bg); color: var(--vpm-text);
  border: 1px solid var(--vpm-border); border-radius: 22px;
  width: min(480px, calc(100vw - 32px)); max-width: 480px;
  max-height: calc(100dvh - 40px); overflow: auto;
  font-family: Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; box-shadow: 0 24px 80px rgba(0,0,0,.28);
  isolation: isolate;
}
:host .vp-popup-overlay { background: rgba(0,0,0,.38); backdrop-filter: blur(4px); }
:host .vp-popup-title, :host .vp-info-popup-title {
  padding: 24px; border-bottom: 2px solid var(--vpm-border);
  background: var(--vpm-popup-bg); color: var(--vpm-text);
}
:host .vp-detail-head { align-items: flex-start; flex-wrap: wrap; gap: 12px; }
:host .vp-detail-head-left { gap: 10px; min-width: 0; }
:host .vp-detail-fach { font-size: 1.65rem; line-height: 1.2; overflow-wrap: anywhere; }
:host .vp-detail-num { color: var(--vpm-text-muted); font-size: .75rem; letter-spacing: .025em; }
:host .vp-detail-grid { padding: 20px 24px; gap: 12px; }
:host .vp-detail-cell { background: var(--vpm-surface); padding: 16px; gap: 10px; border-radius: 14px; min-width: 0; }
:host .vp-detail-label { color: var(--vpm-text-muted); font-size: .72rem; letter-spacing: .025em; }
:host .vp-detail-val { color: var(--vpm-text); font-size: 1rem; line-height: 1.5; }
:host .vp-detail-info-row { margin: 0 24px 20px; padding: 16px; line-height: 1.5; }
:host .vp-popup-footer { padding: 16px 24px; background: var(--vpm-popup-bg); border-top: 2px solid var(--vpm-border); }
:host .vp-popup-btn { min-height: 44px; border-radius: 12px; padding: 10px 24px; }
:host .vp-popup-btn:hover { background: var(--vpm-primary); filter: brightness(.95); transform: none; }

:host .vp-popup { width: min(520px, calc(100vw - 32px)); max-width: 520px; border-radius: 24px; }
:host .vp-popup-title, :host .vp-info-popup-title { padding: 24px; flex-shrink: 0; }
:host .vp-detail-head { gap: 16px; align-items: flex-start; }
:host .vp-detail-head-left { gap: 8px; }
:host .vp-detail-num { font-size: .8rem; text-transform: none; letter-spacing: 0; }
:host .vp-detail-fach { font-size: 1.9rem; line-height: 1.2; }
:host .vp-status-badge { font-size: .75rem; padding: 6px 10px; text-transform: none; letter-spacing: 0; }
:host #popup-content, :host #info-popup-content { min-height: 0; overflow-y: auto; flex: 1; padding: 0; }
:host .vp-dialog-section { padding: 22px 24px; }
:host .vp-dialog-section-title { display: flex; align-items: center; gap: 8px; margin: 0 0 12px; font-size: .8rem; font-weight: 700; color: var(--vpm-text-muted); letter-spacing: 0; }
:host .vp-detail-grid { display: flex; flex-direction: column; gap: 0; padding: 0; border: 1px solid var(--vpm-border); border-radius: 14px; overflow: hidden; }
:host .vp-detail-cell { display: flex; flex-direction: row; align-items: center; justify-content: space-between; padding: 14px 16px; gap: 16px; border: 0; border-radius: 0; background: var(--vpm-surface); }
:host .vp-detail-cell + .vp-detail-cell { border-top: 1px solid var(--vpm-border); }
:host .vp-detail-cell-top { flex-shrink: 0; gap: 9px; }
:host .vp-detail-label { font-size: .85rem; font-weight: 500; text-transform: none; letter-spacing: 0; }
:host .vp-detail-val { text-align: right; font-size: .95rem; line-height: 1.5; min-width: 0; overflow-wrap: anywhere; }
:host .vp-dialog-notes { margin: 0 24px 24px; padding: 16px; border: 1px solid var(--vpm-border); border-radius: 14px; background: var(--vpm-surface); }
:host .vp-dialog-status-note { margin: 20px 24px 0; border-left: 4px solid var(--vpm-primary); }
:host .vp-popup-sub .vp-dialog-status-note { border-left-color: var(--vpm-warning); }
:host .vp-popup-ausfall .vp-dialog-status-note { border-left-color: var(--vpm-error); }
@media(max-width:480px) { :host .vp-dialog-notes.vp-dialog-status-note { margin: 16px 16px 0; } }
:host .vp-dialog-note-text { white-space: pre-wrap; overflow-wrap: anywhere; font-size: .95rem; line-height: 1.65; color: var(--vpm-text); }
:host .vp-info-summary { margin: 20px 24px 0; display: flex; justify-content: space-between; align-items: center; gap: 12px; font-size: 1rem; font-weight: 700; color: var(--vpm-text); }
:host .vp-info-count { border-radius: 999px; padding: 4px 10px; font-size: .8rem; background: var(--vpm-surface); border: 1px solid var(--vpm-border); }
:host .vp-info-section { padding: 18px 24px 24px; }
:host .vp-info-section-label { margin: 0 0 12px; text-transform: none; font-size: .8rem; letter-spacing: 0; color: var(--vpm-text-muted); }
:host .vp-info-list { margin: 0; padding: 0; list-style: none; counter-reset: notices; display: flex; flex-direction: column; gap: 10px; }
:host .vp-info-notice { counter-increment: notices; display: flex; gap: 12px; padding: 16px; border-radius: 14px; border: 1px solid var(--vpm-border); background: var(--vpm-surface); color: var(--vpm-text); font-size: .95rem; line-height: 1.65; white-space: pre-wrap; overflow-wrap: anywhere; }
:host .vp-info-notice::before { content: counter(notices); font-size: .8rem; font-weight: 700; color: var(--vpm-primary); flex-shrink: 0; }
:host .vp-info-none { margin: 20px 24px 24px; padding: 20px; border-radius: 14px; background: var(--vpm-surface); color: var(--vpm-text-muted); }
:host .vp-popup-footer { flex-shrink: 0; padding: 16px 24px; }
:host .vp-popup-btn { min-width: 120px; }
@media(max-width:480px) {
 :host .vp-dialog-section { padding: 18px 16px; }
 :host .vp-dialog-notes { margin: 0 16px 16px; }
 :host .vp-info-summary { margin: 16px 16px 0; }
 :host .vp-info-section { padding: 16px; }
 :host .vp-detail-grid { padding: 0 !important; gap: 0 !important; }
 :host .vp-detail-cell { padding: 12px !important; }
}
@media(max-width:480px) {
  :host .vp-popup { width: calc(100vw - 24px); border-radius: 18px; }
  :host .vp-detail-grid { padding: 16px; gap: 8px; }
  :host .vp-popup-title, :host .vp-info-popup-title { padding: 20px 16px; }
  :host .vp-detail-cell { padding: 12px; }
  :host .vp-popup-footer { padding: 12px 16px; }
  :host .vp-popup-btn { width: 100%; }
}`;
  }

  static _baseDesignTokens(theme, hasExplicitTheme) {
    // Radien + Motion sind theme-unabhängig.
    // --ha-* lesen HA-CSS-Custom-Properties mit Fallbacks in den Shadow DOM
    // ein, damit _themeVarsHA() darauf zugreifen kann (Shadow DOM erbt
    // Custom Properties von Light-DOM-Vorfahren; das Umdefinieren auf :host
    // macht sie zuverlässig auch in jedem Browser verfügbar).
    const shared = `
  --vpm-radius-card: 20px;
  --vpm-radius-popup: 20px;
  --vpm-radius-surface: 12px;
  --vpm-radius-tile: 10px;
  --vpm-radius-btn: 11px;
  --vpm-radius-pill: 999px;
  --vpm-t-fast: 150ms; --vpm-t-hover: 180ms; --vpm-t-theme: 200ms;
  --ha-primary-text: var(--primary-text-color, #212121);
  --ha-secondary-text: var(--secondary-text-color, #727272);
  --ha-card-bg: var(--ha-card-background, var(--card-background-color, #ffffff));
  --ha-primary-color: var(--primary-color, #03a9f4);
  --ha-divider: var(--divider-color, rgba(128,128,128,0.15));
  --ha-success: var(--success-color, #4CAF50);
  --ha-warning: var(--warning-color, #FF9800);
  --ha-error: var(--error-color, #F44336);`;

    const THEMES = VpMobile24Card._THEMES;

    // Explizites Theme gewählt → dessen Palette fest anwenden.
    if (hasExplicitTheme && theme) {
      if (theme.ha_mode) {
        // The active HA theme exposes its current palette as inherited CSS variables.
        return `:host{${shared}${VpMobile24Card._themeVarsHA()}}`;
      }
      return `:host{${shared}${VpMobile24Card._themeVars(theme)}}`;
    }

    // Kein explizites Theme → Standard Navy Dark, aber automatisch Light
    // (Theme "Light") per System-Präferenz.
    return `:host{${shared}${VpMobile24Card._themeVars(THEMES.navy)}}
@media (prefers-color-scheme: light){ :host{${VpMobile24Card._themeVars(THEMES.light)}} }`;
  }

  _handleClick(e) {
    const el = e.target;
    // Popup overlay
    if (el.id === 'popup-overlay')      { this._closePopup();    return; }
    if (el.id === 'info-popup-overlay') { this._closeInfoPopup(); return; }
    // Any button with data-vpm
    const btn = el.closest('[data-vpm]');
    if (!btn) return;
    e.stopPropagation();
    const act = btn.dataset.vpm;
    if (act === 'close')       { this._closePopup();    return; }
    if (act === 'close-info')  { this._closeInfoPopup(); return; }
    if (act === 'next-week')   { this._switchWeek(this._weekOffset + 1); return; }
    if (act === 'cur-week')    { this._switchWeek(0); return; }
    if (act === 'reload')      { this._handleReload();  return; }
    if (act === 'info')        { this._showInfoPopup();  return; }
    if (act === 'day-info')    { this._showInfoPopup(btn.dataset.vpmDaykey); return; }
    if (act === 'mob-day')     { this._switchMobDay(Number(btn.dataset.vpmDay)); return; }
    if (act === 'lesson') {
      try {
        const les = JSON.parse(btn.dataset.vpmLesson);
        this._showLessonDetail(les, btn.dataset.vpmDay, Number(btn.dataset.vpmPeriod), btn.dataset.vpmTime, btn.dataset.vpmCancelled === 'true');
      } catch(err) {}
      return;
    }
  }

  // ── Language helper ──────────────────────────────────────────────────────
  _buildTranslations() {
    const haLang = (this._hass && this._hass.language) ? this._hass.language.substring(0,2).toLowerCase() : 'de';
    const lang = ['de','en','fr'].includes(haLang) ? haLang : 'de';
    const _i = {
      de:{ today:'Heute', sub:'Vertretung', now:'Jetzt', pause:'Pause',
           cancel:'AUSFALL', close:'Schließen', period:'Stunde',
           teacher:'Lehrer', room:'Raum', info:'Info', time:'Zeit',
           cancelled:'Ausfall', substitution:'Vertretung',
           holiday:'Schulferien',
           noDetail:'Keine weiteren Details verfügbar.',
           noInfo:(d)=>'Keine Zusatzinformationen für '+d+' verfügbar.',
           genInfo:'Allgemeine Informationen',
           lessonInfo:'Stunden-Informationen',
           infoTitle:'Zusatzinformationen',
           refresh:'↺ Aktualisieren',
           nextWeek:'Nächste Woche \u2192',
           currentWeek:'\u2190 Aktuelle Woche',
           classLabel:'Klasse',
           noData:'Keine Wochendaten verfügbar',
           entityNotFound:'Entity nicht gefunden',
           days:['Mo','Di','Mi','Do','Fr'],
           daysFull:['Montag','Dienstag','Mittwoch','Donnerstag','Freitag'],
           wdFull:['Sonntag','Montag','Dienstag','Mittwoch','Donnerstag','Freitag','Samstag'] },
      en:{ today:'Today', sub:'Substitution', now:'Now', pause:'Break',
           cancel:'CANCELLED', close:'Close', period:'Period',
           teacher:'Teacher', room:'Room', info:'Info', time:'Time',
           cancelled:'Cancelled', substitution:'Substitution',
           holiday:'School Holidays',
           noDetail:'No further details available.',
           noInfo:(d)=>'No additional info for '+d+' available.',
           genInfo:'General Information',
           lessonInfo:'Lesson Information',
           infoTitle:'Additional Information',
           refresh:'↺ Refresh',
           nextWeek:'Next Week \u2192',
           currentWeek:'\u2190 Current Week',
           classLabel:'Class',
           noData:'No weekly data available',
           entityNotFound:'Entity not found',
           days:['Mo','Tu','We','Th','Fr'],
           daysFull:['Monday','Tuesday','Wednesday','Thursday','Friday'],
           wdFull:['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'] },
      fr:{ today:'Aujourd\u0027hui', sub:'Remplacement', now:'Maintenant', pause:'Pause',
           cancel:'ANNUL\u00c9', close:'Fermer', period:'Heure',
           teacher:'Prof', room:'Salle', info:'Info', time:'Heure',
           cancelled:'Annul\u00e9', substitution:'Remplacement',
           holiday:'Vacances scolaires',
           noDetail:'Aucun d\u00e9tail disponible.',
           noInfo:(d)=>'Aucune info pour '+d+'.',
           genInfo:'Informations g\u00e9n\u00e9rales',
           lessonInfo:'Informations de cours',
           infoTitle:'Informations suppl\u00e9mentaires',
           refresh:'↺ Actualiser',
           nextWeek:'Semaine suivante \u2192',
           currentWeek:'\u2190 Semaine actuelle',
           classLabel:'Classe',
           noData:'Aucune donn\u00e9e hebdomadaire disponible',
           entityNotFound:'Entit\u00e9 introuvable',
           days:['Lu','Ma','Me','Je','Ve'],
           daysFull:['Lundi','Mardi','Mercredi','Jeudi','Vendredi'],
           wdFull:['Dimanche','Lundi','Mardi','Mercredi','Jeudi','Vendredi','Samedi'] }
    };
    this._t = _i[lang] || _i.de;
    return this._t;
  }

  static getConfigForm() {
    // Determine language from hass if available (accessed via DOM for static context)
    const _hl = (hass) => {
      try {
        if (hass && hass.language) return hass.language.substring(0,2).toLowerCase();
        const lang = document.querySelector('home-assistant')?._hass?.language
          || document.querySelector('home-assistant')?.hass?.language
          || navigator.language || 'de';
        return lang.substring(0,2).toLowerCase();
      } catch(e) { return 'de'; }
    };

    // Build translations inline so computeLabel/computeHelper always have correct language
    const _cfgLabels = (hass) => {
      const hl = _hl(hass);
      const L = {
        de:{entity:"Wochentabellen-Sensor",additional_info_entity:"Zusatzinfo-Sensor",reload_entity:"Neu laden Button",title:"Kartentitel",class_name:"Klassenname (leer = automatisch)",show_time:"Uhrzeiten anzeigen",lesson_font_size:"Schriftgröße der Stunden (px)",lesson_font_family:"Schriftart der Stunden",show_header:"Header anzeigen",highlight_today:"Heutigen Tag hervorheben",use_custom_times:"Eigene Uhrzeiten verwenden",theme:"Farbschema",sensors:"Weitere Sensoren",header_settings:"Header & Anzeige",time_settings:"Uhrzeiten-Anpassung",lesson_count:"Anzahl der Stunden",pause_count:"Anzahl der Pausen",time_1:"1. Stunde",time_2:"2. Stunde",time_3:"3. Stunde",time_4:"4. Stunde",time_5:"5. Stunde",time_6:"6. Stunde",time_7:"7. Stunde",time_8:"8. Stunde",time_9:"9. Stunde",time_10:"10. Stunde",pause_1:"1. Pause - Zeit",pause_1_after:"1. Pause - Nach Stunde",pause_2:"2. Pause - Zeit",pause_2_after:"2. Pause - Nach Stunde",pause_3:"3. Pause - Zeit",pause_3_after:"3. Pause - Nach Stunde",pause_4:"4. Pause - Zeit",pause_4_after:"4. Pause - Nach Stunde",pause_5:"5. Pause - Zeit",pause_5_after:"5. Pause - Nach Stunde"},
        en:{entity:"Week Table Sensor",additional_info_entity:"Additional Info Sensor",reload_entity:"Reload Button",title:"Title",class_name:"Class Name (empty = auto)",show_time:"Show Times",lesson_font_size:"Lesson text size (px)",lesson_font_family:"Lesson font",show_header:"Show Header",highlight_today:"Highlight Today",use_custom_times:"Use Custom Times",theme:"Color Theme",header_settings:"Header Settings",time_settings:"Time Settings",lesson_count:"Number of Periods",pause_count:"Number of Breaks",time_1:"Period 1",time_2:"Period 2",time_3:"Period 3",time_4:"Period 4",time_5:"Period 5",time_6:"Period 6",time_7:"Period 7",time_8:"Period 8",time_9:"Period 9",time_10:"Period 10",pause_1:"Break 1 - Time",pause_1_after:"Break 1 - After Period",pause_2:"Break 2 - Time",pause_2_after:"Break 2 - After Period",pause_3:"Break 3 - Time",pause_3_after:"Break 3 - After Period",pause_4:"Break 4 - Time",pause_4_after:"Break 4 - After Period",pause_5:"Break 5 - Time",pause_5_after:"Break 5 - After Period"},
        fr:{entity:"Capteur Semaine",additional_info_entity:"Capteur Infos Supp.",reload_entity:"Bouton Actualiser",title:"Titre",class_name:"Nom de Classe",show_time:"Afficher Horaires",lesson_font_size:"Taille du texte des cours (px)",lesson_font_family:"Police des cours",show_header:"Afficher En-t\u00eate",highlight_today:"Mettre en avant Aujourd'hui",use_custom_times:"Horaires Personnalis\u00e9s",theme:"Th\u00e8me de couleur",header_settings:"Param\u00e8tres En-t\u00eate",time_settings:"Personnalisation des Horaires",lesson_count:"Nombre d'Heures",pause_count:"Nombre de Pauses",time_1:"1\u00e8re Heure",time_2:"2\u00e8me Heure",time_3:"3\u00e8me Heure",time_4:"4\u00e8me Heure",time_5:"5\u00e8me Heure",time_6:"6\u00e8me Heure",time_7:"7\u00e8me Heure",time_8:"8\u00e8me Heure",time_9:"9\u00e8me Heure",time_10:"10\u00e8me Heure",pause_1:"Pause 1 - Heure",pause_1_after:"Pause 1 - Apr\u00e8s Heure",pause_2:"Pause 2 - Heure",pause_2_after:"Pause 2 - Apr\u00e8s Heure",pause_3:"Pause 3 - Heure",pause_3_after:"Pause 3 - Apr\u00e8s Heure",pause_4:"Pause 4 - Heure",pause_4_after:"Pause 4 - Apr\u00e8s Heure",pause_5:"Pause 5 - Heure",pause_5_after:"Pause 5 - Apr\u00e8s Heure"}
      };
      return (L[hl]||L.de);
    };
    const _cfgHelpers = (hass) => {
      const hl = _hl(hass);
      const H = {
        de:{entity:"Wähle den sensor.vpmobile24_week_table Sensor",additional_info_entity:"Zusatzinfo-Sensor für ⓘ-Button",reload_entity:"Button-Entity zum Neuladen (z.B. button.vpmobile24_reload)",title:"Titel der Card",class_name:"Klassenname (z.B. 5a, 10b)",show_time:"Zeigt Uhrzeiten unter der Stundennummer",lesson_font_size:"Schriftgröße der Fächer in Pixeln (12–24)",lesson_font_family:"Schriftart für Fächer wählen",show_header:"Zeigt den Header mit Titel und Klassenname",highlight_today:"Hebt die heutige Spalte blau hervor",use_custom_times:"Aktiviere um eigene Uhrzeiten einzutragen",theme:"Wähle ein Farbschema für die Card"},
        en:{entity:"Select the sensor.vpmobile24_week_table sensor",additional_info_entity:"Info sensor for ⓘ button",reload_entity:"Button entity for manual reload (e.g. button.vpmobile24_reload)",title:"Card title",class_name:"Class name (e.g. 5a, 10b)",show_time:"Show times below period number",lesson_font_size:"Subject text size in pixels (12–24)",lesson_font_family:"Choose subject font",show_header:"Show header with title and class name",highlight_today:"Highlight today column in blue",use_custom_times:"Enable to enter custom times",theme:"Choose a color theme for the card"},
        fr:{entity:"S\u00e9lectionner le capteur sensor.vpmobile24_week_table",additional_info_entity:"Capteur infos pour bouton info",reload_entity:"Entit\u00e9 bouton pour actualisation (ex. button.vpmobile24_reload)",title:"Titre de la carte",class_name:"Nom de classe (ex. 5a, 10b)",show_time:"Afficher les horaires sous le num\u00e9ro",lesson_font_size:"Taille du texte des matières (12–24 px)",lesson_font_family:"Choisir la police des matières",show_header:"Afficher en-t\u00eate avec titre et classe",highlight_today:"Mettre en avant la colonne du jour",use_custom_times:"Activer pour saisir des horaires personnalis\u00e9s",theme:"Choisir un th\u00e8me de couleur"}
      };
      return (H[hl]||H.de);
    };

    const _sectionTitles = {
      de: {
        sensors:         '📡 Sensoren',
        header_settings: '🎨 Header & Anzeige',
        time_settings:   '⏰ Uhrzeiten-Anpassung',
      },
      en: {
        sensors:         '📡 Sensors',
        header_settings: '🎨 Header & Display',
        time_settings:   '⏰ Time Settings',
      },
      fr: {
        sensors:         '📡 Capteurs',
        header_settings: '🎨 En-t\u00eate & Affichage',
        time_settings:   '⏰ Personnalisation des Horaires',
      },
    };
    const hl0 = _hl(null);
    const st = _sectionTitles[['de','en','fr'].includes(hl0) ? hl0 : 'de'];

    return {
      schema: [
        // ── Pflicht-Sensor ────────────────────────────────────────────────
        { name: "entity", required: true,
          selector: { entity: { filter: [{ integration: "vpmobile24" }] } } },

        // ── Optionale Sensoren (eingeklappt) ──────────────────────────────
        { type: "expandable", name: "sensors", title: st.sensors, collapsed: true,
          schema: [
            { name: "additional_info_entity", required: false,
              selector: { entity: { filter: [{ integration: "vpmobile24" }] } } },
            { name: "reload_entity", required: false,
              selector: { entity: { domain: "button" } } },
          ]
        },

        // ── Header & Anzeige (ausgeklappt) ────────────────────────────────
        { name: "show_header", default: true, selector: { boolean: {} } },
        { name: "theme", default: "ha_default", selector: { select: { options: [
          ...VpMobile24Card._themeSelectOptions(),
        ] } } },
        { type: "expandable", name: "header_settings", title: st.header_settings, collapsed: false,
          schema: [
            { name: "title",           default: "Stundenplan", selector: { text: { type: "text" } } },
            { name: "class_name",      default: "",    selector: { text: { type: "text" } } },
            { name: "highlight_today", default: true,  selector: { boolean: {} } },
            { name: "show_time",       default: true,  selector: { boolean: {} } },
            { name: "lesson_font_size", default: 15, selector: { number: { min: 12, max: 24, step: 1, mode: "slider" } } },
            { name: "lesson_font_family", default: "system", selector: { select: { options: VpMobile24Card._fontFamilyOptions() } } },
          ]
        },

        // ── Uhrzeiten (eingeklappt) ───────────────────────────────────────
        { name: "use_custom_times", default: false, selector: { boolean: {} } },
        { type: "expandable", name: "time_settings", title: st.time_settings, collapsed: true,
          schema: [
            { name: "lesson_count", default: 8, selector: { number: { min: 1, max: 10, step: 1, mode: "box" } } },
            { name: "pause_count",  default: 2, selector: { number: { min: 0, max: 5,  step: 1, mode: "box" } } },
            { name: "time_1",  default: "07:45-08:30", selector: { text: { type: "text" } } },
            { name: "time_2",  default: "08:40-09:25", selector: { text: { type: "text" } } },
            { name: "time_3",  default: "09:25-10:10", selector: { text: { type: "text" } } },
            { name: "time_4",  default: "10:35-11:20", selector: { text: { type: "text" } } },
            { name: "time_5",  default: "11:30-12:15", selector: { text: { type: "text" } } },
            { name: "time_6",  default: "12:45-13:30", selector: { text: { type: "text" } } },
            { name: "time_7",  default: "13:40-14:25", selector: { text: { type: "text" } } },
            { name: "time_8",  default: "14:35-15:20", selector: { text: { type: "text" } } },
            { name: "time_9",  default: "15:00-15:45", selector: { text: { type: "text" } } },
            { name: "time_10", default: "15:50-16:35", selector: { text: { type: "text" } } },
            { type: "grid", name: "pause_1_config", schema: [
              { name: "pause_1",       default: "10:10-10:30", selector: { text: { type: "text" } } },
              { name: "pause_1_after", default: 3, selector: { number: { min: 0, max: 10, step: 1, mode: "box" } } }
            ]},
            { type: "grid", name: "pause_2_config", schema: [
              { name: "pause_2",       default: "12:15-12:45", selector: { text: { type: "text" } } },
              { name: "pause_2_after", default: 5, selector: { number: { min: 0, max: 10, step: 1, mode: "box" } } }
            ]},
            { type: "grid", name: "pause_3_config", schema: [
              { name: "pause_3",       default: "13:15-13:20", selector: { text: { type: "text" } } },
              { name: "pause_3_after", default: 6, selector: { number: { min: 0, max: 10, step: 1, mode: "box" } } }
            ]},
            { type: "grid", name: "pause_4_config", schema: [
              { name: "pause_4",       default: "14:55-15:00", selector: { text: { type: "text" } } },
              { name: "pause_4_after", default: 8, selector: { number: { min: 0, max: 10, step: 1, mode: "box" } } }
            ]},
            { type: "grid", name: "pause_5_config", schema: [
              { name: "pause_5",       default: "16:35-16:40", selector: { text: { type: "text" } } },
              { name: "pause_5_after", default: 10, selector: { number: { min: 0, max: 10, step: 1, mode: "box" } } }
            ]}
          ]
        }
      ],
      computeLabel: (s, hass) => _cfgLabels(hass)[s.name] || s.name,
      computeHelper: (s, hass) => _cfgHelpers(hass)[s.name],
      computeVisible: () => true,
    };
  }

  static getStubConfig() {
    return { entity:'sensor.vpmobile24_week_table', show_header:true, show_time:true,
      highlight_today:true, use_custom_times:false, theme:'ha_default',
      header_settings:{ title:'Stundenplan', class_name:'5a',
        lesson_font_size:15, lesson_font_family:'system' } };
  }

  setConfig(config) {
    if (!config || !config.entity) throw new Error('Entity ist erforderlich');
    this._config = JSON.parse(JSON.stringify(config));
    this._popupOpen = false;
    this._popupData = null;
    this._infoPopupOpen = false;
    this._mobDayIdx = null;
    this._weekOffset = 0;
    if (this._hass) { this._render(); VpMobile24Card._scheduleContrast(this); }
  }

  _switchWeek(offset) {
    this._weekOffset = offset;
    this._manualWeekOffset = true;  // user navigated manually — disable auto-switch
    this._popupOpen = false;
    this._popupData = null;
    this._infoPopupOpen = false;
    if (offset === 0) {
      const todayDow = new Date().getDay();
      this._mobDayIdx = (todayDow >= 1 && todayDow <= 5) ? todayDow - 1 : 0;
    } else {
      this._mobDayIdx = 0;
    }
    this._render();
  }

  set hass(hass) {
    this._hass = hass;
    VpMobile24Card._scheduleContrast(this);
    if (this._config) {
      const dow = new Date().getDay();
      // Auto-switch to next week on weekends — but only if user hasn't navigated manually
      if ((dow === 0 || dow === 6) && !this._weekOffset && !this._manualWeekOffset) {
        this._weekOffset = 1; this._mobDayIdx = 0;
      }
      if (this._popupOpen || this._infoPopupOpen) {
        this._updateTableOnly();
        if (this._infoPopupOpen) this._renderInfoPopupContent();
      } else {
        this._render();
      }
    }
    // Start the Heute-time interval once
    if (!this._timeInterval) {
      this._timeInterval = setInterval(() => {
        const el = this.shadowRoot && this.shadowRoot.getElementById('dcHeuteInline');
        if (el && this._weekOffset === 0) {
          const now = new Date();
          const h = String(now.getHours()).padStart(2,'0');
          const m = String(now.getMinutes()).padStart(2,'0');
          const tObj = this._t;
          const todayLabel = tObj ? tObj.today : 'Heute';
          el.textContent = '· ' + todayLabel + ' · ' + h + ':' + m;
          el.style.display = '';
        } else if (el) {
          el.style.display = 'none';
        }
      }, 60000);
    }
  }
  get hass() { return this._hass; }
  getCardSize() { return 6; }
  // Enable resizing in HA's section (grid) view
  getGridOptions() {
    return { rows: 6, columns: 12, min_rows: 3, min_columns: 6 };
  }
  static getGridOptions() {
    return { rows: 6, columns: 12, min_rows: 3, min_columns: 6 };
  }

  _handleReload() {
    const r = this._config.reload_entity || (this._config.sensors && this._config.sensors.reload_entity);
    if (!r) return;
    this._reloading = true;
    this._render(); // re-render with green spinning button
    setTimeout(() => {
      this._reloading = false;
      if (!this._popupOpen && !this._infoPopupOpen) this._render();
    }, 900);
    this._hass.callService('button', 'press', { entity_id: r });
  }

  _showInfoPopup(dayKey) {
    const e = this._config.additional_info_entity || (this._config.sensors && this._config.sensors.additional_info_entity);
    if (!e) return;
    if ((this._weekOffset || 0) !== 0) return;
    // Remember which day was clicked (undefined = today, the default button)
    this._infoPopupDay = dayKey || null;
    this._infoPopupOpen = true;
    this._renderInfoPopupContent();
  }

  _renderInfoPopupContent() {
    const t = this._t || this._buildTranslations();
    const wdKeys = ['sunday','monday','tuesday','wednesday','thursday','friday','saturday'];
    const todayIdx = new Date().getDay();
    const todayKey = wdKeys[todayIdx];
    const wdNames = ['Sonntag','Montag','Dienstag','Mittwoch','Donnerstag','Freitag','Samstag'];
    const wdNamesEN = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
    const wdNamesFR = ['Dimanche','Lundi','Mardi','Mercredi','Jeudi','Vendredi','Samedi'];
    const haLang = (this._hass && this._hass.language) ? this._hass.language.substring(0,2).toLowerCase() : 'de';

    // Which day are we showing? A clicked day-badge overrides "today".
    const selectedKey = this._infoPopupDay || todayKey;
    const dayIdxMap = { sunday:0, monday:1, tuesday:2, wednesday:3, thursday:4, friday:5, saturday:6 };
    const selIdx = dayIdxMap[selectedKey] !== undefined ? dayIdxMap[selectedKey] : todayIdx;
    const selName = haLang === 'en' ? wdNamesEN[selIdx] : haLang === 'fr' ? wdNamesFR[selIdx] : wdNames[selIdx];

    const infoEntId = this._config.additional_info_entity || (this._config.sensors && this._config.sensors.additional_info_entity);
    const ent = (this._hass && infoEntId) ? this._hass.states[infoEntId] : null;
    const attr = ent ? (ent.attributes || {}) : {};

    const toArr = (v) => {
      if (!v) return [];
      if (Array.isArray(v)) return v.map(String);
      if (typeof v === 'string') return v.split('\n').map(s => s.trim()).filter(Boolean);
      return [];
    };

    const wi = attr.week_infos;
    let allg = [];
    if (wi && wi[selectedKey]) {
      allg = toArr(wi[selectedKey].allgemeine_infos);
    }
    // Fallback to today's top-level attrs only when showing today
    if (allg.length === 0 && selectedKey === todayKey)  allg  = toArr(attr.allgemeine_infos);

    // NOTE: "Stunden-Informationen" (per-lesson cancellations/substitutions)
    // are intentionally NOT shown here — they belong in the timetable itself.
    // This popup shows ONLY general daily information (allgemeine_infos).

    const esc = value => String(value == null ? '' : value).replace(/[<>&"]/g, c => ({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;'}[c]));
    let bodyHtml = `<div class="vp-info-summary"><span>${esc(selName)}</span><span class="vp-info-count">${allg.length}</span></div>`;
    if (allg.length > 0) {
      bodyHtml += `<section class="vp-info-section">
        <h3 class="vp-info-section-label">${esc((t.genInfo || 'Allgemeine Informationen').replace(/^[^\p{L}]+/u, ''))}</h3>
        <ol class="vp-info-list">${allg.map(a => `<li class="vp-info-notice">${esc(a)}</li>`).join('')}</ol>
      </section>`;
    } else {
      const noInfoMsg = haLang === 'en' ? `No additional info for ${selName} available.`
                      : haLang === 'fr' ? `Aucune info pour ${selName}.`
                      : `Keine Zusatzinformationen für ${selName} verfügbar.`;
      bodyHtml += `<div class="vp-info-none">${esc(noInfoMsg)}</div>`;
    }

    let overlay = this.shadowRoot.getElementById('info-popup-overlay');
    let popup   = this.shadowRoot.getElementById('info-popup');

    if (!overlay || !popup) {
      const o = document.createElement('div');
      o.id = 'info-popup-overlay';
      o.className = 'vp-popup-overlay';
      o.addEventListener('click', () => this._closeInfoPopup());
      this.shadowRoot.appendChild(o);
      const p = document.createElement('div');
      p.id = 'info-popup';
      p.className = 'vp-popup';
      p.innerHTML = `
        <div class="vp-info-popup-title">${(t.infoTitle || 'Zusatzinformationen').replace(/^[^\p{L}]+/u, '')}</div>
        <div id="info-popup-content"></div>
        <div class="vp-popup-footer"><button class="vp-popup-btn" data-vpm="close-info">${t.close || 'Schließen'}</button></div>`;
      this.shadowRoot.appendChild(p);
      overlay = o; popup = p;
    }

    const content = this.shadowRoot.getElementById('info-popup-content');
    if (content) content.innerHTML = bodyHtml;
    popup.setAttribute('role', 'dialog');
    popup.setAttribute('aria-modal', 'true');
    const heading = popup.querySelector('.vp-info-popup-title');
    if (heading) { heading.id = 'info-popup-title'; popup.setAttribute('aria-labelledby', heading.id); }
    overlay.classList.remove('hidden');
    popup.classList.remove('hidden');
  }

  _closeInfoPopup() {
    this._infoPopupOpen = false;
    this._infoPopupDay = null;
    const p = this.shadowRoot.getElementById('info-popup');
    const o = this.shadowRoot.getElementById('info-popup-overlay');
    if (p) p.classList.add('hidden');
    if (o) o.classList.add('hidden');
  }

  _closePopup() {
    this._popupOpen = false;
    this._popupData = null;
    const popup   = this.shadowRoot.getElementById('popup');
    const overlay = this.shadowRoot.getElementById('popup-overlay');
    if (popup) {
      popup.classList.add('hidden');
      popup.classList.remove('vp-popup-ausfall');
      const tt = popup.querySelector('#popup-title');
      if (tt) tt.style.display = '';
    }
    if (overlay) overlay.classList.add('hidden');
  }

  _showLessonDetail(lesson, dayName, slotPeriod, slotTime, isCancelled) {
    this._popupOpen = true;
    this._popupData = { lesson, dayName, slotPeriod, slotTime, isCancelled };
    this._renderPopupContent(lesson, dayName, slotPeriod, slotTime, isCancelled);
  }

  _renderPopupContent(lesson, dayName, slotPeriod, slotTime, isCancelled) {
    const popup   = this.shadowRoot.getElementById('popup');
    const overlay = this.shadowRoot.getElementById('popup-overlay');
    const title   = this.shadowRoot.getElementById('popup-title');
    const content = this.shadowRoot.getElementById('popup-content');
    if (!popup || !overlay || !title || !content) return;
    const t = this._t || this._buildTranslations();
    const esc = (s) => String(s == null ? '' : s).replace(/[<>&"]/g, c => ({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;'}[c]));
    // Monochrome MDI-Icons (statt Emojis)
    const _svg = (p) => '<svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true"><path d="' + p + '"/></svg>';
    const IC = {
      clock: _svg('M12 20a8 8 0 1 1 0-16 8 8 0 0 1 0 16m0-18a10 10 0 1 0 0 20 10 10 0 0 0 0-20m.5 5H11v6l5.25 3.15.75-1.23-4.5-2.67z'),
      account: _svg('M12 4a4 4 0 0 1 4 4 4 4 0 0 1-4 4 4 4 0 0 1-4-4 4 4 0 0 1 4-4m0 10c4.42 0 8 1.79 8 4v2H4v-2c0-2.21 3.58-4 8-4'),
      door: _svg('M8 3a2 2 0 0 0-2 2v14H4v2h16v-2h-2V5a2 2 0 0 0-2-2zm6 8a1 1 0 0 1 1 1 1 1 0 0 1-1 1 1 1 0 0 1-1-1 1 1 0 0 1 1-1'),
      school: _svg('M12 3 1 9l4 2.18v6L12 21l7-3.82v-6L21 9zm6.82 6L12 12.72 5.18 9 12 5.28zM17 15.99l-5 2.73-5-2.73v-3.72L12 15l5-2.73z'),
      info: _svg('M11 9h2V7h-2m1 13a8 8 0 0 1-8-8 8 8 0 0 1 8-8 8 8 0 0 1 8 8 8 8 0 0 1-8 8m0-18A10 10 0 0 0 2 12a10 10 0 0 0 10 10 10 10 0 0 0 10-10A10 10 0 0 0 12 2m-1 15h2v-6h-2z')
    };
    const fach   = (lesson && lesson.fach && lesson.fach !== '---' && lesson.fach !== '—') ? lesson.fach : '—';
    const lehrer = (lesson && lesson.lehrer) || '';
    const raum   = (lesson && lesson.raum)   || '';
    const zeit   = (lesson && lesson.zeit)   || slotTime || '';
    const info   = (lesson && lesson.zusatzinfo) || '';
    const klasse = (lesson && lesson.klasse) || this._hass?.states[this._config.entity]?.attributes?.class || '';
    // If lesson has a real fach value, never treat as cancelled — even if isCancelled flag was set
    const hasFach = fach !== '—';
    const isActuallyCancelled = !hasFach && (isCancelled || fach === '—');
    const isVertretung = !isActuallyCancelled && !!(lesson && lesson.ist_vertretung);

    // Reset accent classes each render
    popup.classList.remove('vp-popup-ausfall', 'vp-popup-sub', 'vp-popup-current');

    if (isActuallyCancelled) popup.classList.add('vp-popup-ausfall');
    else if (isVertretung) popup.classList.add('vp-popup-sub');

    // ── NORMAL / AKTUELL: modernes Detail-Popup ──
    // Aktuelle Stunde erkennen (Zeitfenster jetzt?)
    let isCurrentNow = false;
    if (zeit && zeit.indexOf('-') !== -1) {
      const now = new Date(); const nowMins = now.getHours() * 60 + now.getMinutes();
      const p = zeit.split('-');
      const a = p[0].trim().split(':').map(Number), b = p[1].trim().split(':').map(Number);
      if (a.length === 2 && b.length === 2 && !isNaN(a[0]) && !isNaN(b[0])) {
        const todayDow = now.getDay();
        const todayNames = [new Intl.DateTimeFormat('de', {weekday:'long'}).format(now), new Intl.DateTimeFormat(this._hass?.language || 'de', {weekday:'long'}).format(now)];
        if (!isActuallyCancelled && (this._weekOffset || 0) === 0 && todayNames.includes(dayName) && todayDow >= 1 && todayDow <= 5 && nowMins >= a[0]*60+a[1] && nowMins < b[0]*60+b[1]) isCurrentNow = true;
      }
    }
    if (isCurrentNow) popup.classList.add('vp-popup-current');
    title.style.display = '';
    const nowBadge = isActuallyCancelled ? '' : isVertretung ? '<span class="vp-status-badge vp-status-badge-sub">' + esc(t.substitution) + '</span>' : isCurrentNow ? '<span class="vp-detail-badge vp-detail-now"><span class="vp-status-dot"></span>' + esc(t.now) + '</span>' : '';
    title.innerHTML =
      '<div class="vp-detail-head">' +
        '<div class="vp-detail-head-left">' +
          '<span class="vp-detail-num">' + (dayName ? esc(dayName) + ' · ' : '') + esc(slotPeriod) + '. ' + esc(t.period) + '</span>' +
          '<span class="vp-detail-fach">' + esc(isActuallyCancelled ? t.cancel : fach) + '</span>' +
        '</div>' +
        nowBadge +
      '</div>';
    popup.setAttribute('role', 'dialog');
    popup.setAttribute('aria-modal', 'true');
    popup.setAttribute('aria-labelledby', 'popup-title');

    const cell = (icon, label, val) =>
      '<div class="vp-detail-cell">' +
        '<div class="vp-detail-cell-top"><span class="vp-detail-icon">' + icon + '</span>' +
        '<span class="vp-detail-label">' + esc(label) + '</span></div>' +
        '<div class="vp-detail-val">' + esc(val) + '</div>' +
      '</div>';
    let cells = '';
    cells += cell(IC.clock, t.time || 'Zeit', zeit || '—');
    if (lehrer) cells += cell(IC.account, t.teacher, lehrer);
    if (raum)   cells += cell(IC.door, t.room, raum);
    if (klasse) cells += cell(IC.school, t.classLabel, klasse);
    const lang = (this._hass?.language || 'de').slice(0,2);
    const labels = lang === 'en' ? {details:'Lesson details',note:'Notes',statusNote:'School notice'}
      : lang === 'fr' ? {details:'Détails du cours',note:'Remarques',statusNote:'Information de l’école'}
      : {details:'Unterrichtsdetails',note:'Hinweise',statusNote:'Mitteilung der Schule'};
    const statusPopup = isActuallyCancelled || isVertretung;
    const note = info ? '<section class="vp-dialog-notes' + (statusPopup ? ' vp-dialog-status-note' : '') + '"><h3 class="vp-dialog-section-title">' + IC.info + esc(statusPopup ? labels.statusNote : labels.note) + '</h3><div class="vp-dialog-note-text">' + esc(info) + '</div></section>' : '';
    const details = '<section class="vp-dialog-section"><h3 class="vp-dialog-section-title">' + esc(labels.details) + '</h3><div class="vp-detail-grid">' + cells + '</div></section>';
    const rows = statusPopup ? note + details : details + note;

    content.innerHTML = rows;
    popup.classList.remove('hidden');
    overlay.classList.remove('hidden');
  }

  // Update only table body without destroying popup
  _updateTableOnly() {
    if (!this._hass || !this._config) return;
    // Design-Tokens werden im :host-Block via _designTokens() gesetzt.
    // Die Design-Tokens liegen vollständig im :host-Block (via _designTokens),
    // daher ist hier kein Nachsetzen einzelner --vpm-* Variablen mehr nötig.
    const entity = this._hass.states[this._config.entity];
    if (!entity) return;
    const weekOffset = this._weekOffset || 0;
    const weekTable = weekOffset === 2
      ? (entity.attributes && entity.attributes.next_next_week_table)
      : weekOffset === 1
      ? (entity.attributes && entity.attributes.next_week_table)
      : (entity.attributes && entity.attributes.week_table);
    if (!weekTable) {
      // Only do a full re-render if no popup is open
      if (!this._popupOpen && !this._infoPopupOpen) this._render();
      return;
    }

    const t = this._t || this._buildTranslations();
    const showTime       = this._config.show_time !== false;
    const highlightToday = this._config.highlight_today !== false;
    const useCustomTimes = this._config.use_custom_times === true;
    const days = t.days;
    const dayKeys = ['monday','tuesday','wednesday','thursday','friday'];
    const dayFullNames = t.daysFull;
    const todayDow = new Date().getDay();
    const todayIdx = highlightToday && todayDow >= 1 && todayDow <= 5 ? todayDow - 1 : -1;
    const slots = this._buildTimeSlots(useCustomTimes);

    // ── Calculate current lesson ──────────────────────────────────────────
    const now = new Date();
    const nowMins = now.getHours() * 60 + now.getMinutes();
    let currentLessonNum = -1;
    if (todayIdx >= 0) {
      slots.forEach(slot => {
        if (!slot.isPause && slot.time) {
          const parts = slot.time.split('-');
          if (parts.length === 2) {
            const [sh, sm] = parts[0].split(':').map(Number);
            const [eh, em] = parts[1].split(':').map(Number);
            if (nowMins >= sh * 60 + sm && nowMins <= eh * 60 + em)
              currentLessonNum = slot.lessonNumber;
          }
        }
      });
    }

    const tbody = this.shadowRoot.querySelector('.vp-table tbody');
    if (!tbody) {
      // No table found (e.g. mobile view) — never call _render() while popup is open
      if (!this._popupOpen && !this._infoPopupOpen) this._render();
      return;
    }

    // ── Detect teacher mode: multiple different classes in the week table ──
    const allClasses = new Set();
    dayKeys.forEach(dk => {
      const dayData = weekTable[dk] || {};
      Object.values(dayData).forEach(les => {
        if (les && les.klasse) allClasses.add(les.klasse);
      });
    });
    const isTeacherMode = allClasses.size > 1;

    let bodyHtml = '';
    slots.forEach(slot => {
      if (slot.isPause) {
        bodyHtml += '<tr class="vp-pause-tr"><td colspan="6"><div class="vp-pause-cell">' + t.pause + ' ' + slot.time + '</div></td></tr>';
      } else {
        const numHtml = showTime
          ? '<div class="vp-snum">' + slot.period + '</div><div class="vp-stime">' + slot.time + '</div>'
          : '<div class="vp-snum">' + slot.period + '</div>';
        bodyHtml += '<tr><td class="vp-td-num">' + numHtml + '</td>';
        days.forEach((d, di) => {
          const lesson = (weekTable[dayKeys[di]] || {})[slot.lessonNumber];
          const isToday = di === todayIdx;
          let cls = 'vp-tile';
          let text = '';
          const rawFach = lesson ? lesson.fach : undefined;
          const isCancelled = lesson && (
            rawFach === undefined || rawFach === null ||
            rawFach === "---" || rawFach === "\u2014" || rawFach === "\u2013" ||
            rawFach === "" || rawFach === "-" || rawFach === "\u00a0" ||
            (typeof rawFach === "string" && rawFach.trim() === "") ||
            (typeof rawFach === "string" && /^[-\u2014\u2013\s]+$/.test(rawFach))
          );
          const isVertretung = lesson && lesson.ist_vertretung && !isCancelled;
          if (lesson && lesson.fach && !isCancelled) {
            const klasseLabel = isTeacherMode && lesson.klasse ? '<div class="vp-tile-class">' + lesson.klasse + '</div>' : '';
            const raumLabel   = isTeacherMode && lesson.raum   ? '<div class="vp-tile-room">'  + lesson.raum   + '</div>' : '';
            const fachSpan = isTeacherMode
              ? '<span class="vp-tile-fach">' + lesson.fach + '</span>'
              : lesson.fach;
            text = fachSpan + klasseLabel + raumLabel + (isVertretung ? '<small class="vp-change-label">' + t.substitution + '</small>' : '');
            const isCurrent = isToday && slot.lessonNumber === currentLessonNum;
            if (isCurrent)         cls += ' vp-current';
            else if (isVertretung) cls += ' vp-sub';
            else                   cls += ' vp-normal';
            if (isTeacherMode)     cls += ' vp-teacher-tile';
            cls += ' vp-tile-clickable';
          } else if (isCancelled) {
            const tileInfo = lesson && lesson.zusatzinfo;
            text = t.cancelled + (tileInfo ? '<small class="vp-change-label">' + tileInfo + '</small>' : '');
            cls += ' vp-cancelled vp-tile-clickable';
          } else {
            cls += ' vp-empty';
          }
          const tip = lesson ? [lesson.fach, isTeacherMode && lesson.klasse && lesson.klasse, lesson.lehrer && lesson.lehrer, lesson.raum && lesson.raum, lesson.zusatzinfo].filter(Boolean).join(' · ') : '';
          const lessonAttr = (lesson && (lesson.fach || isCancelled))
            ? 'data-vpm="lesson" data-vpm-lesson=\'' + JSON.stringify(lesson).replace(/'/g,'&#39;').replace(/\\/g,'\\\\') + '\' data-vpm-day="' + dayFullNames[di] + '" data-vpm-period="' + slot.period + '" data-vpm-time="' + slot.time + '" data-vpm-cancelled="' + isCancelled + '"'
            : '';
          bodyHtml += '<td class="' + (isToday ? 'vp-today-col' : '') + '"><div class="' + cls + '" ' + lessonAttr + (tip ? ' title="' + tip.replace(/"/g,'&quot;') + '"' : '') + '>' + text + '</div></td>';
        });
        bodyHtml += '</tr>';
      }
    });
    tbody.innerHTML = bodyHtml;
  }

  _switchMobDay(idx) {
    this._mobDayIdx = idx;  // persist selection across re-renders
    const t = this._t || this._buildTranslations();
    const dayKeys = ['monday','tuesday','wednesday','thursday','friday'];
    const dayFullNames = t.daysFull;
    const showTime = this._config.show_time !== false;
    const useCustomTimes = this._config.use_custom_times === true;
    const highlightToday = this._config.highlight_today !== false;
    const entity = this._hass && this._hass.states[this._config.entity];
    const weekOffset = this._weekOffset || 0;
    const weekTable = weekOffset === 2
      ? (entity && entity.attributes && entity.attributes.next_next_week_table)
      : weekOffset === 1
      ? (entity && entity.attributes && entity.attributes.next_week_table)
      : (entity && entity.attributes && entity.attributes.week_table);
    if (!weekTable) return;

    const slots = this._buildTimeSlots(useCustomTimes);
    const sched = weekTable[dayKeys[idx]] || {};
    const dName = dayFullNames[idx];

    // Calculate current lesson number (only relevant when viewing today)
    const now = new Date();
    const todayDow = now.getDay();
    const todayIdx = highlightToday && todayDow >= 1 && todayDow <= 5 ? todayDow - 1 : -1;
    const isViewingToday = idx === todayIdx;
    const nowMins = now.getHours() * 60 + now.getMinutes();
    let currentLessonNum = -1;
    if (isViewingToday) {
      slots.forEach(slot => {
        if (!slot.isPause && slot.time) {
          const parts = slot.time.split('-');
          if (parts.length === 2) {
            const [sh, sm] = parts[0].split(':').map(Number);
            const [eh, em] = parts[1].split(':').map(Number);
            const start = sh * 60 + sm;
            const end   = eh * 60 + em;
            if (nowMins >= start && nowMins <= end) currentLessonNum = slot.lessonNumber;
          }
        }
      });
    }

    let rows = '';
    slots.forEach(slot => {
      if (slot.isPause) {
        rows += '<div class="vp-mob-pause-row"><span>' + t.pause + ' ' + slot.time + '</span></div>';
      } else {
        const lesson = sched[slot.lessonNumber];
        let rowCls = 'vp-mob-lesson';
        let subj = '';
        let isSub = false;
        // Detect cancellation
        const rawFach = lesson ? lesson.fach : undefined;
        const isCancelled = lesson && (
          rawFach === undefined || rawFach === null ||
          rawFach === "---" || rawFach === "\u2014" || rawFach === "\u2013" ||
          rawFach === "" || rawFach === "-" || rawFach === "\u00a0" ||
          (typeof rawFach === "string" && rawFach.trim() === "") ||
          (typeof rawFach === "string" && /^[-\u2014\u2013\s]+$/.test(rawFach))
        );
        if (isCancelled) {
          subj = '—';
          rowCls += ' vp-mob-cancelled vp-mob-clickable';
        } else if (lesson && lesson.fach) {
          subj = lesson.fach;
          isSub = !!lesson.ist_vertretung;
          const isCurrent = isViewingToday && !isCancelled && slot.lessonNumber === currentLessonNum;
          if (isCurrent) rowCls += ' vp-mob-current';
          else if (isSub) rowCls += ' vp-mob-sub';
          rowCls += ' vp-mob-clickable';
        } else {
          rowCls += ' vp-mob-empty';
        }
        const lessonAttr = (lesson && (lesson.fach || isCancelled))
          ? 'data-vpm="lesson" data-vpm-lesson=\'' + JSON.stringify(lesson).replace(/'/g,'&#39;').replace(/\\/g,'\\\\') + '\' data-vpm-day="' + dName + '" data-vpm-period="' + slot.period + '" data-vpm-time="' + slot.time + '" data-vpm-cancelled="' + isCancelled + '"'
          : '';
        const isCurrent = isViewingToday && !isCancelled && slot.lessonNumber === currentLessonNum;
        const numPart = '<div class="vp-mob-left' + (isCurrent ? ' vp-mob-left-current' : '') + '"><span class="vp-mob-num">' + slot.period + '</span>'
          + (showTime ? '<span class="vp-mob-time">' + slot.time + '</span>' : '') + '</div>';
        let subjPart;
        if (isCancelled) {
          subjPart = '<div class="vp-mob-subj vp-mob-subj-cancelled">—</div>';
        } else if (subj) {
          const mobKlasse = (isTeacherModeRender && lesson && lesson.klasse) ? lesson.klasse : '';
          const mobRaum   = (isTeacherModeRender && lesson && lesson.raum)   ? lesson.raum   : '';
          const mobMetaHtml = mobKlasse
            ? '<div class="vp-mob-meta">' + mobKlasse + (mobRaum ? ' · ' + mobRaum : '') + '</div>'
            : '';
          subjPart = '<div class="vp-mob-subj' + (isCurrent ? ' vp-mob-subj-current' : isSub ? ' vp-mob-subj-sub' : '') + '">' + subj + mobMetaHtml + '</div>';
        } else {
          subjPart = '<div class="vp-mob-subj vp-mob-subj-empty">—</div>';
        }
        rows += '<div class="' + rowCls + '" ' + lessonAttr + '>' + numPart + subjPart + '</div>';
      }
    });

    const content = this.shadowRoot.getElementById('vp-mob-content');
    if (content) content.innerHTML = rows;

    this.shadowRoot.querySelectorAll('.vp-mob-tab').forEach((btn, i) => {
      btn.classList.toggle('vp-mob-tab-active', i === idx);
    });
  }

  _buildTimeSlots(useCustomTimes) {
    const ts = this._config.time_settings || {};
    const cfg = this._config;
    const defaults = {
      time_1:'07:45-08:30', time_2:'08:40-09:25', time_3:'09:25-10:10',
      time_4:'10:35-11:20', time_5:'11:30-12:15', time_6:'12:45-13:30',
      time_7:'13:40-14:25', time_8:'14:35-15:20', time_9:'15:00-15:45', time_10:'15:50-16:35',
      pause_1:'10:10-10:30', pause_1_after:3,
      pause_2:'12:15-12:45', pause_2_after:5,
    };

    // Auto-populate times from XML sensor data when not using custom times
    if (!useCustomTimes && this._hass && this._config.entity) {
      const entity = this._hass.states[this._config.entity];
      const weekTable = entity && entity.attributes && entity.attributes.week_table;
      if (weekTable) {
        const dayKeys = ['monday','tuesday','wednesday','thursday','friday'];
        for (let p = 1; p <= 10; p++) {
          for (const day of dayKeys) {
            const lesson = weekTable[day] && weekTable[day][String(p)];
            if (lesson && lesson.zeit && lesson.zeit.includes('-')) {
              defaults['time_' + p] = lesson.zeit;
              break;
            }
          }
        }
      }
    }

    // HA stores grid sub-schemas as nested objects: pause_1_config: { pause_1: "...", pause_1_after: 3 }
    // We need to read from both the nested config object AND the flat top-level keys
    const getPauseTime = (p) => {
      const nested = ts['pause_'+p+'_config'] || cfg['pause_'+p+'_config'] || {};
      return ts['pause_'+p] ?? nested['pause_'+p] ?? cfg['pause_'+p] ?? defaults['pause_'+p] ?? '';
    };
    const getPauseAfter = (p) => {
      const nested = ts['pause_'+p+'_config'] || cfg['pause_'+p+'_config'] || {};
      const val = ts['pause_'+p+'_after'] ?? nested['pause_'+p+'_after'] ?? cfg['pause_'+p+'_after'] ?? defaults['pause_'+p+'_after'];
      return val !== undefined ? Number(val) : p * 2;
    };

    const lessonCount = useCustomTimes ? Number(ts.lesson_count ?? cfg.lesson_count ?? 8) : 8;
    const pauseCount  = useCustomTimes ? Number(ts.pause_count  ?? cfg.pause_count  ?? 2) : 2;

    const slots = [];

    // Nullte Stunde (period 0): only shown when the week table actually
    // contains data for period 0 on any weekday. Some schools teach a 0th
    // period (e.g. 07:50–08:35).
    let hasPeriodZero = false;
    let periodZeroTime = '';
    if (this._hass && this._config.entity) {
      const wtEnt = this._hass.states[this._config.entity];
      const off = this._weekOffset || 0;
      const wt = wtEnt && wtEnt.attributes && (
        off === 2 ? wtEnt.attributes.next_next_week_table
        : off === 1 ? wtEnt.attributes.next_week_table
        : wtEnt.attributes.week_table);
      if (wt) {
        for (const day of ['monday','tuesday','wednesday','thursday','friday']) {
          const l0 = wt[day] && wt[day]['0'];
          if (l0) {
            hasPeriodZero = true;
            if (!periodZeroTime && l0.zeit) periodZeroTime = l0.zeit;
          }
        }
      }
    }
    if (hasPeriodZero) {
      slots.push({ period: 0, time: periodZeroTime, lessonNumber: 0 });
    }

    for (let i = 1; i <= lessonCount; i++) {
      const time = useCustomTimes
        ? (ts['time_'+i] ?? cfg['time_'+i] ?? defaults['time_'+i] ?? '')
        : (defaults['time_'+i] ?? '');
      slots.push({ period: i, time, lessonNumber: i });

      for (let p = 1; p <= pauseCount; p++) {
        const after = useCustomTimes ? getPauseAfter(p) : (defaults['pause_'+p+'_after'] ?? p*2);
        if (Number(after) === i) {
          const ptime = useCustomTimes ? getPauseTime(p) : (defaults['pause_'+p] ?? '');
          slots.push({ isPause: true, time: ptime });
        }
      }
    }
    return slots;
  }

  _dataStatus(entity) {
    const attr = entity.attributes || {};
    const last = Date.parse(attr.last_successful_update || '');
    const stale = attr.data_stale === true || entity.state === 'unavailable' ||
      (Number.isFinite(last) && Date.now() - last > (attr.stale_minutes || 30) * 60000);
    if (!stale) return '';
    const lang = (this._hass.language || 'de').slice(0, 2);
    const label = lang === 'en' ? 'Data stale · last successful fetch: ' : lang === 'fr' ? 'Données périmées · dernière récupération : ' : 'Daten veraltet · letzter erfolgreicher Abruf: ';
    const time = Number.isFinite(last) ? new Date(last).toLocaleString() : '—';
    return `<div role="status" style="padding:12px 16px;border-bottom:2px solid var(--vpm-error);color:var(--vpm-text);font-size:13px">⚠ ${label}${time}</div>`;
  }

  _render() {
    if (!this._hass || !this._config) return;
    const t = this._buildTranslations();
    const th = this._getTheme();

    const entity = this._hass.states[this._config.entity];
    if (!entity) {
      this.shadowRoot.innerHTML = '<style>' + VpMobile24Card._designTokens(th, !!(this._config && this._config.theme)) + '</style><ha-card style="background:var(--vpm-card);color:var(--vpm-text);border-radius:var(--vpm-radius-card)"><div style="padding:20px;color:var(--vpm-error)">' + t.entityNotFound + ': ' + this._config.entity + '</div></ha-card>';
      return;
    }
    if (!entity.attributes || !entity.attributes.week_table) {
      this.shadowRoot.innerHTML = '<style>' + VpMobile24Card._designTokens(th, !!(this._config && this._config.theme)) + '</style><ha-card style="background:var(--vpm-card);color:var(--vpm-text);border-radius:var(--vpm-radius-card)"><div style="padding:20px;color:var(--vpm-text-muted)">' + t.noData + '</div></ha-card>';
      return;
    }

    const title         = (this._config.header_settings && this._config.header_settings.title)     || this._config.title     || 'Stundenplan';
    const cfgClass = (this._config.header_settings && this._config.header_settings.class_name) || this._config.class_name || '';
    const sensorClass = (entity.attributes && entity.attributes.class) || '';
    const className = (cfgClass && cfgClass !== '5a') ? cfgClass : (sensorClass || cfgClass);
    const showHeader    = this._config.show_header !== false;
    const showTime      = (this._config.header_settings && this._config.header_settings.show_time  !== undefined)
                          ? this._config.header_settings.show_time !== false
                          : this._config.show_time !== false;
    const highlightToday = (this._config.header_settings && this._config.header_settings.highlight_today !== undefined)
                           ? this._config.header_settings.highlight_today !== false
                           : this._config.highlight_today !== false;
    const useCustomTimes = this._config.use_custom_times === true;
    const weekOffset    = this._weekOffset || 0;
    // Resolve additional_info_entity + reload_entity from top-level OR nested sensors object
    const sensors = this._config.sensors || {};
    const additionalInfoEntity = this._config.additional_info_entity || sensors.additional_info_entity || null;
    const reloadEntity         = this._config.reload_entity          || sensors.reload_entity          || null;
    const holidayEntity        = this._config.holiday_entity         || sensors.holiday_entity
      // Auto-detect: replace last segment of entity ID with 'ferien'
      || (entity && entity.entity_id ? entity.entity_id.replace(/_week_table$/, '_ferien').replace(/_wochentabelle$/, '_ferien') : null);

    // ── Holiday check ──────────────────────────────────────────────────
    const holidayEnt = holidayEntity ? this._hass.states[holidayEntity] : null;
    const isHolidayFromSensor = !!(holidayEnt && holidayEnt.attributes && holidayEnt.attributes.ist_ferien);
    const holidayNameFromSensor = isHolidayFromSensor ? (holidayEnt.state || 'Ferien') : '';

    const isHoliday = isHolidayFromSensor;
    let holidayName = holidayNameFromSensor;

    // ── Full holiday screen ─────────────────────────────────────────────
    if (isHoliday) {
      const endDate = holidayEnt && holidayEnt.attributes && holidayEnt.attributes.end;
      const nextStart = holidayEnt && holidayEnt.attributes && holidayEnt.attributes.naechste_ferien_start;
      const nextName  = holidayEnt && holidayEnt.attributes && holidayEnt.attributes.naechste_ferien_name;
      const haLang = (this._hass && this._hass.language) ? this._hass.language.substring(0,2).toLowerCase() : 'de';
      const fmtDate = (ds) => ds ? new Date(ds).toLocaleDateString(haLang === 'en' ? 'en-GB' : haLang === 'fr' ? 'fr-FR' : 'de-DE', {day:'2-digit', month:'2-digit', year:'numeric'}) : '';
      const untilStr = haLang === 'en' ? 'Until' : haLang === 'fr' ? 'Jusqu\'au' : 'Bis';
      const nextStr  = haLang === 'en' ? 'Next' : haLang === 'fr' ? 'Prochain' : 'Nächste';
      this.shadowRoot.innerHTML = `
<style>
${VpMobile24Card._designTokens(th, !!(this._config && this._config.theme))}
:host { display: block; }
ha-card {
  background: var(--vpm-card) !important;
  border-radius: var(--vpm-radius-card) !important; overflow: hidden;
  box-shadow: var(--vpm-shadow) !important;
  border: 1px solid color-mix(in srgb, var(--vpm-warning) 22%, transparent) !important;
  font-family: "Inter", -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  color: var(--vpm-text) !important;
}
/* ── Header ── */
.hol-hdr {
  display: flex; align-items: center; gap: 12px;
  padding: 14px 16px 12px;
  border-bottom: 1px solid color-mix(in srgb, var(--vpm-warning) 12%, transparent);
}
.hol-hdr-icon {
  width: 42px; height: 42px; flex-shrink: 0;
  background: linear-gradient(135deg,var(--vpm-warning),var(--vpm-warning));
  border-radius: 11px; display: flex; align-items: center; justify-content: center;
}
.hol-hdr-body { display: flex; flex-direction: column; gap: 4px; }
.hol-hdr-title { font-size: 1.05em; font-weight: 800; color: var(--vpm-text); line-height: 1.2; }
.hol-hdr-class {
  display: inline-flex; align-items: center;
  font-size: .72em; font-weight: 700; color: var(--vpm-warning);
  background: color-mix(in srgb, var(--vpm-warning) 12%, transparent); border: 1px solid color-mix(in srgb, var(--vpm-warning) 22%, transparent);
  border-radius: 20px; padding: 2px 10px; width: fit-content;
}
/* ── Body ── */
.hol-body {
  display: flex; align-items: center; gap: 16px;
  padding: 20px 18px;
}
.hol-sun {
  width: 56px; height: 56px; flex-shrink: 0;
  background: color-mix(in srgb, var(--vpm-warning) 10%, transparent);
  border: 1px solid color-mix(in srgb, var(--vpm-warning) 25%, transparent);
  border-radius: 14px; display: flex; align-items: center; justify-content: center;
  color: var(--vpm-warning);
}
.hol-info { display: flex; flex-direction: column; gap: 5px; min-width: 0; }
.hol-name { font-size: 1.18em; font-weight: 800; color: var(--vpm-warning); letter-spacing: -.01em; line-height: 1.2; }
.hol-until {
  display: inline-flex; align-items: center; gap: 6px;
  font-size: .82em; font-weight: 500; color: var(--vpm-text-muted);
}
.hol-until-dot { width: 6px; height: 6px; border-radius: 50%; background: var(--vpm-warning); flex-shrink: 0; }
.hol-next {
  font-size: .76em; color: var(--vpm-text-faint);
  border-top: 1px solid color-mix(in srgb, var(--vpm-warning) 10%, transparent);
  padding: 10px 18px 12px;
}
</style>
<ha-card>${this._dataStatus(entity)}
  <div class="hol-hdr">
    <div class="hol-hdr-icon"><svg viewBox="0 0 24 24" width="22" height="22" fill="var(--vpm-on-primary)" aria-hidden="true"><path d="M19 3h-1V1h-2v2H8V1H6v2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2m0 16H5V9h14zm0-12H5V5h14z"/></svg></div>
    <div class="hol-hdr-body">
      <div class="hol-hdr-title">${title}</div>
      ${className ? `<span class="hol-hdr-class">${t.classLabel || 'Klasse'} ${className}</span>` : ''}
    </div>
  </div>
  <div class="hol-body">
    <div class="hol-sun" aria-hidden="true">
      <svg viewBox="0 0 24 24" width="30" height="30" fill="currentColor">
        <path d="M12 7a5 5 0 1 0 0 10A5 5 0 0 0 12 7m0-2a1 1 0 0 0 1-1V3a1 1 0 0 0-2 0v1a1 1 0 0 0 1 1m0 14a1 1 0 0 0-1 1v1a1 1 0 0 0 2 0v-1a1 1 0 0 0-1-1m9-9h-1a1 1 0 0 0 0 2h1a1 1 0 0 0 0-2M4 11H3a1 1 0 0 0 0 2h1a1 1 0 0 0 0-2m15.07-6.07-.71.71a1 1 0 1 0 1.41 1.41l.71-.71a1 1 0 0 0-1.41-1.41M5.64 18.36l-.71.71a1 1 0 1 0 1.41 1.41l.71-.71a1 1 0 0 0-1.41-1.41m12.73 0a1 1 0 0 0-1.41 1.41l.71.71a1 1 0 0 0 1.41-1.41zm-13.45-14A1 1 0 1 0 3.51 5.77l.71.71a1 1 0 0 0 1.41-1.41z"/>
      </svg>
    </div>
    <div class="hol-info">
      <div class="hol-name">${holidayName}</div>
      ${endDate ? `<div class="hol-until"><span class="hol-until-dot"></span>${untilStr} ${fmtDate(endDate)}</div>` : ''}
    </div>
  </div>
  ${nextName && nextStart && !isHolidayFromSensor ? `<div class="hol-next">${nextStr}: ${nextName} · ${fmtDate(nextStart)}</div>` : ''}
</ha-card>`;
      return;
    }

    // Pick correct week table
    const weekTable = weekOffset === 2
      ? (entity.attributes && entity.attributes.next_next_week_table) || null
      : weekOffset === 1
      ? (entity.attributes && entity.attributes.next_week_table) || null
      : entity.attributes.week_table;

    // If next/next_next week data not yet available, show loading state
    if (weekOffset >= 1 && !weekTable) {
      this.shadowRoot.innerHTML = `<style>${VpMobile24Card._designTokens(th, !!(this._config && this._config.theme))}</style>
<ha-card style="background:var(--vpm-card);border-radius:var(--vpm-radius-card);border:1px solid var(--vpm-card-border)">${this._dataStatus(entity)}
  <div style="padding:32px 20px;text-align:center;font-family:'Inter',-apple-system,sans-serif">
    <div style="font-weight:700;font-size:1em;color:var(--vpm-text);margin-bottom:8px">${t.nextWeek}</div>
    <div style="font-size:.85em;color:var(--vpm-text-muted)">Daten werden geladen…</div>
    <div style="font-size:.78em;color:var(--vpm-text-faint);margin-top:6px">Bitte kurz warten oder Reload-Button drücken.</div>
  </div>
</ha-card>`;
      return;
    }

    const now = new Date();
    const days = t.days;
    const dayKeys = ['monday','tuesday','wednesday','thursday','friday'];
    const todayDow = now.getDay();
    // Only highlight today column when viewing current week
    const todayIdx = (weekOffset === 0 && highlightToday && todayDow >= 1 && todayDow <= 5) ? todayDow - 1 : -1;

    // Calculate Monday of the displayed week
    const monday = new Date(now);
    monday.setDate(now.getDate() - (now.getDay() === 0 ? 6 : now.getDay() - 1) + weekOffset * 7);
    const dayDates = days.map((_, i) => {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      return d.getDate();
    });

    const slots = this._buildTimeSlots(useCustomTimes);

    // ── CURRENT LESSON (which slot is active right now on today) ──
    const nowMins = now.getHours() * 60 + now.getMinutes();
    let currentLessonNum = -1;
    if (todayIdx >= 0) {
      slots.forEach(slot => {
        if (!slot.isPause && slot.time) {
          const parts = slot.time.split('-');
          if (parts.length === 2) {
            const [sh, sm] = parts[0].split(':').map(Number);
            const [eh, em] = parts[1].split(':').map(Number);
            const start = sh * 60 + sm;
            const end   = eh * 60 + em;
            if (nowMins >= start && nowMins <= end) currentLessonNum = slot.lessonNumber;
          }
        }
      });
    }

    // ── INFO BUTTON & POPUP DATA ──
    let infoBtn = false;
    let infoBtnHasInfo = false;
    if (additionalInfoEntity) {
      infoBtn = true;
      const infoEnt = this._hass.states[additionalInfoEntity];
      if (infoEnt && infoEnt.attributes) {
        const allg  = infoEnt.attributes.allgemeine_infos  || [];
        const stund = infoEnt.attributes.stunden_infos     || [];
        const totalDirect = allg.length + stund.length;
        // Also check week_infos for any day
        const weekInfos = infoEnt.attributes.week_infos || {};
        const totalWeek = Object.values(weekInfos).reduce((sum, d) =>
          sum + (d.allgemeine_infos || []).length + (d.stunden_infos || []).length, 0);
        infoBtnHasInfo = (totalDirect + totalWeek) > 0;
      }
    }

    // ── TABLE HTML ──
    let tableHtml = '<table class="vp-table"><thead><tr><th class="vp-th-num">#</th>';

    // Detect teacher mode: multiple different classes in week table
    const allClassesRender = new Set();
    dayKeys.forEach(dk => {
      const dayData = weekTable[dk] || {};
      Object.values(dayData).forEach(les => { if (les && les.klasse) allClassesRender.add(les.klasse); });
    });
    const isTeacherModeRender = allClassesRender.size > 1;
    days.forEach((d, i) => {
      const dateNum = dayDates[i];
      if (i === todayIdx) {
        tableHtml += '<th><span class="vp-today-pill">' + d + '<span class="vp-today-date">' + dateNum + '</span></span></th>';
      } else {
        tableHtml += '<th><span class="vp-th-day">' + d + '</span><span class="vp-th-date">' + dateNum + '</span></th>';
      }
    });
    tableHtml += '</tr></thead><tbody>';

    // ── Per-day info row (Tagesinfos) ──────────────────────────────────
    // Pull daily general infos (from ZusatzInfo/ZiZeile) for each weekday
    // from the additional_info_entity and show them under the header.
    const dayInfoMap = {};
    let anyDayInfo = false;
    if (additionalInfoEntity) {
      const infoEntForDays = this._hass.states[additionalInfoEntity];
      const weekInfos = (infoEntForDays && infoEntForDays.attributes && infoEntForDays.attributes.week_infos) || {};
      dayKeys.forEach((dk, i) => {
        const di = weekInfos[dk];
        let infos = [];
        if (di && Array.isArray(di.allgemeine_infos)) infos = di.allgemeine_infos.filter(Boolean);
        // Only show current-week infos (weekOffset 0); other weeks have no data
        if (weekOffset !== 0) infos = [];
        dayInfoMap[i] = infos;
        if (infos.length) anyDayInfo = true;
      });
    }
    if (anyDayInfo) {
      tableHtml += '<tr class="vp-dayinfo-tr"><td class="vp-td-num vp-dayinfo-num" title="' + (t.infoTitle || 'Tagesinfos').replace(/"/g,'&quot;') + '">ⓘ</td>';
      days.forEach((d, di) => {
        const infos = dayInfoMap[di] || [];
        const isToday = di === todayIdx;
        if (infos.length) {
          const joined = infos.join(' · ');
          const safeTitle = joined.replace(/"/g, '&quot;');
          const safeText = joined.replace(/</g, '&lt;').replace(/>/g, '&gt;');
          const dayKey = dayKeys[di];
          // Compact badge: fixed-size pill that never widens the column.
          // Hover shows a custom tooltip; click opens the info popup for that day.
          tableHtml += '<td class="vp-dayinfo-td ' + (isToday ? 'vp-today-col' : '') + '">'
            + '<div class="vp-dayinfo-cell" data-vpm="day-info" data-vpm-daykey="' + dayKey + '" data-vpm-tip="' + safeTitle + '">'
            + '<span class="vp-dayinfo-ico"><svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor" aria-hidden="true"><path d="M11 9h2V7h-2m1 13a8 8 0 0 1-8-8 8 8 0 0 1 8-8 8 8 0 0 1 8 8 8 8 0 0 1-8 8m0-18A10 10 0 0 0 2 12a10 10 0 0 0 10 10 10 10 0 0 0 10-10A10 10 0 0 0 12 2m-1 15h2v-6h-2z"/></svg></span><span class="vp-dayinfo-txt">' + safeText + '</span>'
            + '<span class="vp-dayinfo-tooltip">' + safeText + '</span></div></td>';
        } else {
          tableHtml += '<td class="vp-dayinfo-td ' + (isToday ? 'vp-today-col' : '') + '"></td>';
        }
      });
      tableHtml += '</tr>';
    }

    slots.forEach(slot => {
      if (slot.isPause) {
        tableHtml += '<tr class="vp-pause-tr"><td colspan="6"><div class="vp-pause-cell">' + t.pause + ' ' + slot.time + '</div></td></tr>';
      } else {
        const numHtml = showTime
          ? '<div class="vp-snum">' + slot.period + '</div><div class="vp-stime">' + slot.time + '</div>'
          : '<div class="vp-snum">' + slot.period + '</div>';
        tableHtml += '<tr><td class="vp-td-num">' + numHtml + '</td>';
        const dayFullNames = t.daysFull;
        days.forEach((d, di) => {
          const lesson = (weekTable[dayKeys[di]] || {})[slot.lessonNumber];
          const isToday = di === todayIdx;
          let cls = 'vp-tile';
          let text = '';
          // Detect cancellation: fach is "---", "—", empty, or null
          const rawFach = lesson ? lesson.fach : undefined;
          const isCancelled = lesson && (
            rawFach === undefined || rawFach === null ||
            rawFach === "---" || rawFach === "\u2014" || rawFach === "\u2013" ||
            rawFach === "" || rawFach === "-" || rawFach === "\u00a0" ||
            (typeof rawFach === "string" && rawFach.trim() === "") ||
            (typeof rawFach === "string" && /^[-\u2014\u2013\s]+$/.test(rawFach))
          );
          const isVertretung = lesson && lesson.ist_vertretung && !isCancelled;
          if (lesson && lesson.fach && !isCancelled) {
            const klasseLabel2 = isTeacherModeRender && lesson.klasse ? '<div class="vp-tile-class">' + lesson.klasse + '</div>' : '';
            const raumLabel2   = isTeacherModeRender && lesson.raum   ? '<div class="vp-tile-room">'  + lesson.raum   + '</div>' : '';
            const fachSpan2 = isTeacherModeRender
              ? '<span class="vp-tile-fach">' + lesson.fach + '</span>'
              : lesson.fach;
            text = fachSpan2 + klasseLabel2 + raumLabel2 + (isVertretung ? '<small class="vp-change-label">' + t.substitution + '</small>' : '');
            const isCurrent = isToday && slot.lessonNumber === currentLessonNum;
            const isSupervision = !!(lesson && lesson.ist_aufsicht);
            if (isCurrent)       cls += ' vp-current';
            else if (isSupervision) cls += ' vp-supervision';
            else if (isVertretung) cls += ' vp-sub';
            else                   cls += ' vp-normal';
            if (isTeacherModeRender) cls += ' vp-teacher-tile';
            cls += ' vp-tile-clickable';
          } else if (isCancelled) {
            const tileInfo2 = lesson && lesson.zusatzinfo;
            text = t.cancelled + (tileInfo2 ? '<small class="vp-change-label">' + tileInfo2 + '</small>' : '');
            cls += ' vp-cancelled vp-tile-clickable';
          } else {
            cls += ' vp-empty';
          }
          const tip = lesson ? [lesson.fach, isTeacherModeRender && lesson.klasse && lesson.klasse, lesson.lehrer && lesson.lehrer, lesson.raum && lesson.raum, lesson.zusatzinfo].filter(Boolean).join(' · ') : '';
          const lessonAttr2 = (lesson && (lesson.fach || isCancelled))
            ? 'data-vpm="lesson" data-vpm-lesson=\'' + JSON.stringify(lesson).replace(/'/g,'&#39;').replace(/\\/g,'\\\\') + '\' data-vpm-day="' + dayFullNames[di] + '" data-vpm-period="' + slot.period + '" data-vpm-time="' + slot.time + '" data-vpm-cancelled="' + isCancelled + '"'
            : '';
          tableHtml += '<td class="' + (isToday ? 'vp-today-col' : '') + '"><div class="' + cls + '" ' + lessonAttr2 + (tip ? ' title="' + tip.replace(/"/g,'&quot;') + '"' : '') + '>' + text + '</div></td>';
        });
        tableHtml += '</tr>';
      }
    });
    tableHtml += '</tbody></table>';

    // ── MOBILE HTML – compact single-column ──
    // Persist selected tab across re-renders; default to today
    if (this._mobDayIdx === undefined || this._mobDayIdx === null) {
      this._mobDayIdx = (todayIdx >= 0) ? todayIdx : 0;
    }
    const mobDayIdx = this._mobDayIdx;
    const mobDayKey = dayKeys[mobDayIdx];
    const mobDayName = ['Montag','Dienstag','Mittwoch','Donnerstag','Freitag'][mobDayIdx];
    const mobDaySchedule = weekTable[mobDayKey] || {};

    // Day selector tabs
    let mobTabs = '<div class="vp-mob-tabs">';
    days.forEach((d, i) => {
      const active = i === mobDayIdx ? ' vp-mob-tab-active' : '';
      const dn = dayDates[i];
      mobTabs += '<button class="vp-mob-tab' + active + '" data-vpm="mob-day" data-vpm-day="' + i + '"><span class="vp-mob-tab-day">' + d + '</span><span class="vp-mob-tab-date">' + dn + '</span></button>';
    });
    mobTabs += '</div>';

    // Build rows for a given day
    const dayFullNames = t.daysFull;
    const buildMobRows = (dayKey, dayIdx) => {
      const sched = weekTable[dayKey] || {};
      const dName = dayFullNames[dayIdx] || dayKey;
      // Only highlight current lesson when viewing today's tab
      const isViewingToday = dayIdx === todayIdx;
      let rows = '';
      slots.forEach(slot => {
        if (slot.isPause) {
          rows += '<div class="vp-mob-pause-row"><span>' + t.pause + ' ' + slot.time + '</span></div>';
        } else {
          const lesson = sched[slot.lessonNumber];
          let rowCls = 'vp-mob-lesson';
          let subj = '';
          let isSub = false;
          // Detect cancellation in mobile too
          const rawFachMob = lesson ? lesson.fach : undefined;
          const isCancelledMob = lesson && (
            rawFachMob === undefined || rawFachMob === null ||
            rawFachMob === "---" || rawFachMob === "\u2014" || rawFachMob === "\u2013" ||
            rawFachMob === "" || rawFachMob === "-" || rawFachMob === "\u00a0" ||
            (typeof rawFachMob === "string" && rawFachMob.trim() === "") ||
            (typeof rawFachMob === "string" && /^[-\u2014\u2013\s]+$/.test(rawFachMob))
          );
          // Current lesson highlight (green) — only on today's tab, not cancelled
          const isCurrent = isViewingToday && !isCancelledMob && slot.lessonNumber === currentLessonNum;
          if (isCancelledMob) {
            subj = '—';
            rowCls += ' vp-mob-cancelled vp-mob-clickable';
          } else if (lesson && lesson.fach) {
            subj = lesson.fach;
            isSub = !!lesson.ist_vertretung;
            if (isCurrent) rowCls += ' vp-mob-current';
            else if (isSub) rowCls += ' vp-mob-sub';
            rowCls += ' vp-mob-clickable';
          } else {
            rowCls += ' vp-mob-empty';
          }
          const onclickAttr2 = (lesson && (lesson.fach || isCancelledMob))
            ? 'data-vpm="lesson" data-vpm-lesson=\'' + JSON.stringify(lesson).replace(/'/g,'&#39;').replace(/\\/g,'\\\\') + '\' data-vpm-day="' + dName + '" data-vpm-period="' + slot.period + '" data-vpm-time="' + slot.time + '" data-vpm-cancelled="' + isCancelledMob + '"'
            : '';
          const numPart = '<div class="vp-mob-left' + (isCurrent ? ' vp-mob-left-current' : '') + '"><span class="vp-mob-num">' + slot.period + '</span>'
            + (showTime ? '<span class="vp-mob-time">' + slot.time + '</span>' : '') + '</div>';
          let subjPart;
          if (isCancelledMob) {
            subjPart = '<div class="vp-mob-subj vp-mob-subj-cancelled">—</div>';
          } else if (subj) {
            subjPart = '<div class="vp-mob-subj' + (isCurrent ? ' vp-mob-subj-current' : isSub ? ' vp-mob-subj-sub' : '') + '">' + subj + '</div>';
          } else {
            subjPart = '<div class="vp-mob-subj vp-mob-subj-empty">—</div>';
          }
          rows += '<div class="' + rowCls + '" ' + onclickAttr2 + '>' + numPart + subjPart + '</div>';        }
      });
      return rows;
    };

    let mobileHtml = mobTabs + '<div id="vp-mob-content">' + buildMobRows(mobDayKey, mobDayIdx) + '</div>';

    // ── KW + Smart status bar ────────────────────────────────────────────
    const kwNum = (() => {
      const d = new Date(monday);
      const jan4 = new Date(d.getFullYear(), 0, 4);
      const startW1 = new Date(jan4);
      startW1.setDate(jan4.getDate() - (jan4.getDay() || 7) + 1);
      return Math.round((d - startW1) / 604800000) + 1;
    })();

    // ── Header date string (e.g. "Di, 13.10." or "Mo, 20.10.") ─────────
    const headerDateStr = (() => {
      const haLang = (this._hass && this._hass.language) ? this._hass.language.substring(0,2).toLowerCase() : 'de';
      const locale = haLang === 'en' ? 'en-GB' : haLang === 'fr' ? 'fr-FR' : 'de-DE';
      const d = weekOffset === 0 ? new Date(now) : new Date(monday);
      const dayShort = d.toLocaleDateString(locale, { weekday: 'short' });
      const dateStr  = d.toLocaleDateString(locale, { day: '2-digit', month: '2-digit' });
      return dayShort + ', ' + dateStr;
    })();

    // Smart hints: count today's substitutions & cancellations
    let smartHints = [];
    let headerCancelCount = 0;  // Ausfälle heute → kompakte Header-Pill
    // ── Holiday banner takes priority ──────────────────────────────────
    if (isHoliday) {
      const hlLang = (this._hass && this._hass.language) ? this._hass.language.substring(0,2).toLowerCase() : 'de';
      const nextStart = holidayEnt && holidayEnt.attributes.naechste_ferien_start;
      smartHints.push(`<span class="vp-hint vp-hint-holiday">${holidayName}</span>`);
    } else if (todayIdx >= 0 && weekTable) {
      const todayData = weekTable[dayKeys[todayIdx]] || {};
      let nSub = 0, nCancel = 0, lastEnd = '';
      slots.forEach(slot => {
        if (slot.isPause) return;
        const les = todayData[String(slot.lessonNumber)];
        if (!les) return;
        const rawF = les.fach;
        const isCan = !rawF || rawF === '---' || rawF === '—' || rawF === '-' || (typeof rawF === 'string' && rawF.trim() === '');
        if (isCan) { nCancel++; }
        else if (les.ist_vertretung) { nSub++; }
        if (!isCan && les.fach && slot.time) {
          const p = slot.time.split('-');
          if (p[1]) lastEnd = p[1];
        }
      });
      headerCancelCount = nCancel;
      // Ausfälle wandern in eine Header-Pill (siehe unten); Vertretungen bleiben als Hint
      if (nSub > 0)    smartHints.push(`<span class="vp-hint vp-hint-yellow">${nSub}× ${t.sub}</span>`);
    }
    // Next lesson — show during active lesson OR during pause/free time today
    if (todayIdx >= 0 && weekTable) {
      const todayData = weekTable[dayKeys[todayIdx]] || {};
      const isCancelledFach = (f) => !f || f === '---' || f === '—' || f === '-' || (typeof f === 'string' && f.trim() === '');
      // Find next non-cancelled lesson after now
      const nextSlot = slots.find(s => {
        if (s.isPause || !s.time) return false;
        const parts = s.time.split('-');
        if (parts.length !== 2) return false;
        const [sh, sm] = parts[0].split(':').map(Number);
        const startM = sh * 60 + sm;
        // Must start in the future (or currently active)
        if (startM <= nowMins && s.lessonNumber !== currentLessonNum) return false;
        if (s.lessonNumber <= currentLessonNum && currentLessonNum >= 0) return false;
        const les = todayData[String(s.lessonNumber)];
        return les && les.fach && !isCancelledFach(les.fach);
      });
      if (nextSlot) {
        const nextLes = todayData[String(nextSlot.lessonNumber)];
        if (nextLes && nextLes.fach) {
          const nl = { de:'Nächste', en:'Next', fr:'Prochain' };
          const haLang = (this._hass && this._hass.language) ? this._hass.language.substring(0,2).toLowerCase() : 'de';
          const nextStr = (nl[haLang] || nl.de);
          smartHints.unshift(`<span class="vp-hint vp-hint-green">${nextStr}: ${nextLes.fach}${nextSlot.time ? ' · ' + nextSlot.time.split('-')[0] : ''}</span>`);
        }
      }
    }

    const _hasTheme = !!(this._config && this._config.theme);
    const lessonTypography = VpMobile24Card._lessonTypography(this._config);
    this.shadowRoot.innerHTML = `
<style>
${VpMobile24Card._designTokens(th, _hasTheme)}
:host {
  display: block;
  --vpm-lesson-font-size: ${lessonTypography.sizePx}px;
  --vpm-lesson-font-family: ${lessonTypography.family};
}
ha-card {
  background: var(--vpm-card) !important;
  border-radius: var(--vpm-radius-card) !important;
  overflow: hidden;
  box-shadow: var(--vpm-shadow) !important;
  border: 1px solid var(--vpm-card-border) !important;
  font-family: "Inter", -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  color: var(--vpm-text) !important;
  transition: none;
}

/* ══ HEADER ══════════════════════════════════════════════════════════════ */
.vp-hdr {
  display: ${showHeader ? 'flex' : 'none'};
  align-items: center; gap: 12px;
  padding: 16px 18px 14px;
  background: var(--vpm-header-bg);
  border-bottom: 2px solid var(--vpm-divider);
  flex-wrap: wrap;
}
.vp-hdr-icon {
  width: 46px; height: 46px; flex-shrink: 0;
  background: linear-gradient(135deg,var(--vpm-primary),var(--vpm-primary-2));
  border-radius: 14px; display: flex; align-items: center;
  justify-content: center; font-size: 1.35em;
  box-shadow: 0 2px 8px rgba(0,0,0,0.12);
}
.vp-hdr-body { flex: 1; min-width: 120px; display: flex; flex-direction: column; gap: 3px; }
.vp-hdr-top  { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.vp-hdr-title {
  font-size: 1.32em; font-weight: 800; color: var(--vpm-text);
  letter-spacing: -0.4px; line-height: 1.15;
}
.vp-hdr-class {
  font-size: .7em; font-weight: 700; color: var(--vpm-primary);
  background: var(--vpm-primary-soft); border: 1px solid var(--vpm-primary-border);
  border-radius: var(--vpm-radius-pill); padding: 3px 10px;
}
.vp-hdr-sub {
  display: flex; align-items: center; gap: 8px; flex-wrap: wrap;
}
.vp-hdr-kw {
  font-size: .78em; font-weight: 600; color: var(--vpm-text-muted);
  white-space: nowrap;
}
.dc-heute-inline {
  color: var(--vpm-primary, #4F7CFF);
  font-weight: 600;
  font-size: inherit;
}
/* Kompakte Ausfall-Pill im Header, neben dem Wochenstatus */
.vp-hdr-ausfall {
  display: inline-flex; align-items: center; gap: 6px;
  font-size: .72em; font-weight: 700; white-space: nowrap;
  color: var(--vpm-error); background: color-mix(in srgb, var(--vpm-error) 12%, transparent);
  border: 1px solid color-mix(in srgb, var(--vpm-error) 28.000000000000004%, transparent); border-radius: var(--vpm-radius-pill);
  padding: 3px 10px;
}
.vp-hdr-ausfall::before {
  content: ''; width: 7px; height: 7px; border-radius: 50%;
  background: var(--vpm-c-cancel); flex-shrink: 0;
}
.vp-hdr-spacer { flex: 1; }
.vp-hdr-actions { display: flex; align-items: center; gap: 6px; flex-shrink: 0; }

/* ── Pills ── */
.vp-pill {
  display: inline-flex; align-items: center; justify-content: center; gap: 5px;
  background: var(--vpm-hover);
  border: 1px solid var(--vpm-border);
  border-radius: var(--vpm-radius-pill); padding: 7px 14px;
  font-size: 0.75em; font-weight: 600; color: var(--vpm-text-muted);
  white-space: nowrap; cursor: pointer; font-family: inherit;
  transition: transform .18s, border-color .18s;
  line-height: 1.2; min-height: 34px;
}
.vp-pill:hover { background: var(--vpm-border-strong); color: var(--vpm-text); transform: translateY(-1px); }
.vp-pill:focus-visible { outline: 2px solid var(--vpm-primary); outline-offset: 2px; }
/* Icon-Pill (Reload): nahezu quadratisch, gleiche Höhe wie die Text-Pill */
.vp-pill-icon { width: 34px; padding: 7px 0; font-size: .95em; }
.vp-pill-blue  { color: var(--vpm-primary); border-color: var(--vpm-primary-border); background: var(--vpm-primary-soft); }
.vp-pill-blue:hover  { background: color-mix(in srgb, var(--vpm-primary) 20%, transparent); border-color: var(--vpm-primary); }
.vp-pill-green { color: var(--vpm-success); border-color: color-mix(in srgb, var(--vpm-success) 30%, transparent); background: color-mix(in srgb, var(--vpm-success) 9%, transparent); }
.vp-pill-green:hover { background: color-mix(in srgb, var(--vpm-success) 20%, transparent); border-color: var(--vpm-success); }
.vp-pill-amber { color: var(--vpm-warning); border-color: color-mix(in srgb, var(--vpm-warning) 30%, transparent); background: color-mix(in srgb, var(--vpm-warning) 9%, transparent); }
.vp-pill-amber:hover { background: color-mix(in srgb, var(--vpm-warning) 20%, transparent); border-color: var(--vpm-warning); }
.vp-pill-amber.has-info { animation: vp-pulse 2.5s ease-in-out infinite; }
@keyframes vp-pulse {
  0%,100% { box-shadow: 0 0 0 0 color-mix(in srgb, var(--vpm-warning) 40%, transparent); }
  50%      { box-shadow: 0 0 0 5px color-mix(in srgb, var(--vpm-warning) 0%, transparent); }
}
@keyframes vpm-spin {
  0%   { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}
@keyframes vpm-spin-ccw {
  0%   { transform: rotate(0deg); }
  100% { transform: rotate(-360deg); }
}
.vp-pill-reloading {
  background: color-mix(in srgb, var(--vpm-success) 25%, transparent) !important;
  color: var(--vpm-success) !important;
  border-color: color-mix(in srgb, var(--vpm-success) 60%, transparent) !important;
}
.vp-pill-reloading .vp-reload-icon {
  animation: vpm-spin-ccw 0.8s linear !important;
}

/* ── Smart hints bar (Status-Pills) ── */
.vp-hints {
  display: flex; gap: 8px; flex-wrap: wrap;
  padding: 10px 18px 8px;
  min-height: 0;
}
.vp-hints:empty { display: none; }
.vp-hint {
  display: inline-flex; align-items: center; gap: 6px;
  font-size: .74em; font-weight: 600; border-radius: var(--vpm-radius-pill);
  padding: 4px 11px; white-space: nowrap;
}
.vp-hint::before {
  content: ''; width: 7px; height: 7px; border-radius: 50%;
  background: currentColor; flex-shrink: 0; opacity: .9;
}
.vp-hint-red    { background: color-mix(in srgb, var(--vpm-error) 12%, transparent);  color: var(--vpm-error);   border: 1px solid color-mix(in srgb, var(--vpm-error) 20%, transparent); }
.vp-hint-yellow { background: color-mix(in srgb, var(--vpm-warning) 12%, transparent); color: var(--vpm-warning); border: 1px solid color-mix(in srgb, var(--vpm-warning) 20%, transparent); }
.vp-hint-blue   { background: color-mix(in srgb, var(--vpm-primary) 12%, transparent); color: var(--vpm-primary); border: 1px solid color-mix(in srgb, var(--vpm-primary) 20%, transparent); }
.vp-hint-green  { background: color-mix(in srgb, var(--vpm-success) 12%, transparent);  color: var(--vpm-success); border: 1px solid color-mix(in srgb, var(--vpm-success) 20%, transparent); }
.vp-hint-holiday { background: color-mix(in srgb, var(--vpm-info) 14.000000000000002%, transparent); color: var(--vpm-info); border: 1px solid color-mix(in srgb, var(--vpm-info) 30%, transparent); font-weight: 700; }

/* ══ TABLE ═══════════════════════════════════════════════════════════════ */
/* table-layout:fixed => alle Tages-Spalten exakt gleich breit, unabhängig
   vom Textinhalt. Die Zeitspalte (#) hat eine eigene feste Breite. */
.vp-table { width: 100%; table-layout: fixed; border-collapse: separate; border-spacing: 4px 6px; padding: 8px 12px 12px; }
.vp-table th {
  padding: 6px 3px 10px; text-align: center;
  font-size: 0.72em; font-weight: 700; text-transform: uppercase;
  letter-spacing: .6px; color: var(--vpm-text);
  background: transparent; line-height: 1.3;
}
/* Alle 5 Tages-Spalten teilen sich die Restbreite zu gleichen Teilen */
.vp-table th:not(.vp-th-num),
.vp-table td:not(.vp-td-num) { width: calc((100% - 50px) / 5); }
.vp-th-num { width: 50px; min-width: 50px; }
.vp-th-day  { display: block; font-size: .92em; color: var(--vpm-text); }
.vp-th-date { display: block; font-size: .82em; color: var(--vpm-text-muted); font-weight: 600;
              text-transform: none; letter-spacing: 0; margin-top: 2px; }
.vp-today-pill {
  display: inline-flex; flex-direction: column; align-items: center; gap: 1px;
  background: linear-gradient(135deg, var(--vpm-primary), var(--vpm-primary-2));
  color: var(--vpm-on-primary); border-radius: 10px; padding: 5px 12px;
  font-weight: 800; font-size: .82em; text-transform: uppercase; letter-spacing: .5px;
  box-shadow: none;
}
.vp-today-date { font-size: .8em; font-weight: 500; opacity: .9; text-transform: none; letter-spacing: 0; }

.vp-table td { padding: 0; text-align: center; vertical-align: middle; background: transparent; }
.vp-td-num  { width: 50px; min-width: 50px; padding: 3px 4px; }
.vp-snum    { font-size: .92em; font-weight: 800; color: var(--vpm-text); line-height: 1.25; }
.vp-stime   { font-size: .66em; font-weight: 600; color: var(--vpm-text-muted); margin-top: 1px; white-space: nowrap; }
.vp-today-col td,
.vp-today-col    { background: color-mix(in srgb, var(--vpm-primary) 5%, transparent) !important; border-radius: var(--vpm-radius-tile); }

/* ── Tiles ── */
/* Ruhiges Grunddesign: dezenter Hintergrund, Status als linker Rand + Punkt
   statt vollflächiger Farbe. Weniger visuelles Rauschen, klare Hierarchie. */
.vp-tile {
  position: relative;
  box-sizing: border-box;
  width: 100%; max-width: 100%;
  border-radius: var(--vpm-radius-tile); padding: 6px 7px 6px 11px;
  font-size: var(--vpm-lesson-font-size, .95em); font-family: var(--vpm-lesson-font-family, inherit);
  font-weight: 600; color: var(--vpm-text);
  height: auto; min-height: 58px; max-height: none;
  display: flex; align-items: center; justify-content: center;
  flex-direction: column;
  transition: transform .15s, box-shadow .15s;
  background: transparent;
  border: 1px solid var(--vpm-hairline);
  line-height: 1.2; text-align: center;
  /* Allow large text to wrap and grow the tile without widening the column. */
  overflow: hidden;
  word-break: break-word;
  overflow-wrap: anywhere;
  hyphens: auto;
}
/* kleiner Statuspunkt oben rechts */
.vp-tile.vp-normal::after,
.vp-tile.vp-sub::after,
.vp-tile.vp-cancelled::after,
.vp-tile.vp-supervision::after {
  content: ''; position: absolute; top: 6px; right: 6px;
  width: 6px; height: 6px; border-radius: 50%;
}
.vp-tile.vp-teacher-tile {
  height: auto; min-height: 68px; max-height: none;
  padding: 5px 5px 5px 11px;
  hyphens: none;
  word-break: normal;
}
.vp-tile.vp-teacher-tile > span.vp-tile-fach {
  font-size: 1em; font-weight: 700;
  line-height: 1.15;
  overflow-wrap: anywhere;
  max-width: 100%;
}
.vp-tile.vp-empty {
  background: transparent !important;
  border: 1px solid transparent !important;
  color: transparent;
  cursor: default;
  pointer-events: none;
}
  color: transparent;
}
.vp-tile-class {
  font-size: .6em; font-weight: 600;
  color: var(--vpm-text-muted);
  line-height: 1.1; margin-top: 1px;
  white-space: nowrap;
}
.vp-tile-room {
  font-size: .55em; font-weight: 400;
  color: var(--vpm-text-faint);
  line-height: 1.1;
  white-space: nowrap;
}
.vp-today-col .vp-tile.vp-empty {
  background: transparent;
  border: 1px dashed color-mix(in srgb, var(--vpm-primary) 18%, transparent);
}
/* NORMAL: neutral, geschlossener Rahmen und dezenter grüner Statuspunkt */
.vp-tile.vp-normal {
  background: var(--vpm-tile-normal) !important;
  color: var(--vpm-tile-normal-color) !important;
  border-left: 1px solid var(--vpm-hairline);
}
.vp-tile.vp-normal::after { background: var(--vpm-c-normal); opacity: .8; }
.vp-tile.vp-today-tile { background: color-mix(in srgb, var(--vpm-primary) 14.000000000000002%, transparent); color: var(--vpm-text); }
/* VERTRETUNG: leichte amber-Tönung + linker Rand + Punkt */
.vp-change-label { display:block; font-size:10px; line-height:1.3; font-weight:500; }
.vp-tile.vp-sub {
  background: var(--vpm-tile-sub) !important;
  color: var(--vpm-tile-sub-color) !important;
  border: 1px solid var(--vpm-tile-sub-border);
  border-left: 3px solid var(--vpm-c-sub);
  font-weight: 700;
}
.vp-tile.vp-sub::after { background: var(--vpm-c-sub); }
/* AUFSICHT: violette Tönung */
.vp-tile.vp-supervision {
  background: color-mix(in srgb, var(--vpm-info) 10%, transparent);
  color: var(--vpm-info);
  border: 1px solid color-mix(in srgb, var(--vpm-info) 20%, transparent);
  border-left: 3px solid var(--vpm-c-holiday);
  font-weight: 700;
}
.vp-tile.vp-supervision::after { background: var(--vpm-c-holiday); }
.vp-dayinfo-tr td { padding: 3px 4px; vertical-align: middle; }
.vp-dayinfo-num { color: var(--vpm-primary); text-align: center; font-size: 14px; }
/* The td is a positioning context with a fixed height; the info pill is
   absolutely positioned inside it so its text can NEVER widen the column. */
.vp-dayinfo-td { position: relative; height: 26px; padding: 3px 4px; }
.vp-dayinfo-cell {
  position: absolute; inset: 3px 4px;
  display: flex; align-items: center; gap: 4px;
  background: var(--vpm-primary-soft); color: var(--vpm-primary);
  border: 1px solid var(--vpm-primary-border); border-radius: 6px;
  padding: 0 6px; font-size: 10.5px; line-height: 1.2;
  cursor: pointer; overflow: visible;
  transition: border-color .15s ease;
}
.vp-dayinfo-cell:hover { background: color-mix(in srgb, var(--vpm-primary) 20%, transparent); border-color: var(--vpm-primary); }
.vp-dayinfo-ico { flex: 0 0 auto; font-size: 11px; }
.vp-dayinfo-txt {
  flex: 1 1 auto; min-width: 0;
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
/* Custom hover tooltip — shows the full info text on hover */
.vp-dayinfo-tooltip {
  position: absolute; bottom: calc(100% + 6px); left: 50%; transform: translateX(-50%);
  z-index: 50; min-width: 120px; max-width: 240px; width: max-content;
  background: var(--vpm-popup-bg); color: var(--vpm-text);
  border: 1px solid color-mix(in srgb, var(--vpm-primary) 50%, transparent); border-radius: 8px;
  padding: 7px 10px; font-size: 11px; line-height: 1.35;
  white-space: normal; text-align: left;
  box-shadow: 0 6px 24px rgba(0,0,0,0.5);
  opacity: 0; visibility: hidden; pointer-events: none;
  transition: opacity .15s ease;
}
.vp-dayinfo-tooltip::after {
  content: ''; position: absolute; top: 100%; left: 50%; transform: translateX(-50%);
  border: 6px solid transparent; border-top-color: var(--vpm-popup-bg);
}
.vp-dayinfo-cell:hover .vp-dayinfo-tooltip { opacity: 1; visibility: visible; }
/* Day heading inside the info popup */
.vp-info-day-head {
  font-size: 13px; font-weight: 700; color: var(--vpm-primary);
  margin: 0 0 8px; padding-bottom: 6px;
  border-bottom: 1px solid var(--vpm-border);
}
/* AUSFALL: dezente rote Tönung, linker Rand, Punkt — kein knallrotes Rechteck */
.vp-tile.vp-cancelled {
  background: var(--vpm-tile-cancelled) !important;
  color: var(--vpm-tile-cancelled-color) !important;
  border: 1px solid var(--vpm-tile-cancelled-border);
  border-left: 3px solid var(--vpm-c-cancel);
  font-weight: 700;
  line-height: 1.15;
}
.vp-tile.vp-cancelled::after { background: var(--vpm-c-cancel); }
.vp-today-col .vp-tile.vp-cancelled { background: var(--vpm-tile-cancelled) !important; }
/* AKTUELLE STUNDE: klar hervorgehoben, dezenter blauer Glow (kein Überglühen) */
.vp-tile.vp-current {
  background: linear-gradient(135deg, color-mix(in srgb, var(--vpm-primary) 22%, transparent), color-mix(in srgb, var(--vpm-primary) 18%, transparent)) !important;
  color: var(--vpm-text) !important; font-weight: 800;
  border: 1px solid color-mix(in srgb, var(--vpm-primary) 50%, transparent) !important;
  border-left: 3px solid var(--vpm-c-current) !important;
  box-shadow: none !important;
}
.vp-tile.vp-current::after {
  content: ''; position: absolute; top: 6px; right: 6px;
  width: 7px; height: 7px; border-radius: 50%;
  background: var(--vpm-c-current);
  box-shadow: 0 0 0 0 color-mix(in srgb, var(--vpm-primary) 60%, transparent);
  animation: vp-dot-pulse 2s ease-in-out infinite;
}
@keyframes vp-dot-pulse {
  0%,100% { box-shadow: 0 0 0 0 color-mix(in srgb, var(--vpm-primary) 50%, transparent); }
  50%      { box-shadow: 0 0 0 5px color-mix(in srgb, var(--vpm-primary) 0%, transparent); }
}
.vp-tile-clickable { cursor: pointer; }
.vp-tile-clickable:hover { transform: translateY(-1px); box-shadow: 0 6px 16px rgba(0,0,0,0.25); }
.vp-tile-clickable:focus-visible { outline: 2px solid var(--vpm-c-current); outline-offset: 2px; }

/* ── Pause row (dezent, wenig Platz) ── */
.vp-pause-tr td { padding: 2px 0; background: transparent !important; }
.vp-pause-cell {
  text-align: center; color: var(--vpm-text-faint); font-size: .72em;
  padding: 5px 0; font-weight: 500;
  background: transparent;
  border-top: 2px solid var(--vpm-divider);
  border-bottom: none;
  letter-spacing: 0.3px;
}

/* ══ LEGEND (kompakte Status-Pills) ══════════════════════════════════════ */
.vp-legend {
  display: flex; gap: 8px; flex-wrap: wrap;
  padding: 10px 16px 14px; font-size: .72em;
  border-top: 2px solid var(--vpm-divider);
}
.vp-legend-item {
  display: flex; align-items: center; gap: 6px; color: var(--vpm-text-muted);
  background: color-mix(in srgb, var(--vpm-text) 4%, transparent); border-radius: var(--vpm-radius-pill);
  padding: 4px 10px;
}
.vp-ldot { width: 8px; height: 8px; border-radius: 50%; }
.vp-ldot-today   { background: var(--vpm-c-current); }
.vp-ldot-sub     { background: var(--vpm-c-sub); }
.vp-ldot-cancel  { background: var(--vpm-c-cancel); }
.vp-ldot-current { background: var(--vpm-c-current); box-shadow: 0 0 5px color-mix(in srgb, var(--vpm-primary) 60%, transparent); }
.vp-lbl-today, .vp-lbl-sub, .vp-lbl-cancel, .vp-lbl-current { color: var(--vpm-text-muted); font-weight: 600; }

/* ══ MOBILE ══════════════════════════════════════════════════════════════ */
.vp-desktop { display: block; }
.vp-mobile  { display: none;  }
@media (max-width: 600px) {
  .vp-desktop { display: none;  }
  .vp-mobile  { display: block; }
}

/* Day tabs */
.vp-mob-tabs {
  display: flex; gap: 3px; padding: 8px 10px 5px;
}
.vp-mob-tab {
  flex: 1; border: none; border-radius: 9px;
  background: var(--vpm-hover); color: var(--vpm-text-faint);
  font-size: .72em; font-weight: 700; cursor: pointer;
  font-family: inherit; transition: all .15s;
  text-transform: uppercase; letter-spacing: .3px;
  display: flex; flex-direction: column; align-items: center;
  gap: 1px; padding: 7px 3px;
}
.vp-mob-tab:hover { background: var(--vpm-border-strong); color: var(--vpm-text-muted); }
.vp-mob-tab-active { background: linear-gradient(135deg,var(--vpm-primary),var(--vpm-primary-2)) !important; color: var(--vpm-on-primary) !important; box-shadow: 0 2px 8px color-mix(in srgb, var(--vpm-primary) 40%, transparent); }
.vp-mob-tab-day  { font-size: .85em; font-weight: 800; line-height: 1.2; }
.vp-mob-tab-date { font-size: .7em;  font-weight: 500; opacity: .8; line-height: 1.2; }

/* Mobile lesson rows */
.vp-mob-lesson {
  display: flex; align-items: center; gap: 10px;
  padding: 9px 14px; border-bottom: 1px solid var(--vpm-hairline);
  transition: background .12s;
}
.vp-mob-lesson:last-child { border-bottom: none; }
.vp-mob-sub       { background: color-mix(in srgb, var(--vpm-warning) 8%, transparent); border-left: 3px solid var(--vpm-c-sub); }
.vp-mob-cancelled { background: color-mix(in srgb, var(--vpm-error) 8%, transparent);  border-left: 3px solid var(--vpm-c-cancel); }
.vp-mob-current   { background: color-mix(in srgb, var(--vpm-primary) 10%, transparent); border-left: 3px solid var(--vpm-c-current); }
.vp-mob-empty     { opacity: .4; }
.vp-mob-left { display: flex; flex-direction: column; align-items: center; min-width: 42px; }
.vp-mob-left-current .vp-mob-num  { color: var(--vpm-success) !important; }
.vp-mob-left-current .vp-mob-time { color: var(--vpm-success) !important; }
.vp-mob-num  { font-size: .88em; font-weight: 800; color: var(--vpm-text); line-height: 1.2; }
.vp-mob-time { font-size: .64em; font-weight: 600; color: var(--vpm-text-muted); margin-top: 1px; white-space: nowrap; }
.vp-mob-subj {
  flex: 1; min-width: 0; overflow-wrap: anywhere;
  font-size: var(--vpm-lesson-font-size, .92em); font-family: var(--vpm-lesson-font-family, inherit); font-weight: 600; color: var(--vpm-tile-normal-color);
  background: var(--vpm-tile-normal); border-radius: 8px;
  padding: 8px 12px; text-align: center; line-height: 1.3;
}
.vp-mob-meta { font-size: .72em; font-weight: 400; opacity: 0.7; margin-top: 2px; }
.vp-mob-subj-sub      { background: var(--vpm-tile-sub) !important; color: var(--vpm-tile-sub-color) !important; }
.vp-mob-subj-cancelled{ background: var(--vpm-tile-cancelled) !important; color: var(--vpm-tile-cancelled-color) !important; font-weight: 700; }
.vp-mob-subj-current  { background: var(--vpm-tile-current) !important; color: var(--vpm-tile-current-color) !important; font-weight: 800; box-shadow: inset 0 0 0 1px var(--vpm-tile-current-border); }
.vp-mob-subj-empty    { background: var(--vpm-tile-empty) !important; color: var(--vpm-text-faint) !important; }
.vp-mob-pause-row {
  text-align: center; padding: 7px 14px;
  border-top: 2px solid var(--vpm-divider);
  border-bottom: 2px solid var(--vpm-divider);
  background: var(--vpm-primary-soft);
  color: var(--vpm-primary); font-size: .74em; font-style: italic; font-weight: 600;
}
.vp-mob-clickable { cursor: pointer; }
.vp-mob-clickable:hover { filter: brightness(1.1); }

/* ══ POPUPS ══════════════════════════════════════════════════════════════ */
.vp-popup-overlay {
  position: fixed; inset: 0; background: rgba(0,0,0,.65);
  z-index: 9998; backdrop-filter: blur(3px);
  will-change: transform;
}
.vp-popup {
  position: fixed; top: 50%; left: 50%; transform: translate(-50%,-50%);
  background: var(--vpm-popup-bg); border-radius: var(--vpm-radius-popup);
  box-shadow: var(--vpm-shadow-popup);
  max-width: 440px; width: calc(100% - 32px); z-index: 9999;
  border: 1px solid var(--vpm-border); color: var(--vpm-text); overflow: hidden;
  max-height: 85vh; display: flex; flex-direction: column;
  animation: none;
}
@keyframes vp-popup-in { from { opacity: 0; transform: translate(-50%,-48%); } to { opacity: 1; transform: translate(-50%,-50%); } }
/* ── Popup: einheitliches Design-System (Normal / Aktuell / Vertretung / Ausfall) ── */
.vp-popup-title {
  padding: 20px 22px 14px;
  border-bottom: 1px solid color-mix(in srgb, var(--vpm-text) 6%, transparent);
  display: flex; flex-direction: column; gap: 6px;
}
.vp-detail-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
.vp-detail-head-left { display: flex; flex-direction: column; gap: 6px; }
.vp-detail-num    { font-size: .68em; font-weight: 700; color: var(--vpm-text-muted); text-transform: uppercase; letter-spacing: .6px; }
.vp-detail-fach   { font-size: 1.7em; font-weight: 800; color: var(--vpm-text); letter-spacing: -0.5px; line-height: 1; }
.vp-detail-headtime { font-size: .86em; font-weight: 500; color: var(--vpm-text-muted); }
.vp-detail-badge  { font-size: .7em; font-weight: 700; padding: 5px 11px; border-radius: 999px; white-space: nowrap; }
.vp-detail-now    { background: var(--vpm-primary-soft); color: var(--vpm-primary); border: 1px solid var(--vpm-primary-border); }

/* Detail-Grid: Icon + Label + Wert als Blöcke */
.vp-detail-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; padding: 14px 18px 4px; }
.vp-detail-cell {
  background: var(--vpm-surface); border: 1px solid var(--vpm-border);
  border-radius: var(--vpm-radius-surface); padding: 11px 13px;
  display: flex; flex-direction: column; gap: 5px;
}
.vp-detail-cell-top { display: flex; align-items: center; gap: 7px; }
.vp-detail-icon   { font-size: 1em; width: 20px; text-align: center; flex-shrink: 0; }
.vp-detail-label  { font-size: .66em; font-weight: 700; color: var(--vpm-text-faint); text-transform: uppercase; letter-spacing: .6px; }
.vp-detail-val    { font-size: .98em; font-weight: 600; color: var(--vpm-text); word-break: break-word; }
.vp-detail-info-row {
  display: flex; align-items: flex-start; gap: 9px;
  margin: 8px 18px 0; padding: 11px 13px;
  background: color-mix(in srgb, var(--vpm-warning) 8%, transparent); border: 1px solid color-mix(in srgb, var(--vpm-warning) 20%, transparent); border-radius: 12px;
}
.vp-detail-info-row .vp-detail-val { font-weight: 500; font-size: .9em; }
.vp-detail-empty  { padding: 18px 22px; color: var(--vpm-text-faint); font-size: .88em; text-align: center; }

.vp-popup-footer  { padding: 16px 18px 18px; text-align: right; border-top: 1px solid var(--vpm-border); }
.vp-popup-btn     { background: var(--vpm-primary); color: var(--vpm-on-primary); border: none; border-radius: var(--vpm-radius-btn); padding: 10px 24px; cursor: pointer; font-size: .9em; font-weight: 600; font-family: inherit; transition: background .2s, transform .2s; min-height: 42px; }
.vp-popup-btn:hover { background: var(--vpm-primary-2); transform: translateY(-1px); }
.vp-popup-btn:active { transform: scale(.98); }
.vp-popup-btn:focus-visible { outline: 2px solid color-mix(in srgb, var(--vpm-primary) 50%, transparent); outline-offset: 2px; }

/* Aktuelle Stunde: dezenter blauer Akzentrahmen */
.vp-popup-current { border-color: color-mix(in srgb, var(--vpm-primary) 45%, transparent) !important; box-shadow: 0 0 0 1px color-mix(in srgb, var(--vpm-primary) 25%, transparent), 0 20px 60px rgba(0,0,0,.6) !important; }

/* Status-Popups (Ausfall/Vertretung): kompakt, zentriert, Akzent statt Vollfläche */
.vp-status-body {
  display: flex; flex-direction: column; align-items: center; gap: 10px;
  text-align: center; padding: 30px 24px 18px;
}
.vp-status-badge {
  display: inline-flex; align-items: center; gap: 7px;
  font-size: .82em; font-weight: 800; letter-spacing: .5px; text-transform: uppercase;
  padding: 7px 16px; border-radius: 999px;
}
.vp-status-badge-cancel { background: color-mix(in srgb, var(--vpm-error) 14.000000000000002%, transparent); color: var(--vpm-error); border: 1px solid color-mix(in srgb, var(--vpm-error) 40%, transparent); }
.vp-status-badge-sub    { background: color-mix(in srgb, var(--vpm-warning) 14.000000000000002%, transparent); color: var(--vpm-warning); border: 1px solid color-mix(in srgb, var(--vpm-warning) 40%, transparent); }
/* Statuspunkt in Badges (ersetzt Emojis) */
.vp-status-dot { width: 8px; height: 8px; border-radius: 50%; background: currentColor; flex-shrink: 0; display: inline-block; }
.vp-detail-badge { display: inline-flex; align-items: center; gap: 6px; }
.vp-status-fach    { font-size: 2em; font-weight: 800; color: var(--vpm-text); letter-spacing: -0.5px; line-height: 1; margin-top: 2px; }
.vp-status-teacher { font-size: 1.05em; font-weight: 600; color: var(--vpm-text); }
.vp-status-meta    { font-size: .9em; font-weight: 500; color: var(--vpm-text-muted); line-height: 1.55; }

.vp-popup-ausfall { border-color: color-mix(in srgb, var(--vpm-error) 50%, transparent) !important; box-shadow: 0 0 0 1px color-mix(in srgb, var(--vpm-error) 25%, transparent), 0 20px 60px color-mix(in srgb, var(--vpm-error) 18%, transparent) !important; }

.vp-popup-sub { border-color: color-mix(in srgb, var(--vpm-warning) 45%, transparent) !important; box-shadow: 0 0 0 1px color-mix(in srgb, var(--vpm-warning) 22%, transparent), 0 20px 60px color-mix(in srgb, var(--vpm-warning) 16%, transparent) !important; }

/* ── Info popup (modernes Informations-Panel) ── */
.vp-info-popup-title {
  padding: 18px 20px 6px; font-size: 1.12em; font-weight: 800; color: var(--vpm-text);
  display: flex; align-items: center; gap: 10px; flex-shrink: 0;
  letter-spacing: -0.3px;
}
.vp-info-popup-title::before {
  content: 'i'; display: inline-flex; align-items: center; justify-content: center;
  width: 30px; height: 30px; flex-shrink: 0; font-size: .8em; font-weight: 800; font-style: italic;
  background: var(--vpm-primary-soft); color: var(--vpm-primary);
  border: 1px solid var(--vpm-primary-border); border-radius: 9px;
}
#info-popup-content { overflow-y: auto; flex: 1; padding-bottom: 6px; }
/* Dünne, dezente Scrollbar passend zum Dark-Theme */
#info-popup-content { scrollbar-width: thin; scrollbar-color: color-mix(in srgb, var(--vpm-text) 18%, transparent) transparent; }
#info-popup-content::-webkit-scrollbar { width: 7px; }
#info-popup-content::-webkit-scrollbar-thumb { background: color-mix(in srgb, var(--vpm-text) 16%, transparent); border-radius: 999px; }
#info-popup-content::-webkit-scrollbar-thumb:hover { background: color-mix(in srgb, var(--vpm-text) 26%, transparent); }
#info-popup-content::-webkit-scrollbar-track { background: transparent; }
/* Tages-Überschrift unter dem Titel */
.vp-info-day-head {
  font-size: .82em; font-weight: 600; color: var(--vpm-text-muted);
  padding: 0 20px 12px; margin: 0;
  border-bottom: 1px solid var(--vpm-border);
}
.vp-info-section { padding: 14px 20px 4px; }
.vp-info-section-label {
  font-size: .66em; font-weight: 700; text-transform: uppercase;
  letter-spacing: .9px; color: var(--vpm-text-faint); margin-bottom: 8px;
}
/* Info-Einträge: leicht, ohne schweren Rahmen — nur Bullet + Text + Hover */
.vp-info-entry {
  display: flex; gap: 11px; align-items: flex-start;
  padding: 9px 10px; margin-bottom: 2px;
  background: transparent; border: none; border-radius: 10px;
  font-size: .9em; color: var(--vpm-text); line-height: 1.5;
  transition: background .15s;
}
.vp-info-entry:hover { background: var(--vpm-hover); }
.vp-info-entry::before {
  content: ''; flex-shrink: 0; margin-top: .55em;
  width: 6px; height: 6px; border-radius: 50%;
  background: var(--vpm-primary);
}
.vp-info-none {
  padding: 22px 20px; color: var(--vpm-text-faint);
  font-size: .88em; text-align: center;
}
.hidden { display: none !important; }

/* ══ ACCESSIBILITY ═══════════════════════════════════════════════════════ */
/* Etwas kräftigere Statuspunkte im Light-Mode für ausreichenden Kontrast */
@media (prefers-color-scheme: light) {
  .vp-tile.vp-normal::after,
  .vp-tile.vp-sub::after,
  .vp-tile.vp-cancelled::after,
  .vp-tile.vp-supervision::after { opacity: 1; }
}
@media (prefers-reduced-motion: reduce) {
  * { animation-duration: .001ms !important; animation-iteration-count: 1 !important; transition-duration: .001ms !important; }
  .vp-pill-amber.has-info,
  .vp-tile.vp-current::after { animation: none !important; }
}
</style>
<ha-card>${this._dataStatus(entity)}

  <!-- ── Header ── -->
  <div class="vp-hdr">
    <div class="vp-hdr-icon"><svg viewBox="0 0 24 24" width="22" height="22" fill="var(--vpm-on-primary)" aria-hidden="true"><path d="M19 3h-1V1h-2v2H8V1H6v2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2m0 16H5V9h14zm0-12H5V5h14z"/></svg></div>
    <div class="vp-hdr-body">
      <div class="vp-hdr-top">
        <span class="vp-hdr-title">${title}</span>
        ${className ? `<span class="vp-hdr-class">${t.classLabel} ${className}</span>` : ''}
      </div>
      <div class="vp-hdr-sub">
        <span class="vp-hdr-kw">KW ${kwNum} · ${weekOffset === 0 ? t.today.replace('Heute','') || 'Aktuell' : weekOffset === 1 ? t.nextWeek.replace(' →','') : t.nextWeek.replace(' →','') + '+'} · ${headerDateStr}${weekOffset === 0 ? ` <span class="dc-heute-inline" id="dcHeuteInline">· ${t.today} · ${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}</span>` : ''}</span>
        ${headerCancelCount > 0 ? `<span class="vp-hdr-ausfall">${headerCancelCount}× ${t.cancelled}</span>` : ''}
      </div>
    </div>
    <div class="vp-hdr-spacer"></div>
    <div class="vp-hdr-actions">
      ${weekOffset === 0
        ? `<button class="vp-pill vp-pill-blue" data-vpm="next-week">${t.nextWeek}</button>`
        : `<button class="vp-pill vp-pill-green" data-vpm="cur-week">${t.currentWeek}</button>`}
      ${reloadEntity
        ? `<button class="vp-pill vp-pill-icon${this._reloading ? ' vp-pill-reloading' : ''}" data-vpm="reload" title="${t.refresh || 'Aktualisieren'}"><span class="vp-reload-icon" style="display:inline-block">↺</span></button>`
        : ''}
    </div>
  </div>

  <!-- ── Smart hints bar ── -->
  <div class="vp-hints">${smartHints.join('')}</div>

  <!-- ── Table (desktop) / Tabs (mobile) ── -->
  <div class="vp-desktop">${tableHtml}</div>
  <div class="vp-mobile">${mobileHtml}</div>

  <!-- ── Legend ── -->
  <div class="vp-legend">
    <div class="vp-legend-item"><span class="vp-ldot vp-ldot-today"></span><span class="vp-lbl-today">${t.today}</span></div>
    <div class="vp-legend-item"><span class="vp-ldot vp-ldot-sub"></span><span class="vp-lbl-sub">${t.sub}</span></div>
    <div class="vp-legend-item"><span class="vp-ldot vp-ldot-cancel"></span><span class="vp-lbl-cancel">${t.cancelled}</span></div>
    <div class="vp-legend-item"><span class="vp-ldot vp-ldot-current"></span><span class="vp-lbl-current">${t.now}</span></div>
  </div>

</ha-card>

<!-- ── Lesson detail popup ── -->
<div id="popup-overlay" class="vp-popup-overlay hidden"></div>
<div id="popup" class="vp-popup hidden">
  <div id="popup-title" class="vp-popup-title">Details</div>
  <div id="popup-content"></div>
  <div class="vp-popup-footer"><button class="vp-popup-btn" data-vpm="close">${t.close}</button></div>
</div>

<!-- ── Info popup ── -->
<div id="info-popup-overlay" class="vp-popup-overlay hidden"></div>
<div id="info-popup" class="vp-popup hidden">
  <div class="vp-info-popup-title">${(t.infoTitle || 'Zusatzinformationen').replace(/^[^\p{L}]+/u, '')}</div>
  <div id="info-popup-content"></div>
  <div class="vp-popup-footer"><button class="vp-popup-btn" data-vpm="close-info">${t.close}</button></div>
</div>`;

    // ── Restore popup if it was open before this render ──────────────────
    // NOTE: popup state is managed separately via _popupOpen/_popupData
    // _render() never restores popups — user must re-click to open them
  }

  disconnectedCallback() {
    if (this._timeInterval) { clearInterval(this._timeInterval); this._timeInterval = null; }
  }
}

customElements.define('vpmobile24-card', VpMobile24Card);
window.customCards = window.customCards || [];
window.customCards.push({ type:'vpmobile24-card', name:'VpMobile24 Card', description:'Wochenstundenplan', preview:true });

// ── VpMobile24 Current Lesson Card v2.5.6 ────────────────────────────────
class VpMobile24CurrentCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this._config = {};
    this._timer  = null;
  }

  _getTheme() {
    const n = (this._config && this._config.theme) || 'ha_default';
    return VpMobile24Card._THEMES[n] || VpMobile24Card._THEMES.ha_default;
  }

  static getStubConfig() {
    return {
      entity:       'sensor.vpmobile24_aktueller_unterricht',
      next_entity:  'sensor.vpmobile24_naechste_stunde',
      week_entity:  'sensor.vpmobile24_wochentabelle',
      title:        '',
      show_progress:   true,
      show_countdown:  true,
      show_next:       true,
      show_teacher:    true,
      show_room:       true,
      show_day_info:   true,
    };
  }

  static getConfigForm() {
    return {
      schema: [
        { name: 'entity',      required: true,  selector: { entity: { filter: [{ integration: 'vpmobile24' }] } } },
        { name: 'next_entity', required: false, selector: { entity: { filter: [{ integration: 'vpmobile24' }] } } },
        { name: 'week_entity', required: false, selector: { entity: { filter: [{ integration: 'vpmobile24' }] } } },
        { name: 'title',       default: 'Aktueller Unterricht', selector: { text: { type: 'text' } } },
        { name: 'theme', default: 'ha_default', selector: { select: { options: [
          ...VpMobile24Card._themeSelectOptions(),
        ]}}},
        { name: 'show_progress',  default: true, selector: { boolean: {} } },
        { name: 'show_countdown', default: true, selector: { boolean: {} } },
        { name: 'show_next',      default: true, selector: { boolean: {} } },
        { name: 'show_teacher',   default: true, selector: { boolean: {} } },
        { name: 'show_room',      default: true, selector: { boolean: {} } },
        { name: 'show_day_info',  default: true, selector: { boolean: {} } },
      ],
      computeLabel: (s) => {
        const lang = document.querySelector('home-assistant')?._hass?.language?.substring(0,2) || 'de';
        const L = {
          de: { entity:'Aktueller-Unterricht-Sensor', next_entity:'Nächste-Stunde-Sensor',
                week_entity:'Stundenplan-Sensor (für Tagesinfos)', title:'Kartentitel',
                show_progress:'Fortschrittsbalken', show_countdown:'Countdown',
                show_next:'Nächste Stunde', show_teacher:'Lehrer', show_room:'Raum', show_day_info:'Tagesinfos' },
          en: { entity:'Current Lesson Sensor', next_entity:'Next Lesson Sensor',
                week_entity:'Schedule Sensor (for daily info)', title:'Card title',
                show_progress:'Progress bar', show_countdown:'Countdown',
                show_next:'Next lesson', show_teacher:'Teacher', show_room:'Room', show_day_info:'Daily info' },
          fr: { entity:'Capteur cours actuel', next_entity:'Capteur prochain cours',
                week_entity:'Capteur planning (infos du jour)', title:'Titre de la carte',
                show_progress:'Barre de progression', show_countdown:'Compte à rebours',
                show_next:'Prochain cours', show_teacher:'Professeur', show_room:'Salle', show_day_info:'Infos du jour' },
        };
        return (L[lang] || L.de)[s.name] || s.name;
      },
    };
  }

  setConfig(config) {
    if (!config || !config.entity) throw new Error('Entity erforderlich');
    this._config = config;
    if (this._hass) { this._render(); VpMobile24Card._scheduleContrast(this); }
  }

  set hass(hass) {
    this._hass = hass;
    VpMobile24Card._scheduleContrast(this);
    if (this._config) this._render();
    // Auto-update every minute for countdown/progress
    if (!this._timer) {
      this._timer = setInterval(() => { if (this._hass && this._config) this._render(); }, 30000);
    }
  }

  disconnectedCallback() {
    if (this._timer) { clearInterval(this._timer); this._timer = null; }
  }

  getCardSize() { return 3; }
  // Enable resizing in HA's section (grid) view
  getGridOptions() {
    return { rows: 3, columns: 12, min_rows: 2, min_columns: 4 };
  }
  static getGridOptions() {
    return { rows: 3, columns: 12, min_rows: 2, min_columns: 4 };
  }

  // ── Time helpers ─────────────────────────────────────────────────────────
  _parseMins(str) {
    if (!str || !str.includes(':')) return null;
    const [h, m] = str.split(':').map(Number);
    return isNaN(h) || isNaN(m) ? null : h * 60 + m;
  }

  _nowMins() {
    const n = new Date();
    return n.getHours() * 60 + n.getMinutes() + n.getSeconds() / 60;
  }

  // ── Translations for CurrentCard ─────────────────────────────────────────
  _getT() {
    const lang = (this._hass && this._hass.language) ? this._hass.language.substring(0,2).toLowerCase() : 'de';
    const l = ['de','en','fr'].includes(lang) ? lang : 'de';
    return {
      de: {
        currentLesson: 'Aktueller Unterricht', sub: 'Vertretung',
        freePause: 'Freistunde / Pause', beforeSchool: 'Noch kein Unterricht', done: 'Unterricht beendet',
        holiday: 'Schulferien',
        period: 'Stunde', nextLesson: 'Nächste Stunde',
        remaining: 'Noch', startsIn: 'Beginnt in',
        endedAt: 'Unterricht endete um', noLesson: 'Kein Unterricht mehr heute',
        soon: 'Gleich', min: 'Min.', lessons: 'Stunden',
        remaining2: 'verbleibend', cancel: 'Ausfall heute',
        subst: 'Vertretung heute', endAt: 'Ende', next: 'Nächste',
      },
      en: {
        currentLesson: 'Current Lesson', sub: 'Substitution',
        freePause: 'Free Period / Break', beforeSchool: 'No lessons yet', done: 'School ended',
        holiday: 'School Holidays',
        period: 'Period', nextLesson: 'Next Lesson',
        remaining: 'Remaining', startsIn: 'Starts in',
        endedAt: 'School ended at', noLesson: 'No more lessons today',
        soon: 'Soon', min: 'min.', lessons: 'lessons',
        remaining2: 'remaining', cancel: 'cancellation today',
        subst: 'substitution today', endAt: 'End', next: 'Next',
      },
      fr: {
        currentLesson: 'Cours actuel', sub: 'Remplacement',
        freePause: 'Heure libre / Pause', beforeSchool: 'Pas encore de cours', done: 'Cours terminé',
        holiday: 'Vacances scolaires',
        period: 'Heure', nextLesson: 'Prochain cours',
        remaining: 'Reste', startsIn: 'Commence dans',
        endedAt: 'Cours terminé à', noLesson: 'Plus de cours aujourd\'hui',
        soon: 'Bientôt', min: 'min.', lessons: 'heures',
        remaining2: 'restantes', cancel: 'annulation aujourd\'hui',
        subst: 'remplacement aujourd\'hui', endAt: 'Fin', next: 'Prochain',
      },
    }[l];
  }

  _fmtCountdown(mins, tc) {
    const m = Math.max(0, Math.round(mins));
    if (m === 0) return tc.soon;
    if (m < 60)  return m + ' ' + tc.min;
    return Math.floor(m / 60) + 'h ' + (m % 60) + 'min';
  }

  _progress(startMins, endMins, nowMins) {
    if (startMins === null || endMins === null) return 0;
    const total = endMins - startMins;
    if (total <= 0) return 100;
    return Math.min(100, Math.max(0, ((nowMins - startMins) / total) * 100));
  }

  // ── Status detection ──────────────────────────────────────────────────────
  _getStatus(entity, nextEntity, weekEntity) {
    const now    = this._nowMins();
    const attr   = entity ? entity.attributes : {};
    const state  = entity ? (entity.state || '') : '';

    const fachSensor    = attr.fach        || '';
    const zeitStart = attr.zeit_start  || '';
    const zeitEnd   = attr.zeit_ende   || '';
    const zeit      = attr.zeit        || '';
    const lehrer    = attr.lehrer      || '';
    const raum      = attr.raum        || '';
    const stunde    = attr.stunde      || '';
    const isAusfall = attr.ist_ausfall || false;
    const isSub     = attr.ist_vertretung || false;
    const info      = attr.zusatzinfo  || '';

    const startMinsSensor = this._parseMins(zeitStart) ?? this._parseMins(zeit ? zeit.split('-')[0] : '');
    const endMinsSensor   = this._parseMins(zeitEnd)   ?? this._parseMins(zeit ? zeit.split('-')[1] : '');

    // ── Build lesson list from week_entity for live time-based detection ──
    let stundenHeute = [];
    let gesamt = 0, verbleibend = 0, unterrichtsEnde = '', nVertretung = 0;
    if (weekEntity && weekEntity.attributes) {
      const wa = weekEntity.attributes;
      stundenHeute = (wa.stunden_heute || []).filter(s => {
        const f = (s.fach || '').trim();
        return f && f !== '---' && f !== '—' && f !== '-' && !/^[-—–\s]+$/.test(f);
      });
      stundenHeute.forEach(s => {
        gesamt++;
        if (s.ist_vertretung) nVertretung++;
        const endT = (s.zeit || '').split('-')[1] || '';
        if (endT) {
          const endM = this._parseMins(endT);
          if (endM !== null && (!unterrichtsEnde || endM > this._parseMins(unterrichtsEnde))) unterrichtsEnde = endT;
          if (endM !== null && now <= endM) verbleibend++;
        } else if (!s.ist_vorbei) { verbleibend++; }
      });
    }

    // ── Find current lesson from stunden_heute by time ────────────────────
    let currentFromSchedule = null;
    let nextFromSchedule    = null;
    for (const s of stundenHeute) {
      const parts = (s.zeit || '').split('-');
      if (parts.length !== 2) continue;
      const st = this._parseMins(parts[0]);
      const en = this._parseMins(parts[1]);
      if (st === null || en === null) continue;
      if (now >= st && now <= en) {
        currentFromSchedule = { ...s, startMins: st, endMins: en };
      } else if (now < st && !nextFromSchedule) {
        // Skip cancelled lessons as "next lesson"
        if (!s.ist_ausfall && !s.ist_entfall) {
          nextFromSchedule = { ...s, startMins: st, endMins: en };
        }
      }
    }

    // ── Determine fach/details — prefer sensor if active, else use schedule ─
    let fach = fachSensor, startMins = startMinsSensor, endMins = endMinsSensor;
    let lessonSub = isSub, lessonInfo = info, lessonLehrer = lehrer, lessonRaum = raum, lessonStunde = stunde;

    if (currentFromSchedule && (!fach || isAusfall || now > (endMinsSensor ?? -1))) {
      // Sensor is stale — use schedule data
      fach         = currentFromSchedule.fach || '';
      startMins    = currentFromSchedule.startMins;
      endMins      = currentFromSchedule.endMins;
      lessonSub    = !!currentFromSchedule.ist_vertretung;
      lessonInfo   = currentFromSchedule.zusatzinfo || '';
      lessonLehrer = currentFromSchedule.lehrer || '';
      lessonRaum   = currentFromSchedule.raum   || '';
      lessonStunde = currentFromSchedule.stunde  || '';
    }

    // Next lesson — from nextEntity sensor (only if not cancelled) OR from schedule
    const nextEntityValid = nextEntity && nextEntity.attributes.fach && !nextEntity.attributes.ist_ausfall;
    let nextFach   = (nextEntityValid ? nextEntity.attributes.fach   : '') || (nextFromSchedule ? nextFromSchedule.fach   : '');
    let nextZeit   = (nextEntityValid ? nextEntity.attributes.zeit   : '') || (nextFromSchedule ? nextFromSchedule.zeit   : '');
    let nextLehrer = (nextEntityValid ? nextEntity.attributes.lehrer : '') || (nextFromSchedule ? nextFromSchedule.lehrer : '');
    let nextRaum   = (nextEntityValid ? nextEntity.attributes.raum   : '') || (nextFromSchedule ? nextFromSchedule.raum   : '');
    let nextStart  = this._parseMins(nextZeit ? nextZeit.split('-')[0] : '');

    // Determine current state
    const hasCurrentLesson = fach && !isAusfall && startMins !== null && endMins !== null && now >= startMins && now <= endMins;
    // If currentFromSchedule is a cancellation, treat as free period
    const scheduleIsCancelled = currentFromSchedule && (currentFromSchedule.ist_ausfall || currentFromSchedule.ist_entfall);

    if (hasCurrentLesson || (currentFromSchedule && !scheduleIsCancelled)) {
      const useFach = hasCurrentLesson ? fach : (currentFromSchedule ? currentFromSchedule.fach : '');
      const sm = hasCurrentLesson ? startMins : currentFromSchedule.startMins;
      const em = hasCurrentLesson ? endMins   : currentFromSchedule.endMins;
      const useType = (hasCurrentLesson ? lessonSub : !!currentFromSchedule.ist_vertretung) ? 'sub' : 'lesson';
      return {
        type: useType,
        fach: useFach, lehrer: lessonLehrer, raum: lessonRaum,
        stunde: lessonStunde, zeit: (hasCurrentLesson ? zeit : (currentFromSchedule.zeit || '')),
        info: lessonInfo, isSub: hasCurrentLesson ? lessonSub : !!currentFromSchedule.ist_vertretung,
        startMins: sm, endMins: em,
        progress: this._progress(sm, em, now),
        remaining: em - now,
        nextFach, nextZeit, nextLehrer, nextRaum, nextStart,
        gesamt, verbleibend, unterrichtsEnde, nVertretung,
      };
    }

    // No lesson running → check next lesson
    if (nextFach && nextStart !== null && now < nextStart) {
      return {
        type: 'free',
        nextFach, nextZeit, nextLehrer, nextRaum, nextStart,
        remaining: nextStart - now,
        gesamt, verbleibend, unterrichtsEnde, nVertretung,
        fach: '', lehrer: '', raum: '', stunde: '', zeit: '', info: '',
      };
    }

    // End of day
    return {
      type: 'done',
      unterrichtsEnde, gesamt, nVertretung,
      fach: '', lehrer: '', raum: '', stunde: '', zeit: '', info: '',
      nextFach, nextZeit,
    };
  }

  // ── Render ────────────────────────────────────────────────────────────────
  _render() {
    if (!this._hass || !this._config) return;

    const entity     = this._hass.states[this._config.entity];
    const nextEntity = this._config.next_entity    ? this._hass.states[this._config.next_entity]    : null;
    const weekEntity = this._config.week_entity    ? this._hass.states[this._config.week_entity]    : null;
    // Auto-detect holiday entity from entity ID pattern, or use explicit config
    const holidayEntityId = this._config.holiday_entity
      || (this._config.entity ? this._config.entity.replace(/_aktueller_unterricht$/, '_ferien').replace(/_week_table$/, '_ferien') : null);
    const holidayEnt = holidayEntityId ? this._hass.states[holidayEntityId] : null;
    const isHoliday  = !!(holidayEnt && holidayEnt.attributes && holidayEnt.attributes.ist_ferien);
    const holidayName = isHoliday ? (holidayEnt.state || 'Ferien') : '';

    const tc         = this._getT();
    const th         = this._getTheme();
    const rawTitle   = this._config.title || '';
    const title      = (rawTitle === '' || rawTitle === 'Aktueller Unterricht' || rawTitle === 'Current Lesson' || rawTitle === 'Cours actuel')
      ? tc.currentLesson
      : rawTitle;
    const showProg   = this._config.show_progress  !== false;
    const showCount  = this._config.show_countdown !== false;
    const showNext   = this._config.show_next      !== false;
    const showTeach  = this._config.show_teacher   !== false;
    const showRoom   = this._config.show_room      !== false;
    const showDay    = this._config.show_day_info  !== false;

    const s = this._getStatus(entity, nextEntity, weekEntity);

    // ── Colors & icons per type ───────────────────────────────────────────
    // Determine if 'free' is actually before school (>60min until first lesson)
    const isBeforeSchool = s.type === 'free' && s.remaining !== undefined && s.remaining > 60;
    // Monochrome MDI-Icons (statt Emojis)
    const _ic = (p) => '<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true"><path d="' + p + '"/></svg>';
    const MDI = {
      book:   'M19 2H5c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2m0 18H6.5A1.5 1.5 0 0 1 5 18.5 1.5 1.5 0 0 1 6.5 17H19zm0-6H6.5A1.5 1.5 0 0 0 5 15.5V4h14z',
      swap:   'M6 4v3h13v2H6v3l-4-4zm12 16v-3H5v-2h13v-3l4 4z',
      clock:  'M12 20a8 8 0 1 1 0-16 8 8 0 0 1 0 16m0-18a10 10 0 1 0 0 20 10 10 0 0 0 0-20m.5 5H11v6l5.25 3.15.75-1.23-4.5-2.67z',
      moon:   'M17.75 4.09 15.22 6.03l.93 3.07-2.62-1.81-2.62 1.81.93-3.07-2.53-1.94 3.21-.07L13.71 1l1.06 3.02zm3.5 6.91-1.4 1.09.52 1.73-1.47-1.02-1.47 1.02.52-1.73-1.4-1.09 1.81-.04.65-1.71.6 1.71zM12 22a9 9 0 0 1-8.98-9.5A9 9 0 0 0 12 3a9 9 0 0 0 8.98 9.5A9 9 0 0 1 12 22',
      pause:  'M14 19h4V5h-4M6 19h4V5H6z',
      flag:   'M14.4 6 14 4H5v17h2v-7h5.6l.4 2h7V6z',
      beach:  'M12 7a5 5 0 1 0 0 10A5 5 0 0 0 12 7m0-2a1 1 0 0 0 1-1V3a1 1 0 0 0-2 0v1a1 1 0 0 0 1 1m0 14a1 1 0 0 0-1 1v1a1 1 0 0 0 2 0v-1a1 1 0 0 0-1-1m9-9h-1a1 1 0 0 0 0 2h1a1 1 0 0 0 0-2M4 11H3a1 1 0 0 0 0 2h1a1 1 0 0 0 0-2m15.07-6.07-.71.71a1 1 0 1 0 1.41 1.41l.71-.71a1 1 0 0 0-1.41-1.41M5.64 18.36l-.71.71a1 1 0 1 0 1.41 1.41l.71-.71a1 1 0 0 0-1.41-1.41m12.73 0a1 1 0 0 0-1.41 1.41l.71.71a1 1 0 0 0 1.41-1.41zm-13.45-14A1 1 0 1 0 3.51 5.77l.71.71a1 1 0 0 0 1.41-1.41z'
    };
    // Design-System-Farben (blau primär) — als Tokens, damit Dark/Light automatisch stimmt
    const themes = {
      lesson:  { color:'var(--vpm-primary)', bg:'var(--vpm-primary-soft)',   border:'var(--vpm-primary-border)',  icon:_ic(MDI.book),  label: tc.currentLesson },
      sub:     { color:'var(--vpm-warning)', bg:'color-mix(in srgb, var(--vpm-warning) 10%, transparent)',      border:'color-mix(in srgb, var(--vpm-warning) 35%, transparent)',       icon:_ic(MDI.swap),  label: tc.sub },
      free:    { color: isBeforeSchool ? 'var(--vpm-text-muted)' : 'var(--vpm-pause)',
                 bg:    isBeforeSchool ? 'color-mix(in srgb, var(--vpm-text-muted) 10%, transparent)' : 'color-mix(in srgb, var(--vpm-pause) 10%, transparent)',
                 border:isBeforeSchool ? 'color-mix(in srgb, var(--vpm-text-muted) 25%, transparent)' : 'color-mix(in srgb, var(--vpm-pause) 35%, transparent)',
                 icon:  isBeforeSchool ? _ic(MDI.moon) : _ic(MDI.pause),
                 label: isBeforeSchool ? tc.beforeSchool : tc.freePause },
      done:    { color:'var(--vpm-success)', bg:'color-mix(in srgb, var(--vpm-success) 10%, transparent)', border:'color-mix(in srgb, var(--vpm-success) 28.000000000000004%, transparent)', icon:_ic(MDI.flag), label: tc.done },
      holiday: { color:'var(--vpm-warning)', bg:'color-mix(in srgb, var(--vpm-warning) 10%, transparent)', border:'color-mix(in srgb, var(--vpm-warning) 35%, transparent)', icon:_ic(MDI.beach), label: tc.holiday || 'Ferien' },
    };
    const effectiveType = isHoliday ? 'holiday' : s.type;
    const lessonTh = themes[effectiveType] || themes.done;

    // ── Main content ──────────────────────────────────────────────────────
    let mainHtml = '';

    if (isHoliday) {
      mainHtml += `<div class="vc-subject">${holidayName}</div>`;
      const nextHolStart = holidayEnt && holidayEnt.attributes.naechste_ferien_start;
      const nextHolName  = holidayEnt && holidayEnt.attributes.naechste_ferien_name;
      if (nextHolStart) {
        const d = new Date(nextHolStart);
        const haLang = (this._hass && this._hass.language) ? this._hass.language.substring(0,2).toLowerCase() : 'de';
        const endAttr = holidayEnt.attributes.end;
        if (endAttr) {
          const endD = new Date(endAttr);
          const endStr = endD.toLocaleDateString(haLang === 'en' ? 'en-GB' : haLang === 'fr' ? 'fr-FR' : 'de-DE', {day:'2-digit',month:'2-digit'});
          mainHtml += `<div class="vc-meta"><span class="vc-chip">${haLang === 'en' ? 'Until' : haLang === 'fr' ? 'Jusqu\'au' : 'Bis'} ${endStr}</span></div>`;
        }
      }
    } else if (s.type === 'lesson' || s.type === 'sub') {
      mainHtml += `<div class="vc-subject">${s.fach}</div>`;
      mainHtml += `<div class="vc-meta">`;
      if (s.stunde) mainHtml += `<span class="vc-chip">${s.stunde}. ${tc.period}</span>`;
      if (s.zeit)   mainHtml += `<span class="vc-chip">${s.zeit}</span>`;
      if (showTeach && s.lehrer) mainHtml += `<span class="vc-chip">${s.lehrer}</span>`;
      if (showRoom  && s.raum)   mainHtml += `<span class="vc-chip">${s.raum}</span>`;
      mainHtml += `</div>`;
      if (s.info) mainHtml += `<div class="vc-info">${s.info}</div>`;
      if (showCount && s.remaining !== undefined) {
        mainHtml += `<div class="vc-countdown">${tc.remaining} <strong>${this._fmtCountdown(s.remaining, tc)}</strong></div>`;
      }
      if (showProg && s.progress !== undefined) {
        mainHtml += `<div class="vc-progress-wrap">
          <div class="vc-progress-bar" style="width:${s.progress.toFixed(1)}%;background:${lessonTh.color}"></div>
          <span class="vc-progress-pct">${Math.round(s.progress)}%</span>
        </div>`;
      }
    } else if (s.type === 'free') {
      if (s.nextFach) {
        mainHtml += `<div class="vc-subject" style="font-size:1em;opacity:.7">${tc.nextLesson}</div>`;
        mainHtml += `<div class="vc-subject">${s.nextFach}</div>`;
        mainHtml += `<div class="vc-meta">`;
        if (s.nextZeit)   mainHtml += `<span class="vc-chip">${s.nextZeit}</span>`;
        if (showTeach && s.nextLehrer) mainHtml += `<span class="vc-chip">${s.nextLehrer}</span>`;
        if (showRoom  && s.nextRaum)   mainHtml += `<span class="vc-chip">${s.nextRaum}</span>`;
        mainHtml += `</div>`;
      }
      if (showCount && s.remaining !== undefined) {
        mainHtml += `<div class="vc-countdown">${tc.startsIn} <strong>${this._fmtCountdown(s.remaining, tc)}</strong></div>`;
      }
      if (showProg && s.nextStart !== undefined) {
        const now = this._nowMins();
        // Estimate break start from current time - 5min as fallback
        const breakProg = s.remaining <= 20 ? this._progress(now - (20 - s.remaining), s.nextStart, now) : 0;
        mainHtml += `<div class="vc-progress-wrap">
          <div class="vc-progress-bar" style="width:${breakProg.toFixed(1)}%;background:${lessonTh.color}"></div>
        </div>`;
      }
    } else {
      // Done
      if (s.unterrichtsEnde) {
        mainHtml += `<div class="vc-subject" style="font-size:1em">${tc.endedAt} ${s.unterrichtsEnde}</div>`;
      } else {
        mainHtml += `<div class="vc-subject" style="font-size:1em;opacity:.6">${tc.noLesson}</div>`;
      }
    }

    // ── Next lesson block ─────────────────────────────────────────────────
    let nextHtml = '';
    if (showNext && (s.type === 'lesson' || s.type === 'sub') && s.nextFach) {
      nextHtml = `<div class="vc-next">
        <span class="vc-next-label">${tc.next}</span>
        <span class="vc-next-fach">${s.nextFach}</span>
        ${s.nextZeit ? `<span class="vc-next-time">${s.nextZeit.split('-')[0]}</span>` : ''}
        ${showRoom && s.nextRaum ? `<span class="vc-chip" style="font-size:.68em">${s.nextRaum}</span>` : ''}
      </div>`;
    }

    // ── Day info ──────────────────────────────────────────────────────────
    let dayHtml = '';
    if (showDay && (s.gesamt || s.nVertretung || s.unterrichtsEnde)) {
      dayHtml = `<div class="vc-day">`;
      if (s.gesamt)        dayHtml += `<span class="vc-chip vc-chip-sm">${s.gesamt} ${tc.lessons}</span>`;
      if (s.verbleibend)   dayHtml += `<span class="vc-chip vc-chip-sm">${s.verbleibend} ${tc.remaining2}</span>`;
      if (s.nVertretung)   dayHtml += `<span class="vc-chip vc-chip-sm" style="color:var(--vpm-warning)">${s.nVertretung}× ${tc.subst}</span>`;
      if (s.unterrichtsEnde) dayHtml += `<span class="vc-chip vc-chip-sm">${tc.endAt} ${s.unterrichtsEnde}</span>`;
      dayHtml += `</div>`;
    }

    const _hasTheme = !!(this._config && this._config.theme);
    this.shadowRoot.innerHTML = `
<style>
${VpMobile24Card._designTokens(th, _hasTheme)}
:host { display: block; }
ha-card {
  background: var(--vpm-card) !important;
  border-radius: var(--vpm-radius-card) !important;
  overflow: hidden;
  border: 1px solid ${lessonTh.border} !important;
  box-shadow: var(--vpm-shadow) !important;
  font-family: "Inter", -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  color: var(--vpm-text) !important;
  transition: border-color var(--vpm-t-theme), box-shadow var(--vpm-t-theme), background var(--vpm-t-theme);
}
.vc-main {
  display: flex; align-items: flex-start; gap: 14px;
  padding: 18px 20px 14px;
  min-height: 76px;
}
/* Icon-Container: 44px, abgerundet, dezente Statusfarbe */
.vc-icon {
  width: 44px; height: 44px; flex-shrink: 0;
  display: flex; align-items: center; justify-content: center;
  border-radius: var(--vpm-radius-surface);
  background: ${lessonTh.bg};
  border: 1px solid ${lessonTh.border};
  color: ${lessonTh.color};
}
.vc-icon svg { display: block; }
.vc-body { flex: 1; min-width: 0; }
.vc-label {
  font-size: .68em; font-weight: 700; text-transform: uppercase;
  letter-spacing: .09em; color: ${lessonTh.color}; margin-bottom: 5px;
  display: flex; align-items: center; gap: 7px;
}
/* dezenter, sanft pulsierender Statuspunkt bei laufendem Unterricht */
.vc-label::before {
  content: ''; width: 7px; height: 7px; border-radius: 50%;
  background: ${lessonTh.color}; flex-shrink: 0;
  ${s.type === 'lesson' || s.type === 'sub' ? 'animation: vc-dot 2s ease-in-out infinite;' : ''}
}
@keyframes vc-dot { 0%,100% { opacity: 1; } 50% { opacity: .5; } }
.vc-title-badge {
  font-size: .7em; font-weight: 600; background: var(--vpm-hover);
  border-radius: var(--vpm-radius-pill); padding: 2px 9px; color: var(--vpm-text-muted);
}
.vc-subject {
  font-size: 1.5em; font-weight: 800; color: var(--vpm-text);
  letter-spacing: -0.3px;
  line-height: 1.2; margin-bottom: 7px;
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.vc-meta { display: flex; gap: 6px; flex-wrap: wrap; margin-bottom: 6px; }
.vc-chip {
  display: inline-flex; align-items: center; gap: 3px;
  font-size: .72em; font-weight: 600; color: var(--vpm-text-muted);
  background: color-mix(in srgb, var(--vpm-text-muted) 10%, transparent); border-radius: var(--vpm-radius-pill); padding: 3px 10px;
  border: 1px solid color-mix(in srgb, var(--vpm-text-muted) 14.000000000000002%, transparent);
}
.vc-chip-sm { font-size: .68em; padding: 2px 8px; }
.vc-info { font-size: .78em; color: var(--vpm-warning); margin-bottom: 5px; }
.vc-countdown {
  font-size: .84em; color: var(--vpm-text-muted); margin-top: 2px;
}
.vc-countdown strong { color: ${lessonTh.color}; }
/* Progress bar (dezent) */
.vc-progress-wrap {
  margin-top: 12px; height: 4px;
  background: color-mix(in srgb, var(--vpm-text-muted) 15%, transparent); border-radius: 999px;
  overflow: hidden; position: relative;
}
.vc-progress-bar {
  height: 100%; border-radius: 999px;
  transition: width .8s ease;
}
.vc-progress-pct {
  position: absolute; right: 0; top: -16px;
  font-size: .65em; color: ${lessonTh.color}; font-weight: 700;
}
/* Next lesson */
.vc-next {
  display: flex; align-items: center; gap: 8px; flex-wrap: wrap;
  padding: 10px 20px;
  border-top: 2px solid var(--vpm-divider);
  font-size: .78em;
}
.vc-next-label { font-weight: 700; color: var(--vpm-text-muted); text-transform: uppercase; letter-spacing: .06em; }
.vc-next-fach  { font-weight: 700; color: var(--vpm-text); }
.vc-next-time  { color: ${lessonTh.color}; font-weight: 600; }
/* Day info */
.vc-day {
  display: flex; gap: 6px; flex-wrap: wrap;
  padding: 10px 20px 14px;
  border-top: 2px solid var(--vpm-divider);
}
</style>
<ha-card>
  <div class="vc-main">
    <div class="vc-icon">${lessonTh.icon}</div>
    <div class="vc-body">
      <div class="vc-label">
        ${lessonTh.label}
        <span class="vc-title-badge">${title}</span>
      </div>
      ${mainHtml}
    </div>
  </div>
  ${nextHtml}
  ${dayHtml}
</ha-card>`;
  }
}

customElements.define('vpmobile24-current-card', VpMobile24CurrentCard);
window.customCards.push({ type:'vpmobile24-current-card', name:'VpMobile24 Aktueller Unterricht', description:'Zeigt den aktuell laufenden Unterricht', preview:true });

// ── VpMobile24 Multi-Class Card v2.5.6 ───────────────────────────────────
class VpMobile24MultiCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this._config   = {};
    this._hass     = null;
    this._weekOffset = 0;
    this._search   = '';
    this._collapsed = {};
    this._detail   = null;
    // CSP-safe: single persistent listener
    this.shadowRoot.addEventListener('click', (e) => {
      if (e.target.id === 'mc-overlay') { this._closeDetail(); return; }      const t = e.target.closest('[data-mc]');
      if (!t) return;
      e.stopPropagation();
      const act = t.dataset.mc;
      if (act === 'close-detail') { this._closeDetail(); return; }
      if (act === 'next-week')    { this._switchWeek(1); return; }
      if (act === 'cur-week')     { this._switchWeek(0); return; }
      if (act === 'collapse')     { this._toggleCollapse(t.dataset.mcId); return; }
      if (act === 'detail') {
        try {
          const les = JSON.parse(t.dataset.mcLesson);
          this._showDetail(les, t.dataset.mcClass, Number(t.dataset.mcPeriod), t.dataset.mcTime, t.dataset.mcDay);
        } catch(err) {}
      }
    });
  }

  _getTheme() {
    const n = (this._config && this._config.theme) || 'ha_default';
    return VpMobile24Card._THEMES[n] || VpMobile24Card._THEMES.ha_default;
  }

  // ── Config form ──────────────────────────────────────────────────────────
  static getStubConfig() {
    return {
      entities: ['sensor.vpmobile24_week_table'],
      title: 'Stundenplan Übersicht',
      columns: 'auto',
      sort_order: 'custom',
      default_expanded: true,
      lesson_font_size: 15,
      lesson_font_family: 'system',
    };
  }

  static getConfigForm() {
    return {
      schema: [
        { name: 'title',    default: 'Stundenplan Übersicht', selector: { text: { type: 'text' } } },
        { name: 'entities', required: true,
          selector: { entity: { multiple: true, filter: [{ integration: 'vpmobile24' }] } } },
        { name: 'columns',  default: 'auto',
          selector: { select: { options: [
            { value: 'auto',  label: 'Automatisch' },
            { value: '1',     label: '1 Spalte'    },
            { value: '2',     label: '2 Spalten'   },
            { value: '3',     label: '3 Spalten'   },
          ]}}},
        { name: 'sort_order', default: 'custom',
          selector: { select: { options: [
            { value: 'custom',  label: 'Benutzerdefiniert' },
            { value: 'alpha',   label: 'Alphabetisch'      },
            { value: 'next',    label: 'Nächste Stunde'    },
          ]}}},
        { name: 'default_expanded', default: true, selector: { boolean: {} } },
        { name: 'show_week_nav',    default: true, selector: { boolean: {} } },
        { name: 'show_legend',      default: true, selector: { boolean: {} } },
        { name: 'theme', default: 'ha_default', selector: { select: { options: [
          ...VpMobile24Card._themeSelectOptions(),
        ]}}},
        { name: 'lesson_font_size', default: 15, selector: { number: { min: 12, max: 24, step: 1, mode: 'slider' } } },
        { name: 'lesson_font_family', default: 'system', selector: { select: { options: VpMobile24Card._fontFamilyOptions() } } },
      ],
      computeLabel: (s) => ({
        title:            'Kartentitel',
        entities:         'Klassen-Sensoren',
        columns:          'Spaltenanzahl',
        sort_order:       'Sortierung',
        default_expanded: 'Standardmäßig ausgeklappt',
        show_week_nav:    'Wochennavigation anzeigen',
        show_legend:      'Legende anzeigen',
        lesson_font_size: 'Schriftgröße der Stunden (px)',
        lesson_font_family: 'Schriftart der Stunden',
      })[s.name] || s.name,
    };
  }

  disconnectedCallback() {
    if (this._nextWeekRetry) { clearTimeout(this._nextWeekRetry); this._nextWeekRetry = null; }
  }

  setConfig(config) {
    if (!config || !config.entities || !Array.isArray(config.entities) || !config.entities.length)
      throw new Error('Mindestens eine Entity erforderlich');
    this._config = config;
    // init collapse state from localStorage
    this._loadCollapseState();
    if (this._hass) { this._render(); VpMobile24Card._scheduleContrast(this); }
  }

  set hass(hass) {
    this._hass = hass;
    VpMobile24Card._scheduleContrast(this);
    const dow = new Date().getDay();
    // Auto-switch on weekends only if user hasn't navigated manually
    if ((dow === 0 || dow === 6) && this._weekOffset === 0 && !this._manualWeekOffset) this._weekOffset = 1;
    // Don't re-render while popup is open — would destroy popup DOM
    if (this._config && Object.keys(this._config).length && !this._detail) this._render();
  }

  get hass() { return this._hass; }
  getCardSize() { return 5; }
  // Enable resizing in HA's section (grid) view
  getGridOptions() {
    return { rows: 5, columns: 12, min_rows: 3, min_columns: 6 };
  }
  static getGridOptions() {
    return { rows: 5, columns: 12, min_rows: 3, min_columns: 6 };
  }

  // ── Collapse state (localStorage) ────────────────────────────────────────
  _storeKey() { return 'vpm24_multi_collapsed_' + (this._config.title || 'default'); }

  _loadCollapseState() {
    try {
      const raw = localStorage.getItem(this._storeKey());
      this._collapsed = raw ? JSON.parse(raw) : {};
    } catch(e) { this._collapsed = {}; }
  }

  _saveCollapseState() {
    try { localStorage.setItem(this._storeKey(), JSON.stringify(this._collapsed)); } catch(e) {}
  }

  _toggleCollapse(entityId) {
    const def = this._config.default_expanded !== false;
    // current state: if not in map use default
    const cur = this._collapsed[entityId] !== undefined ? this._collapsed[entityId] : !def;
    this._collapsed[entityId] = !cur;
    this._saveCollapseState();
    this._render();
  }

  // ── Helpers ───────────────────────────────────────────────────────────────
  _isCancelled(fach) {
    if (!fach) return true;
    if (typeof fach !== 'string') return false;
    const f = fach.trim();
    return f === '' || f === '-' || f === '---' || f === '—' || f === '–' || /^[-—–\s]+$/.test(f);
  }

  _lessonType(lesson) {
    // returns: 'normal' | 'sub' | 'cancelled' | 'empty'
    if (!lesson) return 'empty';
    const fach = lesson.fach || '';
    if (this._isCancelled(fach)) return 'cancelled';
    if (lesson.ist_vertretung) return 'sub';
    return 'normal';
  }

  _statusColor(type) {
    return { normal:'var(--vpm-success)', sub:'var(--vpm-warning)', cancelled:'var(--vpm-error)', empty:'transparent' }[type] || 'var(--vpm-success)';
  }

  _statusBg(type) {
    return { normal:'color-mix(in srgb, var(--vpm-success) 12%, transparent)', sub:'color-mix(in srgb, var(--vpm-warning) 13%, transparent)', cancelled:'color-mix(in srgb, var(--vpm-error) 15%, transparent)', empty:'transparent' }[type] || 'color-mix(in srgb, var(--vpm-success) 12%, transparent)';
  }

  _className(entity, entityId) {
    // 1) Prefer the clean class attribute from the sensor (e.g. "5a")
    const attrs = entity.attributes || {};
    if (attrs.class) return attrs.class;
    // 2) Teacher mode: show the teacher abbreviation if present
    if (attrs.teacher_short) return attrs.teacher_short;
    if (attrs.lehrer) return attrs.lehrer;
    // 3) Fall back to a cleaned friendly_name, stripping the "VpMobile24 – " prefix
    //    and the "(schoolid)" suffix so we don't show the full entity name.
    const fn = attrs.friendly_name || '';
    if (fn) {
      const cleaned = fn
        .replace(/^VpMobile24\s*[–-]\s*/i, '')
        .replace(/\s*\([^)]*\)\s*$/, '')
        .replace(/\b(week[_\s]?table|wochentabelle|wochenstundenplan)\b/i, '')
        .trim();
      if (cleaned) return cleaned;
    }
    // 4) Last resort: derive from the entity_id, stripping all known suffixes
    const derived = entityId
      .replace(/^sensor\./i, '')
      .replace(/vpmobile24_?/i, '')
      .replace(/_?(week_table|wochentabelle|wochenstundenplan)$/i, '')
      .replace(/_/g, ' ')
      .trim();
    return derived || entityId;
  }

  _getWeekTable(entity) {
    if (!entity || !entity.attributes) return null;
    if (this._weekOffset === 2) return entity.attributes.next_next_week_table || null;
    if (this._weekOffset === 1) {
      const tbl = entity.attributes.next_week_table || null;
      // If next_week_table is missing but week_table exists, the sensor may not have
      // loaded next week data yet (e.g. HA app reconnecting). Schedule a retry render.
      if (!tbl && entity.attributes.week_table) {
        if (!this._nextWeekRetry) {
          this._nextWeekRetry = setTimeout(() => {
            this._nextWeekRetry = null;
            if (this._weekOffset === 1) this._render();
          }, 3000);
        }
      } else {
        if (this._nextWeekRetry) { clearTimeout(this._nextWeekRetry); this._nextWeekRetry = null; }
      }
      return tbl;
    }
    return entity.attributes.week_table || null;
  }

  _mondayOfWeek(offset) {
    const d = new Date();
    const dow = d.getDay() || 7; // make Sunday = 7
    d.setDate(d.getDate() - dow + 1 + offset * 7);
    d.setHours(0,0,0,0);
    return d;
  }

  _dayDates(offset) {
    const mon = this._mondayOfWeek(offset);
    return Array.from({length:5}, (_,i) => {
      const d = new Date(mon);
      d.setDate(mon.getDate() + i);
      return d;
    });
  }

  _kwNumber(offset) {
    const d = this._mondayOfWeek(offset);
    const jan4 = new Date(d.getFullYear(), 0, 4);
    const startOfWeek1 = new Date(jan4);
    startOfWeek1.setDate(jan4.getDate() - (jan4.getDay() || 7) + 1);
    return Math.round((d - startOfWeek1) / 604800000) + 1;
  }

  // Find next upcoming lesson for a class (used for sorting & display)
  _nextLesson(weekTable) {
    if (!weekTable) return null;
    const dayKeys = ['monday','tuesday','wednesday','thursday','friday'];
    const now = new Date();
    const todayDow = now.getDay(); // 0=Sun
    const nowMins = now.getHours() * 60 + now.getMinutes();

    for (let di = 0; di < 5; di++) {
      const dayIdx = di + 1; // Mon=1..Fri=5
      if (dayIdx < todayDow) continue;
      const dayData = weekTable[dayKeys[di]] || {};
      const periods = Object.keys(dayData).map(Number).sort((a,b)=>a-b);
      for (const p of periods) {
        const lesson = dayData[String(p)];
        if (!lesson || this._isCancelled(lesson.fach)) continue;
        // If today: check time
        if (dayIdx === todayDow && lesson.zeit) {
          const parts = lesson.zeit.split('-');
          if (parts[0]) {
            const [h,m] = parts[0].split(':').map(Number);
            if ((h*60+m) <= nowMins) continue; // already passed
          }
        }
        return { day: dayKeys[di], dayIdx: di, period: p, lesson };
      }
    }
    return null;
  }

  // Sort entities
  _sortedEntities(entities) {
    const sort = this._config.sort_order || 'custom';
    if (sort === 'alpha') {
      return [...entities].sort((a, b) => {
        const ea = this._hass.states[a];
        const eb = this._hass.states[b];
        const na = ea ? this._className(ea, a) : a;
        const nb = eb ? this._className(eb, b) : b;
        return na.localeCompare(nb, 'de');
      });
    }
    if (sort === 'next') {
      return [...entities].sort((a, b) => {
        const ea = this._hass.states[a];
        const eb = this._hass.states[b];
        const ta = ea ? this._getWeekTable(ea) : null;
        const tb = eb ? this._getWeekTable(eb) : null;
        const na = this._nextLesson(ta);
        const nb = this._nextLesson(tb);
        if (!na && !nb) return 0;
        if (!na) return 1;
        if (!nb) return -1;
        if (na.dayIdx !== nb.dayIdx) return na.dayIdx - nb.dayIdx;
        return na.period - nb.period;
      });
    }
    return entities; // custom = as configured
  }

  // ── Translations for MultiCard ────────────────────────────────────────────
  _getMcT() {
    const lang = (this._hass && this._hass.language) ? this._hass.language.substring(0,2).toLowerCase() : 'de';
    const l = ['de','en','fr'].includes(lang) ? lang : 'de';
    return {
      de: { sub:'Vtg.', cancel:'Ausfall', lesson:'Unterricht', subFull:'Vertretung',
            nextLesson:'Nächste Stunde', period:'Stunde', now:'Jetzt',
            curWeek:'‹ Aktuelle Woche', nextWeek:'Nächste Woche ›',
            noClasses:'Keine Klassen gefunden', kw:'KW', until:'bis' },
      en: { sub:'Sub.', cancel:'Cancel.', lesson:'Lesson', subFull:'Substitution',
            nextLesson:'Next Lesson', period:'Period', now:'Now',
            curWeek:'‹ Current Week', nextWeek:'Next Week ›',
            noClasses:'No classes found', kw:'CW', until:'until' },
      fr: { sub:'Remp.', cancel:'Annulé', lesson:'Cours', subFull:'Remplacement',
            nextLesson:'Prochain cours', period:'Heure', now:'Actuel',
            curWeek:'‹ Semaine actuelle', nextWeek:'Semaine suivante ›',
            noClasses:'Aucune classe trouvée', kw:'SC', until:'jusqu\'au' },
    }[l];
  }

  // ── Week navigation ───────────────────────────────────────────────────────
  _switchWeek(offset) {
    this._weekOffset = offset;
    this._manualWeekOffset = true;  // user navigated manually — disable auto-switch
    this._render();
  }

  // ── Search ────────────────────────────────────────────────────────────────
  _onSearch(val) {
    this._search = val.toLowerCase().trim();
    this._render();
  }

  // ── Detail popup — same style as main card ───────────────────────────────
  _showDetail(lesson, className, period, time, dayName) {
    this._detail = { lesson, className, period, time, dayName };
    const pop = this.shadowRoot.getElementById('mc-popup');
    const ov  = this.shadowRoot.getElementById('mc-overlay');
    if (!pop || !ov) return;

    const fach   = (lesson && lesson.fach && !this._isCancelled(lesson.fach)) ? lesson.fach : '—';
    const lehrer = (lesson && lesson.lehrer)     || '';
    const raum   = (lesson && lesson.raum)       || '';
    const zeit   = (lesson && lesson.zeit)       || time || '';
    const info   = (lesson && lesson.zusatzinfo) || '';
    const isActuallyCancelled = this._isCancelled(lesson ? lesson.fach : null);
    const isVertretung = !isActuallyCancelled && !!(lesson && lesson.ist_vertretung);

    if (isActuallyCancelled) {
      pop.className = 'vp-popup vp-popup-ausfall';
      pop.innerHTML = '<div style="flex:1;display:flex;align-items:center;justify-content:center">'
        + '<div class="vp-ausfall-block">AUSFALL</div></div>'
        + '<div class="vp-popup-footer" style="border-top:none;padding:0 20px 20px">'
        + '<button class="vp-popup-btn" data-mc="close-detail">Schließen</button></div>';
      pop.classList.remove('hidden');
      ov.classList.remove('hidden');
      return;
    }

    let badge = '';
    if (isVertretung) badge = '<span class="vp-detail-badge vp-detail-sub">Vertretung</span>';

    let rows = '<div class="vp-detail-row">'
      + '<span class="vp-detail-label">' + period + '. Stunde</span>'
      + '<span class="vp-detail-val">' + (zeit || '—') + '</span></div>';
    if (lehrer) rows += '<div class="vp-detail-row"><span class="vp-detail-label">Lehrer</span><span class="vp-detail-val">' + lehrer + '</span></div>';
    if (raum)   rows += '<div class="vp-detail-row"><span class="vp-detail-label">Raum</span><span class="vp-detail-val">' + raum + '</span></div>';
    if (info)   rows += '<div class="vp-detail-row vp-detail-info-row"><span class="vp-detail-label">Info</span><span class="vp-detail-val">' + info + '</span></div>';
    if (!lehrer && !raum && !info) rows += '<div class="vp-detail-empty">Keine weiteren Details verfügbar.</div>';

    pop.className = 'vp-popup';
    pop.innerHTML = '<div class="vp-popup-title">'
      + '<span class="vp-detail-num">' + period + '. Stunde</span>'
      + '<span class="vp-detail-fach">' + fach + '</span>' + badge
      + '<span style="margin-left:auto;font-size:.72em;color:var(--vpm-text-muted);background:color-mix(in srgb, var(--vpm-text) 7.000000000000001%, transparent);padding:2px 8px;border-radius:5px">' + className + '</span>'
      + '</div>'
      + '<div>' + rows + '</div>'
      + '<div class="vp-popup-footer"><button class="vp-popup-btn" data-mc="close-detail">Schließen</button></div>';
    pop.classList.remove('hidden');
    ov.classList.remove('hidden');
  }

  _closeDetail() {
    this._detail = null;
    const pop = this.shadowRoot.getElementById('mc-popup');
    const ov  = this.shadowRoot.getElementById('mc-overlay');
    if (pop) { pop.classList.add('hidden'); pop.classList.remove('vp-popup-ausfall'); }
    if (ov)  ov.classList.add('hidden');
  }

  // ── Main render ───────────────────────────────────────────────────────────
  _render() {
    if (!this._hass || !this._config) return;
    const haLang = (this._hass && this._hass.language) ? this._hass.language.substring(0,2).toLowerCase() : 'de';
    const fmtDate = (ds) => {
      if (!ds) return '';
      try { return new Date(ds).toLocaleDateString(haLang === 'en' ? 'en-GB' : haLang === 'fr' ? 'fr-FR' : 'de-DE', {day:'2-digit', month:'2-digit', year:'numeric'}); }
      catch(e) { return ds; }
    };
    const mcTh = this._getTheme();
    const _hasTheme = !!(this._config && this._config.theme);
    const lessonTypography = VpMobile24Card._lessonTypography(this._config);

    // ── Palette als CSS-Token-Referenzen (Dark/Light automatisch) ────────
    // Alle Werte zeigen auf das globale --vpm-* Designsystem, damit die
    // Multi-Card exakt wie die anderen Karten aussieht und Dark/Light folgt.
    const PAL = {
      primary:'var(--vpm-primary)', success:'var(--vpm-success)', warning:'var(--vpm-warning)', error:'var(--vpm-error)',
      txt:'var(--vpm-text)', txt2:'var(--vpm-text-muted)', txt3:'var(--vpm-text-faint)',
      border:'var(--vpm-border)', surface:'var(--vpm-hover)', surfaceH:'var(--vpm-border-strong)',
      curBg:'var(--vpm-tile-current)', curTxt:'var(--vpm-tile-current-color)', curRing:'var(--vpm-tile-current-border)',
      nBg:'var(--vpm-tile-normal)', nTxt:'var(--vpm-tile-normal-color)', nBorder:'var(--vpm-tile-normal-border)',
      sBg:'var(--vpm-tile-sub)', sTxt:'var(--vpm-tile-sub-color)', sBorder:'var(--vpm-tile-sub-border)',
      cBg:'var(--vpm-tile-cancelled)', cTxt:'var(--vpm-tile-cancelled-color)', cBorder:'var(--vpm-tile-cancelled-border)',
      empty:'var(--vpm-tile-empty)', emptyTxt:'var(--vpm-text-faint)'
    };

    const entities      = this._sortedEntities(this._config.entities);
    const title         = this._config.title || 'Stundenplan Übersicht';
    const showSearch    = false;
    const showWeekNav   = this._config.show_week_nav  !== false;
    const showLegend    = this._config.show_legend    !== false;
    const defaultExpand = this._config.default_expanded !== false;
    const colsCfg       = this._config.columns || 'auto';
    const dayKeys       = ['monday','tuesday','wednesday','thursday','friday'];
    const dayNames      = ['Mo','Di','Mi','Do','Fr'];
    const dayFull       = ['Montag','Dienstag','Mittwoch','Donnerstag','Freitag'];
    const mc = this._getMcT();


    const now       = new Date();
    const todayDow  = now.getDay();
    const nowMins   = now.getHours() * 60 + now.getMinutes();
    const todayIdx  = (this._weekOffset === 0 && todayDow >= 1 && todayDow <= 5) ? todayDow - 1 : -1;
    const dates     = this._dayDates(this._weekOffset);
    const kw        = this._kwNumber(this._weekOffset);

    // Filter by search
    const filtered = entities.filter(eid => {
      if (!this._search) return true;
      const ent = this._hass.states[eid];
      if (!ent) return true;
      const cn = this._className(ent, eid).toLowerCase();
      return cn.includes(this._search);
    });

    const anyClassVisible = filtered.some(eid => {
      const fEid = this._config['holiday_entity_' + eid]
        || eid.replace(/_week_table$/, '_ferien').replace(/_wochentabelle$/, '_ferien');
      const fEnt = this._hass.states[fEid];
      return !(fEnt && fEnt.attributes && fEnt.attributes.ist_ferien);
    });

    // Responsive columns CSS
    const colsMap = { '1':'1fr', '2':'repeat(2,1fr)', '3':'repeat(3,1fr)', 'auto':'repeat(auto-fill,minmax(320px,1fr))' };
    const gridCols = colsMap[colsCfg] || colsMap['auto'];

    // ── Build each class section ──────────────────────────────────────────
    let sectionsHtml = '';
    for (const entityId of filtered) {
      const entity    = this._hass.states[entityId];
      if (!entity) {
        sectionsHtml += `<div class="mc-section mc-error">Entity nicht gefunden: ${entityId}</div>`;
        continue;
      }
      // Per-class holiday detection
      const ferienEntityId = this._config['holiday_entity_' + entityId]
        || entityId.replace(/_week_table$/, '_ferien').replace(/_wochentabelle$/, '_ferien');
      const ferienEnt = this._hass.states[ferienEntityId] || null;
      const classIsHoliday = !!(ferienEnt && ferienEnt.attributes && ferienEnt.attributes.ist_ferien);
      const classHolidayName = classIsHoliday ? (ferienEnt.state || 'Ferien') : '';
      const classHolidayEnd = classIsHoliday && ferienEnt.attributes && ferienEnt.attributes.end
        ? ferienEnt.attributes.end : null;
      const weekTable  = this._getWeekTable(entity);
      const className  = this._className(entity, entityId);
      const isCollapsed = this._collapsed[entityId] !== undefined
        ? this._collapsed[entityId]
        : !defaultExpand;

      // Next lesson for badge
      const nextL = this._nextLesson(weekTable);
      const nextBadge = nextL && this._weekOffset === 0
        ? `<span class="mc-next-badge">${dayNames[nextL.dayIdx]} · ${nextL.period}.${nextL.lesson.fach ? ' ' + nextL.lesson.fach : ''}</span>`
        : '';

      // Stats row: count per type across whole week
      let nNormal=0,nSub=0,nCancel=0;
      if (weekTable) {
        dayKeys.forEach(dk => {
          const day = weekTable[dk] || {};
          Object.values(day).forEach(les => {
            if (!les) return;
            const t = this._lessonType(les);
            if (t==='cancelled') nCancel++;
            else if (t==='sub') nSub++;
            else if (t!=='empty') nNormal++;
          });
        });
      }

      // Build the timetable grid for this class
      let gridHtml = '';
      if (!isCollapsed) {
        if (classIsHoliday) {
          gridHtml = `<div class="mc-holiday-row">
      <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M12 7a5 5 0 1 0 0 10A5 5 0 0 0 12 7m0-2a1 1 0 0 0 1-1V3a1 1 0 0 0-2 0v1a1 1 0 0 0 1 1m0 14a1 1 0 0 0-1 1v1a1 1 0 0 0 2 0v-1a1 1 0 0 0-1-1m9-9h-1a1 1 0 0 0 0 2h1a1 1 0 0 0 0-2M4 11H3a1 1 0 0 0 0 2h1a1 1 0 0 0 0-2m15.07-6.07-.71.71a1 1 0 1 0 1.41 1.41l.71-.71a1 1 0 0 0-1.41-1.41M5.64 18.36l-.71.71a1 1 0 1 0 1.41 1.41l.71-.71a1 1 0 0 0-1.41-1.41m12.73 0a1 1 0 0 0-1.41 1.41l.71.71a1 1 0 0 0 1.41-1.41zm-13.45-14A1 1 0 1 0 3.51 5.77l.71.71a1 1 0 0 0 1.41-1.41z"/></svg>
      <span class="mc-holiday-text">${classHolidayName}${classHolidayEnd ? ' \u00b7 Bis ' + fmtDate(classHolidayEnd) : ''}</span>
    </div>`;
        } else if (!weekTable) {
          // Show loading hint with retry info instead of generic "no data"
          const isNextWeek = this._weekOffset >= 1;
          gridHtml = `<div class="mc-no-data mc-loading-hint">
            ${isNextWeek ? '⏳ Daten für nächste Woche werden geladen…' : 'Keine Wochendaten verfügbar'}
            ${isNextWeek ? '<br><small>Wird automatisch aktualisiert.</small>' : ''}
          </div>`;
        } else {
          // Collect periods that have at least one lesson (incl. period 0)
          const maxPeriod = 10;
          const usedPeriods = [];
          for (let p = 0; p <= maxPeriod; p++) {
            if (dayKeys.some(dk => weekTable[dk] && weekTable[dk][String(p)])) {
              usedPeriods.push(p);
            }
          }

          // Table header
          gridHtml += '<div class="mc-grid-wrap"><table class="mc-tbl"><thead><tr><th class="mc-th-num">#</th>';
          dayNames.forEach((d, di) => {
            const isT = di === todayIdx;
            const dateStr = dates[di] ? dates[di].getDate() : '';
            if (isT) {
              gridHtml += `<th><div class="mc-th-today"><span>${d}</span><span class="mc-th-date">${dateStr}</span></div></th>`;
            } else {
              gridHtml += `<th><span class="mc-th-day">${d}</span><span class="mc-th-date">${dateStr}</span></th>`;
            }
          });
          gridHtml += '</tr></thead><tbody>';

          // Current lesson detection
          let currentPeriod = -1;
          if (todayIdx >= 0 && weekTable) {
            const todayData = weekTable[dayKeys[todayIdx]] || {};
            for (const p of usedPeriods) {
              const les = todayData[String(p)];
              if (les && les.zeit) {
                const parts = les.zeit.split('-');
                if (parts.length === 2) {
                  const [sh,sm] = parts[0].split(':').map(Number);
                  const [eh,em] = parts[1].split(':').map(Number);
                  if (nowMins >= sh*60+sm && nowMins <= eh*60+em) { currentPeriod = p; }
                }
              }
            }
          }

          for (const p of usedPeriods) {
            gridHtml += '<tr>';
            // Period number + time
            let timeStr = '';
            for (const dk of dayKeys) {
              const les = weekTable[dk] && weekTable[dk][String(p)];
              if (les && les.zeit) { timeStr = les.zeit; break; }
            }
            gridHtml += `<td class="mc-td-num"><div class="mc-pnum">${p}</div>${timeStr ? `<div class="mc-ptime">${timeStr}</div>` : ''}</td>`;

            dayNames.forEach((d, di) => {
              const isT    = di === todayIdx;
              const les    = weekTable[dayKeys[di]] && weekTable[dayKeys[di]][String(p)];
              const type   = this._lessonType(les);
              const color  = this._statusColor(type);
              const bg     = this._statusBg(type);
              const isCur  = isT && p === currentPeriod && type !== 'cancelled' && type !== 'empty';
              const fach   = (les && !this._isCancelled(les.fach)) ? les.fach : (les ? '—' : '');
              const clickable = !!les;
              const onclk = clickable
                ? `data-mc="detail" data-mc-lesson='${JSON.stringify(les).replace(/'/g,"&#39;").replace(/\\/g,"\\\\")}' data-mc-class='${className.replace(/'/g,"&#39;")}' data-mc-period='${p}' data-mc-time='${timeStr}' data-mc-day='${dayFull[di]}' style="cursor:pointer"`
                : '';
              let tileStyle = '';
              let tileCls   = 'mc-tile';
              if (isCur) {
                tileStyle = `background:${PAL.curBg};color:${PAL.curTxt};box-shadow:inset 0 0 0 1.5px ${PAL.curRing};font-weight:700`;
              } else if (type === 'empty' || !les) {
                tileStyle = `background:${isT ? PAL.surface : PAL.empty};color:${PAL.emptyTxt}`;
              } else if (type === 'cancelled') {
                tileStyle = `background:${PAL.cBg};color:${PAL.cTxt};box-shadow:inset 0 0 0 1px ${PAL.cBorder}`;
              } else if (type === 'sub') {
                tileStyle = `background:${PAL.sBg};color:${PAL.sTxt};box-shadow:inset 0 0 0 1px ${PAL.sBorder}`;
              } else {
                tileStyle = `background:${PAL.nBg};color:${PAL.nTxt};box-shadow:inset 0 0 0 1px ${PAL.nBorder}`;
              }
              if (les) tileCls += ' mc-tile-hover';
              const tooltip = les ? `title="${[les.fach, les.lehrer && les.lehrer, les.raum && les.raum].filter(Boolean).join(' · ')}"` : '';
              gridHtml += `<td class="${isT?'mc-td-today':''}">
                <div class="${tileCls}" style="${tileStyle}" ${onclk} ${tooltip}>${fach}</div>
              </td>`;
            });
            gridHtml += '</tr>';
          }
          gridHtml += '</tbody></table></div>';

          // Next lesson info bar (only current week)
          if (nextL && this._weekOffset === 0) {
            const nl = nextL.lesson;
            const ntype = this._lessonType(nl);
            const ncolor = ntype==='cancelled'?PAL.error:ntype==='sub'?PAL.warning:PAL.primary;
            gridHtml += `<div class="mc-next-bar" style="box-shadow:inset 3px 0 0 ${ncolor}">
              <span class="mc-next-label">${mc.nextLesson}</span>
              <span class="mc-next-info">${dayFull[nextL.dayIdx]}, ${nextL.period}. ${mc.period}</span>
              ${nl.fach ? `<span class="mc-next-fach" style="color:${ncolor}">${nl.fach}</span>` : ''}
              ${nl.lehrer ? `<span class="mc-next-chip">${nl.lehrer}</span>` : ''}
              ${nl.raum   ? `<span class="mc-next-chip">${nl.raum}</span>` : ''}
            </div>`;
          }
        }
      }

      sectionsHtml += `
        <div class="mc-section">
          <div class="mc-section-head" data-mc="collapse" data-mc-id="${entityId}">
            <div class="mc-section-left">
              <span class="mc-chevron${isCollapsed ? '' : ' mc-chevron-open'}">›</span>
              <span class="mc-class-name">${className}</span>
              ${nextBadge}
            </div>
            <div class="mc-section-stats">
              ${classIsHoliday
                ? '<span class="mc-holiday-badge">Ferien</span>'
                : `${nNormal ? `<span class="mc-stat" title="${mc.lesson}"><span class="mc-stat-dot" style="background:${PAL.success}"></span>${nNormal}</span>` : ''}
                   ${nSub    ? `<span class="mc-stat" title="${mc.subFull}"><span class="mc-stat-dot" style="background:${PAL.warning}"></span>${nSub}</span>` : ''}
                   ${nCancel ? `<span class="mc-stat" title="${mc.cancel}"><span class="mc-stat-dot" style="background:${PAL.error}"></span>${nCancel}</span>` : ''}`
              }
            </div>
          </div>
          <div class="mc-section-body${isCollapsed ? ' hidden' : ''}">
            ${gridHtml}
          </div>
        </div>`;
    }

    if (!filtered.length) {
      sectionsHtml = `<div class="mc-no-data">${mc.noClasses}.</div>`;
    }

    const weekLabel = `${mc.kw} ${kw}`;

    const legendHtml = (showLegend && anyClassVisible) ? `
      <div class="mc-legend">
        <span class="mc-leg-item"><span class="mc-leg-dot" style="background:${PAL.success}"></span>${mc.lesson}</span>
        <span class="mc-leg-item"><span class="mc-leg-dot" style="background:${PAL.warning}"></span>${mc.subFull}</span>
        <span class="mc-leg-item"><span class="mc-leg-dot" style="background:${PAL.error}"></span>${mc.cancel}</span>
        <span class="mc-leg-item"><span class="mc-leg-dot" style="background:${PAL.primary}"></span>${mc.now || 'Jetzt'}</span>
      </div>` : '';

    // ── Full HTML ─────────────────────────────────────────────────────────
    this.shadowRoot.innerHTML = `
<style>
${VpMobile24Card._designTokens(mcTh, _hasTheme)}
:host {
  display: block;
  --vpm-lesson-font-size: ${lessonTypography.sizePx}px;
  --vpm-lesson-font-family: ${lessonTypography.family};
}
ha-card {
  background: var(--vpm-card) !important;
  border-radius: var(--vpm-radius-card) !important;
  overflow: hidden;
  border: 1px solid var(--vpm-card-border) !important;
  box-shadow: var(--vpm-shadow) !important;
  font-family: "Inter", -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  color: ${PAL.txt} !important;
  transition: none;
}
/* ── HEADER ── */
.mc-hdr {
  display: flex; align-items: center;
  padding: 16px 18px;
  flex-wrap: wrap; gap: 10px;
}
.mc-hdr-icon {
  width: 38px; height: 38px; flex-shrink: 0;
  background: linear-gradient(135deg,var(--vpm-primary),var(--vpm-primary-2));
  border-radius: 11px; display: flex; align-items: center;
  justify-content: center;
  box-shadow: none;
}
.mc-hdr-title {
  font-size: 1.1em; font-weight: 800; color: ${PAL.txt};
  flex: 1; min-width: 100px; letter-spacing: -.2px;
}
.mc-hdr-kw {
  font-size: .74em; font-weight: 700; color: ${PAL.txt2};
  background: ${PAL.surface}; border: 1px solid ${PAL.border}; border-radius: 20px;
  padding: 4px 11px; white-space: nowrap;
}
/* ── CONTROLS ── */
.mc-controls {
  display: flex; align-items: center; gap: 8px;
  padding: 8px 14px;
  border-bottom: 1px solid color-mix(in srgb, var(--vpm-text) 5%, transparent);
  flex-wrap: wrap;
}
.mc-search {
  flex: 1; min-width: 120px;
  background: color-mix(in srgb, var(--vpm-text) 7.000000000000001%, transparent);
  border: 1px solid color-mix(in srgb, var(--vpm-text) 10%, transparent);
  border-radius: 20px; padding: 6px 14px;
  color: var(--vpm-text); font-size: .82em; font-family: inherit;
  outline: none; transition: border .2s;
}
.mc-search:focus { border-color: var(--vpm-primary); background: color-mix(in srgb, var(--vpm-primary) 10%, transparent); }
.mc-search::placeholder { color: var(--vpm-text-faint); }
.mc-pill {
  display: inline-flex; align-items: center; gap: 4px;
  background: ${PAL.surface};
  border: 1px solid ${PAL.border};
  border-radius: 20px; padding: 6px 13px;
  font-size: .76em; font-weight: 600; color: ${PAL.txt2};
  cursor: pointer; font-family: inherit; white-space: nowrap;
  transition: all .18s; line-height: 1.3;
}
.mc-pill:hover { background: ${PAL.surfaceH}; color: ${PAL.txt}; }
.mc-pill-blue { color: ${PAL.primary}; border-color: color-mix(in srgb, var(--vpm-primary) 35%, transparent); background: color-mix(in srgb, var(--vpm-primary) 8%, transparent); }
.mc-pill-blue:hover { background: color-mix(in srgb, var(--vpm-primary) 16%, transparent); border-color: ${PAL.primary}; }
.mc-pill-green { color: ${PAL.success}; border-color: color-mix(in srgb, var(--vpm-success) 35%, transparent); background: color-mix(in srgb, var(--vpm-success) 8%, transparent); }
.mc-pill-green:hover { background: color-mix(in srgb, var(--vpm-success) 16%, transparent); border-color: ${PAL.success}; }
/* ── GRID LAYOUT for sections ── */
.mc-sections-grid {
  display: grid;
  grid-template-columns: ${gridCols};
  gap: 6px;
  padding: 4px 10px 8px;
}
/* ── SECTION (borderless, divider-based) ── */
.mc-section {
  background: transparent;
  border-radius: 12px; overflow: hidden;
}
.mc-section-head {
  display: flex; align-items: center; justify-content: space-between;
  padding: 11px 8px; cursor: pointer;
  background: transparent;
  transition: none; user-select: none; gap: 10px;
  border-radius: 10px;
}
.mc-section-head:hover { background: ${PAL.surface}; }
.mc-section-left { display: flex; align-items: center; gap: 9px; flex: 1; min-width: 0; flex-wrap: wrap; }
.mc-chevron {
  font-size: 1.15em; color: ${PAL.txt3}; font-weight: 700;
  transition: transform .25s; display: inline-block; flex-shrink: 0;
}
.mc-chevron-open { transform: rotate(90deg); color: ${PAL.primary}; }
.mc-class-name { font-size: .98em; font-weight: 800; color: ${PAL.txt}; white-space: nowrap; letter-spacing: -.2px; }
.mc-next-badge {
  font-size: .7em; font-weight: 600; color: ${PAL.txt2};
  background: ${PAL.surface}; border: 1px solid ${PAL.border};
  border-radius: 12px; padding: 2px 9px; white-space: nowrap;
}
.mc-section-stats { display: flex; gap: 9px; flex-shrink: 0; align-items: center; }
.mc-stat { font-size: .78em; font-weight: 700; color: ${PAL.txt2}; display: inline-flex; align-items: center; gap: 5px; }
.mc-stat-dot { width: 7px; height: 7px; border-radius: 50%; flex-shrink: 0; }
.mc-section-body { padding: 0; }
.mc-section-body.hidden { display: none; }
.mc-no-data { padding: 14px 16px; color: ${PAL.txt3}; font-size: .85em; font-style: italic; }
.mc-error { padding: 14px; color: ${PAL.error}; font-size: .82em; border: 1px solid color-mix(in srgb, var(--vpm-error) 20%, transparent); border-radius: 12px; }
/* ── TIMETABLE ── */
.mc-grid-wrap { overflow-x: auto; padding: 2px 4px 6px; }
.mc-tbl { width: 100%; border-collapse: separate; border-spacing: 0; }
.mc-tbl thead th {
  font-size: .68em; font-weight: 700; text-transform: uppercase;
  letter-spacing: .5px; color: ${PAL.txt3}; padding: 4px 3px 8px;
  text-align: center;
}
.mc-th-today { display: inline-flex; flex-direction: column; align-items: center; gap: 1px;
  background: ${PAL.primary}; color: var(--vpm-on-primary); border-radius: 8px; padding: 3px 10px;
  font-size: .9em; font-weight: 700; }
.mc-th-day  { display: block; font-size: .9em; }
.mc-th-date { display: block; font-size: .82em; color: ${PAL.txt3}; font-weight: 500; }
.mc-th-today .mc-th-date { color: color-mix(in srgb, var(--vpm-text) 80%, transparent); }
.mc-td-num { width: 42px; min-width: 42px; padding: 3px 4px; text-align: center; }
.mc-pnum  { font-size: .82em; font-weight: 700; color: ${PAL.txt2}; line-height: 1.3; }
.mc-ptime { font-size: .58em; color: ${PAL.txt3}; white-space: nowrap; margin-top: 1px; }
.mc-tbl td { padding: 2px 2px; vertical-align: middle; }
.mc-td-today { background: ${PAL.surface}; }
.mc-td-today:first-of-type { border-radius: 8px 0 0 8px; }
.mc-tile {
  border-radius: 8px; padding: 4px 3px;
  font-size: var(--vpm-lesson-font-size, .78em); font-family: var(--vpm-lesson-font-family, inherit); font-weight: 600;
  min-height: 38px; display: flex; align-items: center; justify-content: center;
  text-align: center; transition: filter .12s, transform .12s;
  line-height: 1.2; overflow-wrap: anywhere;
}
.mc-tile-hover { cursor: pointer; }
.mc-tile-hover:hover { filter: brightness(1.12); transform: translateY(-1px); }
/* ── NEXT LESSON BAR (subtle status bar, not a box) ── */
.mc-next-bar {
  display: flex; align-items: center; gap: 9px; flex-wrap: wrap;
  margin: 2px 8px 10px; padding: 8px 12px 8px 14px;
  background: ${PAL.surface}; border-radius: 10px;
  font-size: .76em;
}
.mc-next-label { font-weight: 700; color: ${PAL.txt3}; text-transform: uppercase; letter-spacing: .5px; flex-shrink: 0; }
.mc-next-info  { color: ${PAL.txt2}; }
.mc-next-fach  { font-weight: 800; }
.mc-next-chip  { color: ${PAL.txt2}; background: ${PAL.surfaceH}; border-radius: 6px; padding: 1px 7px; }
/* ── LEGEND (compact) ── */
.mc-legend {
  display: flex; gap: 16px; flex-wrap: wrap;
  padding: 10px 18px 14px; font-size: .74em; color: ${PAL.txt2};
  border-top: 2px solid var(--vpm-divider);
}
.mc-leg-item { display: flex; align-items: center; gap: 6px; }
.mc-leg-dot  { width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0; }
/* ── POPUP — einheitliches Design-System ── */
.vp-popup-overlay { position: fixed; inset: 0; background: rgba(0,0,0,.55); z-index: 9998; backdrop-filter: blur(3px); }
.vp-popup {
  position: fixed; top: 50%; left: 50%; transform: translate(-50%,-50%);
  background: var(--vpm-popup-bg); border-radius: var(--vpm-radius-popup);
  box-shadow: var(--vpm-shadow-popup);
  max-width: 440px; width: calc(100% - 32px); z-index: 9999;
  border: 1px solid var(--vpm-border); color: var(--vpm-text); overflow: hidden;
  animation: none;
}
@keyframes vp-popup-in { from { opacity: 0; transform: translate(-50%,-48%); } to { opacity: 1; transform: translate(-50%,-50%); } }
.vp-popup-title {
  font-size: 1em; font-weight: 700; color: var(--vpm-text);
  padding: 18px 20px 14px;
  border-bottom: 1px solid var(--vpm-border);
  display: flex; align-items: center; gap: 8px; flex-wrap: wrap;
}
.vp-detail-num  { font-size: .75em; font-weight: 700; color: var(--vpm-text-muted); background: var(--vpm-hover); padding: 3px 8px; border-radius: 6px; }
.vp-detail-fach { font-size: 1.1em; font-weight: 800; color: var(--vpm-text); }
.vp-detail-badge{ font-size: .68em; font-weight: 700; padding: 3px 8px; border-radius: 6px; }
.vp-detail-sub  { background: color-mix(in srgb, var(--vpm-warning) 15%, transparent); color: var(--vpm-warning); border: 1px solid color-mix(in srgb, var(--vpm-warning) 30%, transparent); }
.vp-detail-row  { display: flex; align-items: center; gap: 12px; padding: 13px 20px; border-bottom: 1px solid var(--vpm-border); }
.vp-detail-row:last-child { border-bottom: none; }
.vp-detail-info-row { background: color-mix(in srgb, var(--vpm-warning) 6%, transparent); }
.vp-detail-icon { font-size: 1.1em; width: 24px; text-align: center; flex-shrink: 0; }
.vp-detail-label{ font-size: .76em; font-weight: 700; color: var(--vpm-text-faint); text-transform: uppercase; letter-spacing: .5px; min-width: 54px; }
.vp-detail-val  { font-size: .92em; font-weight: 500; color: var(--vpm-text); flex: 1; }
.vp-detail-empty{ padding: 16px 20px; color: var(--vpm-text-faint); font-size: .86em; font-style: italic; }
.vp-popup-footer{ padding: 12px 20px 16px; text-align: right; border-top: 1px solid var(--vpm-border); }
.vp-popup-btn   { background: var(--vpm-primary); color: var(--vpm-on-primary); border: none; border-radius: var(--vpm-radius-btn); padding: 10px 24px; cursor: pointer; font-size: .9em; font-family: inherit; font-weight: 600; transition: background .2s, transform .2s; min-height: 42px; }
.vp-popup-btn:hover { background: var(--vpm-primary-2); transform: translateY(-1px); }
.vp-popup-btn:active { transform: scale(.98); }
.vp-popup-ausfall {
  background: var(--vpm-popup-bg) !important;
  border-color: color-mix(in srgb, var(--vpm-error) 45%, transparent) !important;
  box-shadow: 0 0 0 1px color-mix(in srgb, var(--vpm-error) 22%, transparent), 0 20px 60px color-mix(in srgb, var(--vpm-error) 16%, transparent) !important;
  display: flex !important; flex-direction: column !important;
}
.vp-popup-ausfall .vp-popup-footer { border-top: none !important; padding: 0 20px 20px; }
.vp-ausfall-block { color: var(--vpm-error); font-size: 1.3em; font-weight: 800; letter-spacing: 1px; text-align: center; padding: 28px 20px 12px; }
/* Holiday row per class */
.mc-holiday-row {
  display: flex; align-items: center; gap: 10px;
  padding: 12px 16px;
  color: var(--vpm-warning, var(--vpm-warning));
  font-size: .88em; font-weight: 600;
}
.mc-holiday-text { color: var(--vpm-warning, var(--vpm-warning)); }
.mc-holiday-badge {
  font-size: .7em; font-weight: 700;
  color: var(--vpm-warning, var(--vpm-warning));
  background: color-mix(in srgb, var(--vpm-warning) 12%, transparent);
  border: 1px solid color-mix(in srgb, var(--vpm-warning) 25%, transparent);
  border-radius: 20px; padding: 2px 8px;
}
/* All-holiday banner */
.mc-all-holiday {
  display: flex; align-items: center; gap: 12px;
  padding: 14px 18px 10px;
  color: var(--vpm-warning, var(--vpm-warning));
  font-size: .9em; font-weight: 700;
  border-bottom: 1px solid color-mix(in srgb, var(--vpm-warning) 15%, transparent);
  background: color-mix(in srgb, var(--vpm-warning) 5%, transparent);
}
.hidden { display: none !important; }
</style>
<ha-card>
  <!-- Header -->
  <div class="mc-hdr">
    <div class="mc-hdr-icon"><svg viewBox="0 0 24 24" width="20" height="20" fill="var(--vpm-on-primary)" aria-hidden="true"><path d="M19 3h-1V1h-2v2H8V1H6v2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2m0 16H5V9h14zm0-12H5V5h14z"/></svg></div>
    <span class="mc-hdr-title">${title}</span>
    <span class="mc-hdr-kw">${weekLabel}</span>
    ${showWeekNav ? (this._weekOffset === 0
      ? `<button class="mc-pill mc-pill-blue" data-mc="next-week">${mc.nextWeek}</button>`
      : `<button class="mc-pill mc-pill-green" data-mc="cur-week">${mc.curWeek}</button>`)
      : ''}
  </div>

  <!-- Holiday banner -->
  ${!anyClassVisible && filtered.length > 0 ? `<div class="mc-all-holiday">
  <svg viewBox="0 0 24 24" width="28" height="28" fill="currentColor" aria-hidden="true"><path d="M12 7a5 5 0 1 0 0 10A5 5 0 0 0 12 7m0-2a1 1 0 0 0 1-1V3a1 1 0 0 0-2 0v1a1 1 0 0 0 1 1m0 14a1 1 0 0 0-1 1v1a1 1 0 0 0 2 0v-1a1 1 0 0 0-1-1m9-9h-1a1 1 0 0 0 0 2h1a1 1 0 0 0 0-2M4 11H3a1 1 0 0 0 0 2h1a1 1 0 0 0 0-2m15.07-6.07-.71.71a1 1 0 1 0 1.41 1.41l.71-.71a1 1 0 0 0-1.41-1.41M5.64 18.36l-.71.71a1 1 0 1 0 1.41 1.41l.71-.71a1 1 0 0 0-1.41-1.41m12.73 0a1 1 0 0 0-1.41 1.41l.71.71a1 1 0 0 0 1.41-1.41zm-13.45-14A1 1 0 1 0 3.51 5.77l.71.71a1 1 0 0 0 1.41-1.41z"/></svg>
  <div class="mc-all-holiday-text">Alle Klassen haben aktuell Ferien</div>
</div>` : ''}

  <!-- Class sections grid -->
  <div class="mc-sections-grid">
    ${sectionsHtml}
  </div>

  <!-- Legend -->
  ${legendHtml}
</ha-card>

<!-- Detail popup -->
<div id="mc-overlay" class="vp-popup-overlay hidden"></div>
<div id="mc-popup"  class="vp-popup hidden"></div>`;
  }
}

customElements.define('vpmobile24-multi-card', VpMobile24MultiCard);
window.customCards.push({ type:'vpmobile24-multi-card', name:'VpMobile24 Mehrere Klassen', description:'Moderne Mehrklassen-Stundenplankarte für Familien', preview:true });
console.log('✅ VpMobile24 Card v2.6.9.5 loaded');
