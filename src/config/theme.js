/**
 * Proovix theme — saare colors ki single source of truth.
 *
 * THEME SWITCH:
 *   "proovix"  → light soft blue (original)
 *   "ocean"    → light teal / cyan
 *   "royal"    → light indigo / violet
 *   "obsidian" → DARK theme (khatarnaak neon cyan + deep obsidian)
 */

export const activeThemeName = "obsidian"; // "proovix" | "ocean" | "royal" | "obsidian"

/* ================================================================== */
/* BASE THEME (proovix — original light theme)                         */
/* ================================================================== */

const baseTheme = {
  mode: "light",
  core: {
    canvas: "#edf1f5",
    panel: "#f0f3f7",
    topbar: "#eef2f6",
    card: "#f9fafb",
    card2: "#f4f6f9",
    line: "#dde3ea",
    linesoft: "#e7ecf1",
    ink: "#2e3b49",
    ink2: "#58687a",
    ink3: "#8794a4",
    accent: "#4d7aa8",
    accentdeep: "#416c97",
    accentsoft: "#e2ebf4",
    sage: "#5e9a88",
    sagebg: "#e7f0ec",
    amber: "#b98b4d",
    amberbg: "#f4eee2",
    rose: "#b96f6c",
    rosebg: "#f6eae9",
    slatebg: "#e9edf2",
    btn: "#507eab",
    btnborder: "#48739e",
    chip: "#d9e4ee",
    chiptext: "#3f668c",
  },

  dashboard: {
    accentIcon: "#4a78a6",
    accentStrong: "#39648f",
    blueText: "#426d97",
    blueChipBg: "#e3ebf3",
    blueChipIcon: "#5480ab",
    infoBorder: "#c9d9e8",
    segmentBg: "#eef1f5",
    sectionLabel: "#98a4b1",
    mutedIcon: "#9aa6b3",
    iconMuted: "#7f8fa0",
    iconInactive: "#7d8b9a",
    chevronMuted: "#a3aebb",
    inputBorderHover: "#a9bfd6",
    notificationMuted: "#687889",
    dashedBorder: "#cfd8e2",
    dashedBorderHover: "#b9c9da",
    progressTrack: "#e3e8ee",
    progressFill: "#7d9fbe",
    chipHover: "#cfdeec",
    toggleOff: "#d5dde6",
    tableHeaderText: "#96a2af",
    softGridBg: "#f3f6f9",
    softGridLine: "#e9eef3",
    buttonText: "#f3f7fb",
    buttonTextAlt: "#f4f8fb",
    buttonSoft: "#547fa9",
    buttonSoftBorder: "#48729c",
    backdrop: "#1f2a36",
    scrollbar: "#c5ced8",
    scrollbarHover: "#a9b6c4",
    scrollbarSoft: "#cbd5e1",
    slateIcon: "#657586",
    errorSoft: "#fff1f2",
    selection: "rgba(77, 122, 168, 0.22)",

    sageText: "#4b7f70",
    sageMuted: "#6a9387",
    sageIcon: "#55897a",
    sageBorder: "#c7ddd5",
    sageBorderHover: "#dcebe5",
    amberText: "#96703e",
    amberIcon: "#a87d45",
    amberBorder: "#e4d7c1",
    amberCtaBorder: "#a67c43",
    amberCtaText: "#fbf8f2",
    roseText: "#a05d5a",
    roseDeep: "#8f5350",
    roseDeepAlt: "#9a5552",
    roseBorder: "#e6cfce",
    roseBorderHover: "#e0c4c3",
    roseCtaBorder: "#a86461",
    roseCtaHover: "#a9605d",
    roseCtaText: "#fbf5f5",

    chartBlue: "#6b90b8",
    chartSage: "#7ba899",
    chartAmber: "#c2a06d",
    chartAmberSoft: "#c9b184",
    chartRose: "#c08a87",
    chartViolet: "#8a86b0",
    chartSlate: "#9aa7b5",
    chartArea: "#7ea3c6",
    chartBar: "#8ea9c4",
    chartGrid: "#e8edf2",
    selectCursorBg: "rgba(125, 143, 160, 0.08)",
    selectIndicator: "#97a3b0",

    radarRing: "#86a6c3",
    radarRingSoft: "rgba(134, 166, 195, 0.28)",
    radarFill: "rgba(109, 144, 181, 0.10)",
  },

  worker: {
    amberShellBorder: "#e4d5bc",
    amberShellHover: "#d5bf9c",
    amberIconBg: "#eadcc3",
    amberBody: "#8a6a3d",
    amberHeading: "#7d5f34",
  },

  map: {
    marker: "#5d87b0",
    markerRing: "rgba(93, 135, 176, 0.22)",
    markerRingLive: "rgba(94, 154, 136, 0.24)",
    markerRingStale: "rgba(185, 139, 77, 0.24)",
  },

  avatarRing: {
    blue: "#3b82f6",
    violet: "#8b5cf6",
    pink: "#ec4899",
    red: "#ef4444",
  },

  shadow: {
    hairline: "rgba(47, 60, 74, 0.03)",
    control: "rgba(47, 60, 74, 0.07)",
    knob: "rgba(47, 60, 74, 0.14)",
    marker: "rgba(47, 60, 74, 0.2)",
    toast: "rgba(47, 60, 74, 0.12)",
    menu: "rgba(47, 60, 74, 0.25)",
    deep: "rgba(47, 60, 74, 0.28)",
    markerStrong: "rgba(47, 60, 74, 0.35)",
    button: "rgba(56, 90, 125, 0.22)",
  },

  marketing: {
    page: "#f6f8fb",
    line: "#e2e8f0",
    ink: "#0f172a",
    muted: "#64748b",
    accent: "#2563eb",
    accent2: "#3b82f6",
    accent3: "#60a5fa",
    hiVis: "#f59e0b",
    accentSelection: "rgba(37, 99, 235, 0.16)",
    accentBorder: "rgba(37, 99, 235, 0.35)",
    accentShadowSm: "rgba(37, 99, 235, 0.5)",
    accentShadowMd: "rgba(37, 99, 235, 0.55)",
    accentGlow: "rgba(37, 99, 235, 0.08)",
    accentRing: "rgba(37, 99, 235, 0.12)",
    accentTint: "rgba(37, 99, 235, 0.10)",
    accentClear: "rgba(37, 99, 235, 0)",
    gridLine: "rgba(148, 163, 184, 0.12)",
    gridLineSoft: "rgba(148, 163, 184, 0.055)",
    heroGridLine: "rgba(147, 164, 189, 0.07)",
    headerBg: "rgba(255, 255, 255, 0.9)",
    shadowInkSm: "rgba(15, 23, 42, 0.2)",
    shadowInkMd: "rgba(15, 23, 42, 0.22)",
    shadowInkLg: "rgba(15, 23, 42, 0.25)",
    shadowInkXl: "rgba(15, 23, 42, 0.28)",
    emeraldRing: "rgba(52, 211, 153, 0.2)",
    amberShadow: "rgba(217, 119, 6, 0.45)",
    noscriptMuted: "#475569",
    noscriptStrong: "#334155",
  },

  errorPage: {
    bg: "#0a1220",
    text: "#e2e8f0",
    accent: "#38bdf8",
    accent2: "#6366f1",
    muted: "#94a3b8",
    accentHover: "#0ea5e9",
  },

  illustration: {
    bg: "#f8fafc",
    craneDark: "#3b4a63",
    craneTop: "#2a3750",
    cabinLight: "#fde68a",
    ground: "#cbd5e1",
    mast: "#94a3b8",
    outline: "#334155",
    green: "#22c55e",
    window: "#7dd3fc",
    red: "#ef4444",
  },

  effects: {
    amberGlow: "rgba(245, 158, 11, 0.08)",
    amberBeacon: "rgba(251, 191, 36, 0.8)",
    sky06: "rgba(56, 189, 248, 0.06)",
    sky12: "rgba(56, 189, 248, 0.12)",
    sky15: "rgba(56, 189, 248, 0.15)",
    sky18: "rgba(56, 189, 248, 0.18)",
    sky50: "rgba(56, 189, 248, 0.5)",
    blackShadow: "rgba(0, 0, 0, 0.8)",
  },

  tailwind: {
    white: "#ffffff",
    black: "#000000",
    amber: {
      50: "oklch(98.7% 0.022 95.277)",
      400: "oklch(82.8% 0.189 84.429)",
      500: "oklch(76.9% 0.188 70.08)",
      600: "oklch(66.6% 0.179 58.318)",
      700: "oklch(55.5% 0.163 48.998)",
      800: "oklch(47.3% 0.137 46.201)",
    },
    blue: {
      50: "oklch(97% 0.014 254.604)",
      100: "oklch(93.2% 0.032 255.585)",
      200: "oklch(88.2% 0.059 254.128)",
      300: "oklch(80.9% 0.105 251.813)",
      400: "oklch(70.7% 0.165 254.624)",
      500: "oklch(62.3% 0.214 259.815)",
      600: "oklch(54.6% 0.245 262.881)",
      700: "oklch(48.8% 0.243 264.376)",
      800: "oklch(42.4% 0.199 265.638)",
      900: "oklch(37.9% 0.146 265.522)",
      950: "oklch(28.2% 0.091 267.935)",
    },
    cyan: {
      400: "oklch(78.9% 0.154 211.53)",
    },
    emerald: {
      50: "oklch(97.9% 0.021 166.113)",
      300: "oklch(84.5% 0.143 164.978)",
      400: "oklch(76.5% 0.177 163.223)",
      500: "oklch(69.6% 0.17 162.48)",
      600: "oklch(59.6% 0.145 163.225)",
      700: "oklch(50.8% 0.118 165.612)",
    },
    indigo: {
      50: "oklch(96.2% 0.018 272.314)",
      300: "oklch(78.5% 0.115 274.713)",
      500: "oklch(58.5% 0.233 277.117)",
      600: "oklch(51.1% 0.262 276.966)",
      700: "oklch(45.7% 0.24 277.023)",
      900: "oklch(35.9% 0.144 278.697)",
      950: "oklch(25.7% 0.09 281.288)",
    },
    purple: {
      50: "oklch(97.7% 0.014 308.299)",
      500: "oklch(62.7% 0.265 303.9)",
      700: "oklch(49.6% 0.265 301.924)",
    },
    red: {
      50: "oklch(97.1% 0.013 17.38)",
      400: "oklch(70.4% 0.191 22.216)",
      500: "oklch(63.7% 0.237 25.331)",
      600: "oklch(57.7% 0.245 27.325)",
      700: "oklch(50.5% 0.213 27.518)",
    },
    rose: {
      50: "oklch(96.9% 0.015 12.422)",
      400: "oklch(71.2% 0.194 13.428)",
      500: "oklch(64.5% 0.246 16.439)",
      600: "oklch(58.6% 0.253 17.585)",
      700: "oklch(51.4% 0.222 16.935)",
      800: "oklch(45.5% 0.188 13.697)",
    },
    slate: {
      50: "oklch(98.4% 0.003 247.858)",
      100: "oklch(96.8% 0.007 247.896)",
      200: "oklch(92.9% 0.013 255.508)",
      300: "oklch(86.9% 0.022 252.894)",
      400: "oklch(70.4% 0.04 256.788)",
      500: "oklch(55.4% 0.046 257.417)",
      600: "oklch(44.6% 0.043 257.281)",
      700: "oklch(37.2% 0.044 257.287)",
      800: "oklch(27.9% 0.041 260.031)",
      900: "oklch(20.8% 0.042 265.755)",
      950: "oklch(12.9% 0.042 264.695)",
    },
    violet: {
      50: "oklch(96.9% 0.016 293.756)",
      400: "oklch(70.2% 0.183 293.541)",
      500: "oklch(60.6% 0.25 292.717)",
      600: "oklch(54.1% 0.281 293.009)",
      700: "oklch(49.1% 0.27 292.581)",
    },
  },

  pdf: {
    ink: [15, 23, 42],
    muted: [100, 116, 139],
    line: [203, 213, 225],
    soft: [241, 245, 249],
    white: [255, 255, 255],
    mutedLight: [148, 163, 184],
    rose: [190, 24, 93],
    blue: [2, 132, 199],
    pillPaidBg: [220, 252, 231],
    pillPaidText: [22, 101, 52],
    pillUnpaidBg: [254, 243, 199],
    pillUnpaidText: [146, 64, 14],
  },
};

