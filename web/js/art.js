// Illustrations originales (SVG plat) pour les tuiles de l'accueil.
const S = '#2b303b'; // contour
const wrap = (inner) => `<svg viewBox="0 0 96 96" fill="none" stroke="${S}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`;

export const ART = {
  // Section de poutre : béton, cadre, barres, cotes
  poutre: wrap(`
    <rect x="26" y="14" width="44" height="62" rx="3" fill="#d9dde4"/>
    <rect x="32" y="20" width="32" height="50" rx="2" fill="#f2f4f7" stroke="#f08a4b" stroke-width="2.6"/>
    <circle cx="38" cy="63" r="3.6" fill="#f08a4b"/><circle cx="48" cy="63" r="3.6" fill="#f08a4b"/><circle cx="58" cy="63" r="3.6" fill="#f08a4b"/>
    <circle cx="38" cy="27" r="2.6" fill="#f08a4b"/><circle cx="58" cy="27" r="2.6" fill="#f08a4b"/>
    <path d="M18 14v62M15 14h6M15 76h6" stroke="#3b6fd0"/><path d="M26 84h44M26 81v6M70 81v6" stroke="#3b6fd0"/>
    <path d="M78 40l8-8M78 52l8 8" stroke="#8b93a3"/><rect x="76" y="36" width="14" height="20" rx="3" fill="#fff"/><path d="M80 42h6M80 47h6M80 52h6" stroke="#8b93a3"/>`),
  // Poteau : fût avec armatures et cadres
  poteau: wrap(`
    <rect x="30" y="10" width="36" height="66" rx="3" fill="#d9dde4"/>
    <path d="M37 10v66M45 10v66M51 10v66M59 10v66" stroke="#f08a4b" stroke-width="2.2"/>
    <path d="M32 20h32M32 32h32M32 44h32M32 56h32M32 68h32" stroke="#6a7385" stroke-width="1.8"/>
    <path d="M20 76h56v10H20z" fill="#b8bec9"/><path d="M26 86v4M70 86v4"/>
    <path d="M78 12v64M75 12h6M75 76h6" stroke="#3b6fd0"/>`),
  // Semelle : bloc avec nappes d'acier
  semelle: wrap(`
    <path d="M10 62h76v20H10z" fill="#d9dde4"/><path d="M36 62V36h24v26" fill="#e6e9ee"/>
    <path d="M36 36h24" /><path d="M42 36V14M54 36V14" stroke="#f08a4b" stroke-width="2.4"/>
    <path d="M16 74h64M16 68h64" stroke="#f08a4b" stroke-width="2.4"/><path d="M22 66v12M32 66v12M42 66v12M54 66v12M64 66v12M74 66v12" stroke="#6a7385" stroke-width="1.8"/>
    <path d="M6 86h84" stroke="#8b6b3d" stroke-width="3"/><path d="M26 90l-4 4M44 90l-4 4M62 90l-4 4M80 90l-4 4" stroke="#8b6b3d" stroke-width="2"/>`),
  // Dalle : plaque en perspective avec quadrillage
  dalle: wrap(`
    <path d="M10 44l38-18 38 18-38 18z" fill="#d9dde4"/><path d="M10 44v10l38 18v-10M86 44v10L48 72V62" fill="#b8bec9"/>
    <path d="M22 44l38-18M34 44l38-18M26 50l38 18M38 56l38-18M30 38l38 18M18 41l38 18" stroke="#f08a4b" stroke-width="1.8"/>
    <path d="M30 18l6-6M30 18l8-2M30 18l2 8" stroke="#3b6fd0"/>`),
  // Escalier
  escalier: wrap(`
    <path d="M12 82V70h14V58h14V46h14V34h14V22h14v60z" fill="#f6d9c8"/>
    <path d="M12 82h72" stroke="#8b6b3d" stroke-width="3"/>
    <path d="M24 56l50-38M30 62l50-38" stroke="#6a7385" stroke-width="2"/><path d="M34 54v10M44 46v10M54 38v10M64 30v10M74 22v10" stroke="#6a7385" stroke-width="1.8"/>
    <path d="M14 76l6-5M14 70l6-5" stroke="#f08a4b"/>`),
  // Devis : feuille chiffrée + casque
  devis: wrap(`
    <rect x="22" y="10" width="46" height="66" rx="4" fill="#fff"/>
    <path d="M30 22h30M30 32h30M30 42h30M30 52h18" stroke="#8b93a3"/><rect x="30" y="58" width="30" height="10" rx="2" fill="#f4d4a8" stroke="#f08a4b"/>
    <path d="M32 63h8M46 63h12" stroke="#2b303b" stroke-width="2"/>
    <path d="M52 78a14 14 0 0 1 28 0z" fill="#f6b13f"/><path d="M50 78h32" stroke-width="3"/><path d="M66 64v6" />
    <path d="M78 14l8 8-18 18-9 1 1-9z" fill="#f4d4a8"/>`),
  // Béton : sac de ciment + truelle
  beton: wrap(`
    <path d="M18 24h40l4 8v48H14V32z" fill="#e3e6ec"/><path d="M14 32h48" />
    <rect x="22" y="44" width="32" height="18" rx="3" fill="#7fb7e6"/><path d="M28 53h20" stroke="#fff" stroke-width="3"/>
    <path d="M60 70l22-30c3-4 8-1 6 3L74 80z" fill="#c4cad4"/><path d="M60 70l14 10" /><path d="M86 38l6-8" stroke="#8b6b3d" stroke-width="4"/>
    <path d="M26 24l2-8h20l2 8" fill="#f5f6f8"/>`),
  // Planning : diagramme de Gantt
  planning: wrap(`
    <rect x="10" y="12" width="76" height="68" rx="6" fill="#fff"/><path d="M10 26h76"/>
    <rect x="18" y="34" width="26" height="8" rx="4" fill="#f08a4b" stroke="none"/><rect x="30" y="47" width="30" height="8" rx="4" fill="#3b6fd0" stroke="none"/>
    <rect x="48" y="60" width="28" height="8" rx="4" fill="#4cb58a" stroke="none"/>
    <path d="M24 18h4M40 18h4M56 18h4M72 18h4" stroke="#8b93a3"/>`),
  // Unités : règle et flèches
  unites: wrap(`
    <rect x="12" y="38" width="72" height="22" rx="4" fill="#f6e3a8" transform="rotate(-18 48 49)"/>
    <path d="M24 56l0-5M32 54l0-8M40 51l0-5M48 49l0-8M56 46l0-5M64 43l0-8M72 41l0-5" stroke="#6a7385" transform="rotate(-18 48 49) translate(0 -2)"/>
    <path d="M18 24h22M34 18l6 6-6 6" stroke="#fff"/><path d="M78 76H56M62 70l-6 6 6 6" stroke="#fff"/>`),
  // Agglos : mur de parpaings
  agglos: wrap(`
    <path d="M10 26h76v52H10z" fill="#e8d3c3"/>
    <path d="M10 43h76M10 60h76M30 26v17M58 26v17M44 43v17M72 43v17M30 60v18M58 60v18" />
    <rect x="16" y="30" width="10" height="9" rx="2" fill="#f4b77a" stroke="none"/><rect x="62" y="64" width="10" height="10" rx="2" fill="#f4b77a" stroke="none"/>
    <path d="M22 14h24M22 14v8M46 14v8" stroke="#3b6fd0"/>`),
  // Mortier : seau + truelle
  mortier: wrap(`
    <path d="M20 40h40l-4 38H24z" fill="#cfd4dc"/><ellipse cx="40" cy="40" rx="20" ry="6" fill="#aeb5c0"/>
    <path d="M24 38c4-8 28-8 32 0" fill="#c8b79a" stroke-width="2"/><path d="M26 54h28" stroke="#8b93a3"/>
    <path d="M60 46c8-8 14-10 26-8-2 12-10 18-20 20z" fill="#e4e7ec"/><path d="M66 58l-6 22" stroke="#8b6b3d" stroke-width="4"/>`),
  // Rapports
  rapports: wrap(`<rect x="20" y="10" width="46" height="62" rx="4" fill="#fff"/><path d="M28 24h30M28 34h30M28 44h20" stroke="#8b93a3"/><rect x="40" y="52" width="40" height="30" rx="4" fill="#f08a4b"/><path d="M48 70l8-8 8 6 8-10" stroke="#fff"/>`),
};

// Palette des tuiles (dégradés pastel)
export const TONES = {
  poutre: ['#e6e29a', '#f3efd2', false],
  poteau: ['#f6d6d0', '#fbebe7', false],
  semelle: ['#b9e6dc', '#d8f2ec', false],
  dalle: ['#ddd8fa', '#ece9fc', false],
  escalier: ['#ee7a52', '#f5b9a3', false],
  devis: ['#dcc0e6', '#efdff2', false],
  beton: ['#cfeafa', '#e5f5fd', false],
  planning: ['#f6dfae', '#fbeed2', false],
  unites: ['#2b37a2', '#4251cb', true],
  agglos: ['#ecd3c1', '#f7e9df', false],
  mortier: ['#d3e3c3', '#e9f2df', false],
  rapports: ['#cfe5d8', '#e6f3ec', false],
};