/* ================================================================== */
/* OCEAN (light teal / cyan)                                           */
/* ================================================================== */

const oceanOverrides = {
  core: {
    accent: "#0e7490",
    accentdeep: "#0c5f75",
    accentsoft: "#dff1f4",
    btn: "#0f7f96",
    btnborder: "#0c6b80",
    chip: "#d3e9ee",
    chiptext: "#0b5d70",
  },
  dashboard: {
    accentIcon: "#128296",
    accentStrong: "#0c6475",
    blueText: "#0d6e82",
    blueChipBg: "#dff0f3",
    blueChipIcon: "#178a9f",
    infoBorder: "#c2dfe5",
    progressFill: "#3a9aad",
    chipHover: "#c5e2e8",
    buttonSoft: "#11859a",
    buttonSoftBorder: "#0c6b80",
    selection: "rgba(14, 116, 144, 0.22)",
    chartBlue: "#2b8fa3",
    chartArea: "#3d9fb1",
    chartBar: "#4aa5b6",
    radarRing: "#5aa9b7",
    radarRingSoft: "rgba(90, 169, 183, 0.28)",
    radarFill: "rgba(43, 143, 163, 0.10)",
  },
  map: {
    marker: "#1a8a9d",
    markerRing: "rgba(26, 138, 157, 0.22)",
  },
  shadow: {
    button: "rgba(16, 106, 124, 0.22)",
  },
  marketing: {
    accent: "#0891b2",
    accent2: "#06b6d4",
    accent3: "#22d3ee",
    accentSelection: "rgba(8, 145, 178, 0.16)",
    accentBorder: "rgba(8, 145, 178, 0.35)",
    accentShadowSm: "rgba(8, 145, 178, 0.5)",
    accentShadowMd: "rgba(8, 145, 178, 0.55)",
    accentGlow: "rgba(8, 145, 178, 0.08)",
    accentRing: "rgba(8, 145, 178, 0.12)",
    accentTint: "rgba(8, 145, 178, 0.10)",
    accentClear: "rgba(8, 145, 178, 0)",
  },
  tailwind: {
    blue: {
      50: "#ecfeff",
      100: "#cffafe",
      200: "#a5f3fc",
      300: "#67e8f9",
      400: "#22d3ee",
      500: "#06b6d4",
      600: "#0891b2",
      700: "#0e7490",
      800: "#155e75",
      900: "#164e63",
      950: "#083344",
    },
    indigo: {
      50: "#ecfeff",
      300: "#67e8f9",
      500: "#06b6d4",
      600: "#0891b2",
      700: "#0e7490",
      900: "#164e63",
      950: "#083344",
    },
  },
  pdf: {
    blue: [8, 145, 178],
  },
};

/* ================================================================== */
/* ROYAL (light indigo / violet)                                       */
/* ================================================================== */

const royalOverrides = {
  core: {
    accent: "#6d5aa8",
    accentdeep: "#5b4a91",
    accentsoft: "#ebe8f5",
    btn: "#7160ab",
    btnborder: "#5f4f94",
    chip: "#e4dff2",
    chiptext: "#534385",
  },
  dashboard: {
    accentIcon: "#6f5fa8",
    accentStrong: "#574787",
    blueText: "#62538f",
    blueChipBg: "#eae6f5",
    blueChipIcon: "#7666ae",
    infoBorder: "#d5cfe8",
    progressFill: "#8a7dbb",
    chipHover: "#dcd5ee",
    buttonSoft: "#7565ad",
    buttonSoftBorder: "#5f4f94",
    selection: "rgba(109, 90, 168, 0.22)",
    chartBlue: "#7a6cb0",
    chartArea: "#8b7fc0",
    chartBar: "#988dc9",
    radarRing: "#9a8ec8",
    radarRingSoft: "rgba(154, 142, 200, 0.28)",
    radarFill: "rgba(122, 108, 176, 0.10)",
  },
  map: {
    marker: "#7462ac",
    markerRing: "rgba(116, 98, 172, 0.22)",
  },
  shadow: {
    button: "rgba(88, 72, 140, 0.22)",
  },
  marketing: {
    accent: "#6d5aa8",
    accent2: "#7c6bb5",
    accent3: "#9a8ec8",
    accentSelection: "rgba(109, 90, 168, 0.16)",
    accentBorder: "rgba(109, 90, 168, 0.35)",
    accentShadowSm: "rgba(109, 90, 168, 0.5)",
    accentShadowMd: "rgba(109, 90, 168, 0.55)",
    accentGlow: "rgba(109, 90, 168, 0.08)",
    accentRing: "rgba(109, 90, 168, 0.12)",
    accentTint: "rgba(109, 90, 168, 0.10)",
    accentClear: "rgba(109, 90, 168, 0)",
  },
  tailwind: {
    blue: {
      50: "#eef2ff",
      100: "#e0e7ff",
      200: "#c7d2fe",
      300: "#a5b4fc",
      400: "#818cf8",
      500: "#6366f1",
      600: "#4f46e5",
      700: "#4338ca",
      800: "#3730a3",
      900: "#312e81",
      950: "#1e1b4b",
    },
    indigo: {
      50: "#f5f3ff",
      300: "#c4b5fd",
      500: "#8b5cf6",
      600: "#7c3aed",
      700: "#6d28d9",
      900: "#4c1d95",
      950: "#2e1065",
    },
    cyan: {
      400: "#a78bfa",
    },
  },
  pdf: {
    blue: [109, 90, 168],
  },
};

/* ================================================================== */
/* OBSIDIAN — DARK THEME (neon cyan + deep obsidian)                   */
/* ================================================================== */

const obsidianOverrides = {
  mode: "dark",
  core: {
    canvas: "#070b11",
    panel: "#0b1118",
    topbar: "#0a0f16",
    card: "#111923",
    card2: "#151f2c",
    line: "#223042",
    linesoft: "#192431",
    ink: "#e8eef7",
    ink2: "#a7b7ca",
    ink3: "#7f91a6",
    accent: "#38bdf8",
    accentdeep: "#0ea5e9",
    accentsoft: "#0e2a3d",
    sage: "#34d399",
    sagebg: "#0d2b24",
    amber: "#fbbf24",
    amberbg: "#2e2410",
    rose: "#fb7185",
    rosebg: "#31141c",
    slatebg: "#1a2533",
    btn: "#38bdf8",
    btnborder: "#0ea5e9",
    chip: "#14324a",
    chiptext: "#7dd3fc",
  },

  dashboard: {
    accentIcon: "#4cc3ff",
    accentStrong: "#7dd3fc",
    blueText: "#7dd3fc",
    blueChipBg: "#0f2a40",
    blueChipIcon: "#38bdf8",
    infoBorder: "#1d4d70",
    segmentBg: "#131d29",
    sectionLabel: "#72859a",
    mutedIcon: "#7c8ea3",
    iconMuted: "#6f8298",
    iconInactive: "#5f7288",
    chevronMuted: "#5c6e83",
    inputBorderHover: "#2c6f9e",
    notificationMuted: "#93a5ba",
    dashedBorder: "#263749",
    dashedBorderHover: "#34526e",
    progressTrack: "#1a2634",
    progressFill: "#38bdf8",
    chipHover: "#1a4a6b",
    toggleOff: "#2a3a4d",
    tableHeaderText: "#7e91a6",
    softGridBg: "#0b121a",
    softGridLine: "#152130",
    buttonText: "#06121d",
    buttonTextAlt: "#071522",
    buttonSoft: "#38bdf8",
    buttonSoftBorder: "#0ea5e9",
    backdrop: "#02060b",
    scrollbar: "#263748",
    scrollbarHover: "#3a526c",
    scrollbarSoft: "#223142",
    slateIcon: "#8a9db3",
    errorSoft: "#2a1117",
    selection: "rgba(56, 189, 248, 0.25)",

    sageText: "#6ee7b7",
    sageMuted: "#4fbfa0",
    sageIcon: "#34d399",
    sageBorder: "#1f5a4a",
    sageBorderHover: "#2b735f",
    amberText: "#fcd34d",
    amberIcon: "#fbbf24",
    amberBorder: "#5a441c",
    amberCtaBorder: "#b8862f",
    amberCtaText: "#fff7e6",
    roseText: "#fda4af",
    roseDeep: "#fb7185",
    roseDeepAlt: "#f43f5e",
    roseBorder: "#5a2630",
    roseBorderHover: "#74323f",
    roseCtaBorder: "#c24455",
    roseCtaHover: "#d14a5d",
    roseCtaText: "#fff1f2",

    chartBlue: "#38bdf8",
    chartSage: "#34d399",
    chartAmber: "#fbbf24",
    chartAmberSoft: "#f59e0b",
    chartRose: "#fb7185",
    chartViolet: "#a78bfa",
    chartSlate: "#94a3b8",
    chartArea: "#38bdf8",
    chartBar: "#60a5fa",
    chartGrid: "#1c2a39",
    selectCursorBg: "rgba(56, 189, 248, 0.10)",
    selectIndicator: "#7c8ea3",

    radarRing: "#38bdf8",
    radarRingSoft: "rgba(56, 189, 248, 0.28)",
    radarFill: "rgba(56, 189, 248, 0.12)",
  },

  worker: {
    amberShellBorder: "#5b441b",
    amberShellHover: "#775a22",
    amberIconBg: "#3b2c11",
    amberBody: "#f0d6a4",
    amberHeading: "#fcd34d",
  },

  map: {
    marker: "#38bdf8",
    markerRing: "rgba(56, 189, 248, 0.25)",
    markerRingLive: "rgba(52, 211, 153, 0.28)",
    markerRingStale: "rgba(251, 191, 36, 0.28)",
  },

  avatarRing: {
    blue: "#38bdf8",
    violet: "#a78bfa",
    pink: "#f472b6",
    red: "#fb7185",
  },

  shadow: {
    hairline: "rgba(0, 0, 0, 0.4)",
    control: "rgba(0, 0, 0, 0.5)",
    knob: "rgba(0, 0, 0, 0.6)",
    marker: "rgba(0, 0, 0, 0.55)",
    toast: "rgba(0, 0, 0, 0.55)",
    menu: "rgba(0, 0, 0, 0.65)",
    deep: "rgba(0, 0, 0, 0.7)",
    markerStrong: "rgba(0, 0, 0, 0.75)",
    button: "rgba(56, 189, 248, 0.35)",
  },

  marketing: {
    page: "#070b11",
    line: "#1e2b3a",
    ink: "#e8eef7",
    muted: "#8fa1b6",
    accent: "#38bdf8",
    accent2: "#60a5fa",
    accent3: "#7dd3fc",
    hiVis: "#fbbf24",
    accentSelection: "rgba(56, 189, 248, 0.22)",
    accentBorder: "rgba(56, 189, 248, 0.38)",
    accentShadowSm: "rgba(56, 189, 248, 0.5)",
    accentShadowMd: "rgba(56, 189, 248, 0.55)",
    accentGlow: "rgba(56, 189, 248, 0.10)",
    accentRing: "rgba(56, 189, 248, 0.14)",
    accentTint: "rgba(56, 189, 248, 0.12)",
    accentClear: "rgba(56, 189, 248, 0)",
    gridLine: "rgba(148, 163, 184, 0.10)",
    gridLineSoft: "rgba(148, 163, 184, 0.05)",
    heroGridLine: "rgba(147, 164, 189, 0.07)",
    headerBg: "rgba(7, 11, 17, 0.85)",
    shadowInkSm: "rgba(0, 0, 0, 0.35)",
    shadowInkMd: "rgba(0, 0, 0, 0.4)",
    shadowInkLg: "rgba(0, 0, 0, 0.45)",
    shadowInkXl: "rgba(0, 0, 0, 0.5)",
    emeraldRing: "rgba(52, 211, 153, 0.25)",
    amberShadow: "rgba(251, 191, 36, 0.4)",
    noscriptMuted: "#a7b7ca",
    noscriptStrong: "#e8eef7",
  },

  errorPage: {
    bg: "#05090f",
    text: "#e8eef7",
    accent: "#38bdf8",
    accent2: "#818cf8",
    muted: "#8fa1b6",
    accentHover: "#7dd3fc",
  },

  illustration: {
    bg: "#0a0f16",
    craneDark: "#5b6f8f",
    craneTop: "#7c93b5",
    cabinLight: "#fde68a",
    ground: "#334155",
    mast: "#94a3b8",
    outline: "#cbd5e1",
    green: "#34d399",
    window: "#7dd3fc",
    red: "#fb7185",
  },

  effects: {
    amberGlow: "rgba(251, 191, 36, 0.10)",
    amberBeacon: "rgba(251, 191, 36, 0.85)",
    sky06: "rgba(56, 189, 248, 0.08)",
    sky12: "rgba(56, 189, 248, 0.14)",
    sky15: "rgba(56, 189, 248, 0.18)",
    sky18: "rgba(56, 189, 248, 0.22)",
    sky50: "rgba(56, 189, 248, 0.6)",
    blackShadow: "rgba(0, 0, 0, 0.9)",
  },

  tailwind: {
    white: "#111923",
    slate: {
      50: "#0b1118",
      100: "#111a25",
      200: "#1b2634",
      300: "#2a394c",
      400: "#7c8ea3",
      500: "#94a3b8",
      600: "#a9b8ca",
      700: "#c2cedd",
      800: "#d6e0eb",
      900: "#edf2f8",
      950: "#f8fafc",
    },
    blue: {
      50: "#082032",
      100: "#0b2b43",
      200: "#0f3b5c",
      300: "#155e85",
      400: "#38bdf8",
      500: "#38bdf8",
      600: "#4cc3ff",
      700: "#7dd3fc",
      800: "#a5e3ff",
      900: "#bae6fd",
      950: "#e0f2fe",
    },
    indigo: {
      50: "#14152e",
      300: "#a5b4fc",
      500: "#818cf8",
      600: "#818cf8",
      700: "#a5b4fc",
      900: "#312e81",
      950: "#1e1b4b",
    },
    cyan: {
      400: "#22d3ee",
    },
    emerald: {
      50: "#0c2a22",
      300: "#6ee7b7",
      400: "#34d399",
      500: "#10b981",
      600: "#34d399",
      700: "#6ee7b7",
    },
    amber: {
      50: "#2a2110",
      400: "#fbbf24",
      500: "#f59e0b",
      600: "#fbbf24",
      700: "#fcd34d",
      800: "#fde68a",
    },
    rose: {
      50: "#30141c",
      400: "#fb7185",
      500: "#f43f5e",
      600: "#fb7185",
      700: "#fda4af",
      800: "#fecdd3",
    },
    red: {
      50: "#2e1318",
      400: "#f87171",
      500: "#ef4444",
      600: "#f87171",
      700: "#fca5a5",
    },
    violet: {
      50: "#1f1938",
      400: "#a78bfa",
      500: "#8b5cf6",
      600: "#a78bfa",
      700: "#c4b5fd",
    },
    purple: {
      50: "#241638",
      500: "#c084fc",
      700: "#d8b4fe",
    },
  },
};

/* ================================================================== */
/* MERGE + THEMES                                                      */
/* ================================================================== */

const isPlainObject = (value) =>
  Boolean(value) &&
  typeof value === "object" &&
  !Array.isArray(value);

const mergeTheme = (base, overrides) => {
  const result = { ...base };
  if (!isPlainObject(overrides)) return result;

  for (const [key, value] of Object.entries(overrides)) {
    if (isPlainObject(value) && isPlainObject(base[key])) {
      result[key] = mergeTheme(base[key], value);
    } else {
      result[key] = value;
    }
  }

  return result;
};

const createTheme = (overrides = {}) => mergeTheme(baseTheme, overrides);

export const themes = {
  proovix: createTheme(),
  ocean: createTheme(oceanOverrides),
  royal: createTheme(royalOverrides),
  obsidian: createTheme(obsidianOverrides),
};

export const themeNames = Object.keys(themes);

/** Active theme (activeThemeName se select hota hai). */
export const theme = themes[activeThemeName] || themes.proovix;

/* ================================================================== */
/* CSS VARIABLES                                                       */
/* ================================================================== */

const kebab = (value) =>
  String(value)
    .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
    .toLowerCase();

const collectVars = (value, prefix, out) => {
  if (typeof value === "string") {
    out[prefix] = value;
    return out;
  }
  if (Array.isArray(value) || !value || typeof value !== "object") {
    return out;
  }
  for (const [key, child] of Object.entries(value)) {
    collectVars(child, `${prefix}-${kebab(key)}`, out);
  }
  return out;
};

const resolveTheme = (value) => {
  if (!value) return theme;
  if (typeof value === "string") return themes[value] || theme;
  return value;
};

/** Dark theme detect karne ke liye (logo, illustrations, etc.). */
export const isDarkTheme = (themeOrName = activeThemeName) =>
  resolveTheme(themeOrName).mode === "dark";

/**
 * getThemeVars()              → active theme
 * getThemeVars("obsidian")    → dark theme
 * getThemeVars(themes.ocean)  → ocean theme
 */
export function getThemeVars(themeOrName = activeThemeName) {
  const selected = resolveTheme(themeOrName);
  const vars = {};

  for (const [key, value] of Object.entries(selected.core)) {
    vars[`--color-${key}`] = value;
    vars[`--pv-core-${kebab(key)}`] = value;
  }

  for (const [key, value] of Object.entries(selected.tailwind)) {
    if (typeof value === "string") {
      vars[`--color-${key}`] = value;
    } else {
      for (const [shade, color] of Object.entries(value)) {
        vars[`--color-${key}-${shade}`] = color;
      }
    }
  }

  for (const [group, value] of Object.entries(selected)) {
    if (group === "core" || group === "tailwind" || group === "pdf") continue;
    collectVars(value, `--pv-${kebab(group)}`, vars);
  }

  return vars;
}

/**
 * applyTheme()                          → active theme on document root
 * applyTheme("obsidian")                → dark theme on document root
 * applyTheme(managerRootEl, "obsidian") → dark sirf manager dashboard scope me
 */
export function applyTheme(root, themeOrName) {
  if (typeof root === "string" && themeOrName === undefined) {
    themeOrName = root;
    root = null;
  }

  const target =
    root || (typeof document !== "undefined" ? document.documentElement : null);
  if (!target) return;

  const selected = resolveTheme(themeOrName);

  for (const [name, value] of Object.entries(getThemeVars(selected))) {
    target.style.setProperty(name, value);
  }

  if (typeof document !== "undefined" && target === document.documentElement) {
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", selected.tailwind.white);
  }
}