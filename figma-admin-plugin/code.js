// ============================================================================
// COSMETIC E-COMMERCE — ENTERPRISE ADMIN CRM & CMS SUITE
// Master Figma Plugin (100% Paint-Styles Bound, Vazirmatn RTL-First, Anti-Slop)
// ============================================================================

(async function main() {
  figma.notify("⏳ در حال ساخت پنل مدیریت یکپارچه، سیستم دیزاین و تمام صفحات CRM...", { timeout: 4000 });

  try {
    // ------------------------------------------------------------------------
    // 1. EXACT BRAND COLOR PALETTE & TOKENS
    // ------------------------------------------------------------------------
    function hexToRgb(hex) {
      hex = hex.replace("#", "");
      if (hex.length === 3) hex = hex.split("").map(c => c + c).join("");
      const num = parseInt(hex, 16);
      return {
        r: ((num >> 16) & 255) / 255,
        g: ((num >> 8) & 255) / 255,
        b: (num & 255) / 255
      };
    }

    const PALETTE = {
      berry10: "#FFF0F7",       // Soft Tint
      berry20: "#FFD0E7",       // Hover Surface
      berry30: "#FFAFD6",       // Border Accent
      berry40: "#FF8EC6",       // Tag / Pill
      berry60: "#E24F97",       // Main Brand Primary CTA
      berry70: "#C03479",       // Primary Hover / Focus
      berry80: "#9E1E5D",       // Active / Pressed
      berry100: "#200412",      // Dark Contrast

      emerald10: "#F0FFF8",     // Success Tint
      emerald20: "#D0FFE8",     // Filter Tag Fill
      emerald30: "#AFFFD8",     // Active Tab Fill
      emerald70: "#34C07D",     // Positive CTA
      emerald80: "#1E9E61",     // In-Stock & Guarantee Text
      emerald100: "#035A30",    // Forest Green Border

      obsidian: "#0A0B12",      // Master Dark Base
      obsidianMuted: "#161922", // Secondary Dark Surface
      obsidianBorder: "#242938",// Dark Border

      amber: "#D97706",         // Warning Low Stock
      amberTint: "#FEF3C7",     // Warning BG
      red: "#DC2626",           // Danger Out of Stock
      redTint: "#FEE2E2",       // Danger BG
      blue: "#1890FF",          // Action Blue / SnappPay
      blueTint: "#EFF6FF",

      bg: "#F8FAFC",            // Workspace background
      white: "#FFFFFF",         // Card surface
      border: "#E2E8F0",        // Standard card border
      borderMuted: "#F1F5F9",   // Subtle row divider

      textMain: "#0F172A",      // Primary high-contrast text
      textMuted: "#64748B",     // Secondary metadata
      textLight: "#94A3B8",     // Placeholders / Subdued
      sidebarText: "#CBD5E1"    // Dark sidebar text
    };

    // ------------------------------------------------------------------------
    // 2. NATIVE FIGMA PAINT STYLES (Centralized Theme Engine)
    // ------------------------------------------------------------------------
    const paintStyles = {};

    const styleDefinitions = [
      { name: "Brand / Primary (Berry 60)", hex: PALETTE.berry60 },
      { name: "Brand / Primary-Hover (Berry 70)", hex: PALETTE.berry70 },
      { name: "Brand / Primary-Tint (Berry 10)", hex: PALETTE.berry10 },
      { name: "Brand / Primary-Border (Berry 30)", hex: PALETTE.berry30 },
      { name: "Brand / Obsidian Base", hex: PALETTE.obsidian },
      { name: "Brand / Obsidian Muted", hex: PALETTE.obsidianMuted },
      { name: "Brand / Obsidian Border", hex: PALETTE.obsidianBorder },
      { name: "Semantic / Success (Emerald 80)", hex: PALETTE.emerald80 },
      { name: "Semantic / Success-Tint (Emerald 10)", hex: PALETTE.emerald10 },
      { name: "Semantic / Warning (Amber)", hex: PALETTE.amber },
      { name: "Semantic / Warning-Tint", hex: PALETTE.amberTint },
      { name: "Semantic / Danger (Red)", hex: PALETTE.red },
      { name: "Semantic / Danger-Tint", hex: PALETTE.redTint },
      { name: "Semantic / Action Blue (SnappPay)", hex: PALETTE.blue },
      { name: "Semantic / Action Blue-Tint", hex: PALETTE.blueTint },
      { name: "Neutral / Background", hex: PALETTE.bg },
      { name: "Neutral / Surface White", hex: PALETTE.white },
      { name: "Neutral / Border", hex: PALETTE.border },
      { name: "Neutral / Border-Muted", hex: PALETTE.borderMuted },
      { name: "Text / Primary (Slate 900)", hex: PALETTE.textMain },
      { name: "Text / Muted (Slate 500)", hex: PALETTE.textMuted },
      { name: "Text / Light (Slate 400)", hex: PALETTE.textLight },
      { name: "Text / Inverse (White)", hex: PALETTE.white },
      { name: "Text / Sidebar (Slate 300)", hex: PALETTE.sidebarText }
    ];

    for (const def of styleDefinitions) {
      let s = figma.getLocalPaintStyles().find(x => x.name === def.name);
      if (!s) {
        s = figma.createPaintStyle();
        s.name = def.name;
      }
      s.paints = [{ type: "SOLID", color: hexToRgb(def.hex), opacity: 1 }];
      paintStyles[def.name] = s;
    }

    function applyFill(node, styleName, fallbackHex = null) {
      const s = paintStyles[styleName];
      if (s) {
        node.fillStyleId = s.id;
      } else if (fallbackHex) {
        node.fills = [{ type: "SOLID", color: hexToRgb(fallbackHex), opacity: 1 }];
      }
    }

    function applyStroke(node, styleName, weight = 1, fallbackHex = null) {
      const s = paintStyles[styleName];
      if (s) {
        node.strokeStyleId = s.id;
        node.strokeWeight = weight;
      } else if (fallbackHex) {
        node.strokes = [{ type: "SOLID", color: hexToRgb(fallbackHex), opacity: 1 }];
        node.strokeWeight = weight;
      }
    }

    // ------------------------------------------------------------------------
    // 3. FONT LOADING (Google Fonts Vazirmatn + Robust Fallbacks)
    // ------------------------------------------------------------------------
    let fontReg = { family: "Inter", style: "Regular" };
    let fontMed = { family: "Inter", style: "Medium" };
    let fontBold = { family: "Inter", style: "Bold" };

    const persianCandidates = [
      { family: "Vazirmatn", reg: "Regular", med: "Medium", bold: "Bold" },
      { family: "Estedad", reg: "Regular", med: "Medium", bold: "Bold" },
      { family: "Tahoma", reg: "Regular", med: "Regular", bold: "Bold" },
      { family: "Arial", reg: "Regular", med: "Regular", bold: "Bold" },
      { family: "Segoe UI", reg: "Regular", med: "Regular", bold: "Bold" },
      { family: "Inter", reg: "Regular", med: "Medium", bold: "Bold" }
    ];

    for (const cand of persianCandidates) {
      try {
        await figma.loadFontAsync({ family: cand.family, style: cand.reg });
        try { await figma.loadFontAsync({ family: cand.family, style: cand.med }); } catch(e) {}
        try { await figma.loadFontAsync({ family: cand.family, style: cand.bold }); } catch(e) {}
        fontReg = { family: cand.family, style: cand.reg };
        fontMed = { family: cand.family, style: cand.med || cand.reg };
        fontBold = { family: cand.family, style: cand.bold || cand.reg };
        console.log("Successfully active font:", cand.family);
        break;
      } catch (err) {
        // Continue to next candidate
      }
    }

    // Guarantee basic fallback is loaded
    try { await figma.loadFontAsync(fontReg); } catch(e) {}
    try { await figma.loadFontAsync(fontMed); } catch(e) {}
    try { await figma.loadFontAsync(fontBold); } catch(e) {}

    // ------------------------------------------------------------------------
    // 4. VECTOR ICONS (ANTI-SLOP: ZERO EMOJIS, 100% CLEAN GEOMETRIC VECTORS)
    // ------------------------------------------------------------------------
    function createVectorIcon(type, size = 16, strokeStyle = "Text / Muted (Slate 500)") {
      const iconFrame = figma.createFrame();
      iconFrame.name = "Icon / " + type;
      iconFrame.resize(size, size);
      iconFrame.fills = [];
      iconFrame.clipsContent = false;
      iconFrame.layoutPositioning = "AUTO";

      let svgPath = "";
      switch(type) {
        case "search":
          svgPath = '<circle cx="11" cy="11" r="7"/><line x1="16.5" y1="16.5" x2="22" y2="22"/>';
          break;
        case "edit":
          svgPath = '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>';
          break;
        case "catalog":
          svgPath = '<path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22" x2="12" y2="12"/>';
          break;
        case "orders":
          svgPath = '<path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/>';
          break;
        case "crm":
          svgPath = '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>';
          break;
        case "quiz":
          svgPath = '<line x1="6" y1="3" x2="6" y2="15"/><circle cx="18" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M18 9a9 9 0 0 1-9 9"/>';
          break;
        case "settings":
          svgPath = '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>';
          break;
        case "printer":
          svgPath = '<polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>';
          break;
        case "barcode":
          svgPath = '<line x1="3" y1="5" x2="3" y2="19"/><line x1="7" y1="5" x2="7" y2="19"/><line x1="10" y1="5" x2="10" y2="19"/><line x1="14" y1="5" x2="14" y2="19"/><line x1="17" y1="5" x2="17" y2="19"/><line x1="21" y1="5" x2="21" y2="19"/>';
          break;
        case "tag":
          svgPath = '<path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/>';
          break;
        case "chart":
          svgPath = '<line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/>';
          break;
        default:
          svgPath = '<circle cx="12" cy="12" r="9"/>';
      }

      const svgString = `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="#64748B" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg">${svgPath}</svg>`;
      try {
        const svgNode = figma.createNodeFromSvg(svgString);
        for (const child of svgNode.children) {
          applyStroke(child, strokeStyle, 1.75, "#64748B");
          iconFrame.appendChild(child);
        }
        svgNode.remove();
      } catch(e) {
        const dot = figma.createEllipse();
        dot.resize(size * 0.6, size * 0.6);
        applyFill(dot, strokeStyle, "#64748B");
        iconFrame.appendChild(dot);
      }
      return iconFrame;
    }

    // ------------------------------------------------------------------------
    // 5. SAFE 3-PAGE SETUP (Starter Plan Discipline: Max 3 Pages per File)
    // ------------------------------------------------------------------------
    const existingPages = figma.root.children;
    let page1 = existingPages[0];
    page1.name = "🎨 Foundations & Design Tokens";

    let page2 = existingPages.length > 1 ? existingPages[1] : null;
    if (!page2 && figma.root.children.length < 3) {
      try { page2 = figma.createPage(); } catch(e) { page2 = page1; }
    } else if (!page2) {
      page2 = page1;
    }
    if (page2 !== page1) page2.name = "🧩 Master Components & Variants";

    let page3 = existingPages.length > 2 ? existingPages[2] : null;
    if (!page3 && figma.root.children.length < 3) {
      try { page3 = figma.createPage(); } catch(e) { page3 = (page2 !== page1 ? page2 : page1); }
    } else if (!page3) {
      page3 = (page2 !== page1 ? page2 : page1);
    }
    if (page3 !== page1 && page3 !== page2) page3.name = "🖥️ Admin Dashboard Screens";

    // Clean previous content on these pages safely
    const uniquePages = [page1, page2, page3].filter((p, idx, self) => self.indexOf(p) === idx);
    for (const p of uniquePages) {
      for (const child of [...p.children]) {
        try { child.remove(); } catch(e) {}
      }
    }

    // ------------------------------------------------------------------------
    // 6. ROCK-SOLID NODE BUILDERS & ZERO-CLIPPING TEXT ENGINE
    // ------------------------------------------------------------------------
    function makeFrame(name, dir = "VERTICAL", spacing = 0, pad = [0, 0, 0, 0], bgStyle = null, strokeStyle = null, strokeW = 1) {
      const f = figma.createFrame();
      f.name = name;
      f.layoutMode = dir;
      f.itemSpacing = spacing;
      f.paddingTop = pad[0];
      f.paddingRight = pad[1];
      f.paddingBottom = pad[2];
      f.paddingLeft = pad[3];
      f.clipsContent = false; // CRITICAL: NEVER CLIP TEXT OR GLYPHS!
      f.layoutPositioning = "AUTO";
      if (bgStyle) applyFill(f, bgStyle);
      else f.fills = [];
      if (strokeStyle) applyStroke(f, strokeStyle, strokeW);
      return f;
    }

    function makeComponent(name, dir = "VERTICAL", spacing = 0, pad = [0, 0, 0, 0], bgStyle = null, strokeStyle = null, strokeW = 1) {
      const c = figma.createComponent();
      c.name = name;
      c.layoutMode = dir;
      c.itemSpacing = spacing;
      c.paddingTop = pad[0];
      c.paddingRight = pad[1];
      c.paddingBottom = pad[2];
      c.paddingLeft = pad[3];
      c.clipsContent = false; // CRITICAL: NEVER CLIP TEXT!
      c.layoutPositioning = "AUTO";
      if (bgStyle) applyFill(c, bgStyle);
      else c.fills = [];
      if (strokeStyle) applyStroke(c, strokeStyle, strokeW);
      return c;
    }

    function makeText(str, font = fontReg, size = 12, styleName = "Text / Primary (Slate 900)", name = "Label", align = "RIGHT", fixedWidth = null) {
      const t = figma.createText();
      t.name = name;
      t.fontName = font;
      t.fontSize = size;
      t.characters = String(str);
      t.textAlignHorizontal = align;
      if (fixedWidth) {
        t.resize(fixedWidth, t.height);
        t.textAutoResize = "HEIGHT";
      } else {
        t.textAutoResize = "WIDTH_AND_HEIGHT";
      }
      applyFill(t, styleName);
      return t;
    }

    function createVariantSet(name, components, parentNode, setX = 0, setY = 0, spacing = 20) {
      for (const c of components) {
        parentNode.appendChild(c);
        c.layoutPositioning = "AUTO";
      }
      const compSet = figma.combineAsVariants(components, parentNode);
      compSet.name = name;
      compSet.x = setX;
      compSet.y = setY;
      compSet.layoutMode = "HORIZONTAL";
      compSet.itemSpacing = spacing;
      compSet.paddingTop = 20;
      compSet.paddingRight = 20;
      compSet.paddingBottom = 20;
      compSet.paddingLeft = 20;
      compSet.clipsContent = false;
      return compSet;
    }

    function getVariant(compSet, criteria) {
      if (!compSet || !compSet.children || compSet.children.length === 0) return null;
      let target = null;
      if (typeof criteria === "string") {
        target = compSet.children.find(c => c.name && c.name.includes(criteria));
      } else if (typeof criteria === "object") {
        target = compSet.children.find(c => {
          return c.name && Object.entries(criteria).every(([k, v]) => c.name.includes(k + "=" + v));
        });
      }
      if (!target) target = compSet.defaultVariant || compSet.children[0];
      return target;
    }

    function getVariantInstance(compSet, criteria) {
      const v = getVariant(compSet, criteria);
      if (v && typeof v.createInstance === "function") {
        const inst = v.createInstance();
        inst.layoutPositioning = "AUTO";
        inst.clipsContent = false;
        return inst;
      }
      if (v && typeof v.clone === "function") {
        const cl = v.clone();
        cl.clipsContent = false;
        return cl;
      }
      return makeFrame("Fallback Instance", "HORIZONTAL", 0, [4, 8, 4, 8]);
    }

    function overrideText(node, labelName, newCharacters) {
      try {
        const t = node.findOne(n => n.type === "TEXT" && (n.name === labelName || labelName === "*"));
        if (t) {
          t.characters = String(newCharacters);
          t.textAutoResize = "WIDTH_AND_HEIGHT";
        }
      } catch (e) {}
    }

    // Helper to create beautiful cosmetic thumbnails (not black circles!)
    function makeCosmeticThumb(size = 32, hexColor = "#FFF0F7", borderColor = "#FFD0E7", iconColor = "#E24F97") {
      const f = figma.createFrame();
      f.name = "Cosmetic Thumb";
      f.resize(size, size);
      f.cornerRadius = 6;
      f.clipsContent = false;
      f.fills = [{ type: "SOLID", color: hexToRgb(hexColor) }];
      f.strokes = [{ type: "SOLID", color: hexToRgb(borderColor) }];
      f.strokeWeight = 1;
      f.layoutMode = "HORIZONTAL";
      f.counterAxisAlignItems = "CENTER";
      f.primaryAxisAlignItems = "CENTER";

      const dot = figma.createEllipse();
      dot.resize(size * 0.45, size * 0.45);
      dot.fills = [{ type: "SOLID", color: hexToRgb(iconColor) }];
      f.appendChild(dot);
      return f;
    }

    // ========================================================================
    // PAGE 1: 🎨 FOUNDATIONS & DESIGN TOKENS
    // ========================================================================
    figma.currentPage = page1;

    const p1Header = makeFrame("Page 1 Header", "VERTICAL", 8, [24, 28, 24, 28], "Brand / Obsidian Base");
    p1Header.resize(1440, 130);
    p1Header.x = 0; p1Header.y = 0;
    p1Header.appendChild(makeText("Cosmetic Admin CRM — Foundations & Design Tokens", fontBold, 18, "Text / Inverse (White)", "Title", "RIGHT"));
    p1Header.appendChild(makeText("سیستم توکن‌های متصل به Paint Styles فیگما. با تغییر هر رنگ در پنل راست، تمام داشبورد به صورت زنده آپدیت می‌شود.", fontMed, 12, "Text / Sidebar (Slate 300)", "Sub", "RIGHT"));
    p1Header.appendChild(makeText("تایپوگرافی فعال: " + fontReg.family + " | رنگ شاخص: #E24F97 (Berry) | رنگ ارگانیک: #1E9E61 (Emerald) | پایه: #0A0B12", fontReg, 11, "Brand / Primary (Berry 60)", "Meta", "RIGHT"));
    page1.appendChild(p1Header);

    // Color Swatches Cards (Bound to Styles)
    const colorFrame = makeFrame("01 - Color Styles Library (Bound to Paint Styles)", "VERTICAL", 16, [24, 24, 24, 24], "Neutral / Surface White", "Neutral / Border");
    colorFrame.cornerRadius = 8; colorFrame.resize(1440, 360); colorFrame.x = 0; colorFrame.y = 160;
    colorFrame.appendChild(makeText("استایل‌های رنگی بومی فیگما (Paint Styles)", fontBold, 14, "Text / Primary (Slate 900)", "Title", "RIGHT"));

    const swGrid = makeFrame("Swatches Grid", "HORIZONTAL", 16);
    swGrid.resize(1392, 260);

    const swatchGroups = [
      { name: "Brand Primary (Berry)", swatches: [
        { label: "Berry 60 (Main)", style: "Brand / Primary (Berry 60)" },
        { label: "Berry 70 (Hover)", style: "Brand / Primary-Hover (Berry 70)" },
        { label: "Berry 10 (Tint)", style: "Brand / Primary-Tint (Berry 10)" },
        { label: "Berry 30 (Border)", style: "Brand / Primary-Border (Berry 30)" }
      ]},
      { name: "Bio-Green (Emerald)", swatches: [
        { label: "Emerald 80 (Main)", style: "Semantic / Success (Emerald 80)" },
        { label: "Emerald 10 (Tint)", style: "Semantic / Success-Tint (Emerald 10)" }
      ]},
      { name: "Dark Neutral (Obsidian)", swatches: [
        { label: "Obsidian Base", style: "Brand / Obsidian Base" },
        { label: "Obsidian Muted", style: "Brand / Obsidian Muted" },
        { label: "Obsidian Border", style: "Brand / Obsidian Border" }
      ]},
      { name: "Semantics & Status", swatches: [
        { label: "Warning (Amber)", style: "Semantic / Warning (Amber)" },
        { label: "Danger (Red)", style: "Semantic / Danger (Red)" },
        { label: "Action Blue (SnappPay)", style: "Semantic / Action Blue (SnappPay)" }
      ]}
    ];

    for (const grp of swatchGroups) {
      const gBox = makeFrame("Group: " + grp.name, "VERTICAL", 10, [12, 14, 12, 14], "Neutral / Background", "Neutral / Border");
      gBox.cornerRadius = 6; gBox.resize(324, 240);
      gBox.appendChild(makeText(grp.name, fontBold, 11, "Text / Primary (Slate 900)", "T", "RIGHT"));

      for (const sw of grp.swatches) {
        const sRow = makeFrame("Row", "HORIZONTAL", 10, [0, 0, 0, 0]);
        sRow.counterAxisAlignItems = "CENTER";
        const dot = figma.createEllipse();
        dot.resize(20, 20);
        applyFill(dot, sw.style);
        applyStroke(dot, "Neutral / Border", 1);
        sRow.appendChild(dot);
        sRow.appendChild(makeText(sw.label, fontReg, 11, "Text / Primary (Slate 900)", "Lbl", "RIGHT"));
        gBox.appendChild(sRow);
      }
      swGrid.appendChild(gBox);
    }
    colorFrame.appendChild(swGrid);
    page1.appendChild(colorFrame);

    // Typography Hierarchy Card
    const typoFrame = makeFrame("02 - Typography Hierarchy & Text Tokens", "VERTICAL", 14, [24, 24, 24, 24], "Neutral / Surface White", "Neutral / Border");
    typoFrame.cornerRadius = 8; typoFrame.resize(1440, 280); typoFrame.x = 0; typoFrame.y = 550;
    typoFrame.appendChild(makeText("مقیاس تایپوگرافی فارسی (" + fontReg.family + ") و افکت‌های بلور شیشه‌ای (کامنت‌های ۷ و ۴۴)", fontBold, 14, "Text / Primary (Slate 900)", "T", "RIGHT"));

    const tRows = [
      { tag: "Heading 1 / Bold 20", size: 20, font: fontBold, sample: "کاتالوگ جامع کالاها و مدیریت موجودی چندبعدی" },
      { tag: "Heading 2 / Bold 15", size: 15, font: fontBold, sample: "کرم پودر مات ۲۴ ساعته اینفائیبل لورال پاریس ۳۰ میل" },
      { tag: "Body Regular / 12", size: 12, font: fontReg, sample: "فرمولاسیون سبک با ماندگاری بالا، حاوی نیاسینامید و زینک برای کنترل چربی پوست و منافذ باز." },
      { tag: "Metadata Muted / 10", size: 10, font: fontMed, sample: "شناسه محصول (SKU): LOR-INF-110 • کد رهگیری پستی: ۳۴۹۸۱۰۲۹۳۸۴۷۱۲۰ • اقساط ۴ ماهه اسنپ‌پی: ۱۸۵,۰۰۰ تومان" }
    ];
    for (const tr of tRows) {
      const row = makeFrame("Typo Row", "HORIZONTAL", 24, [6, 12, 6, 12], "Neutral / Background");
      row.cornerRadius = 4; row.resize(1392, 40); row.counterAxisAlignItems = "CENTER";
      row.appendChild(makeText(tr.tag, fontBold, 11, "Brand / Primary (Berry 60)", "Tag", "LEFT", 180));
      row.appendChild(makeText(tr.sample, tr.font, tr.size, "Text / Primary (Slate 900)", "Sample", "RIGHT"));
      typoFrame.appendChild(row);
    }
    page1.appendChild(typoFrame);

    // ========================================================================
    // PAGE 2: 🧩 MASTER COMPONENTS & VARIANTS
    // ========================================================================
    figma.currentPage = page2;

    const p2Header = makeFrame("Page 2 Header", "VERTICAL", 8, [24, 28, 24, 28], "Brand / Obsidian Base");
    p2Header.resize(1440, 100); p2Header.x = 0; p2Header.y = 0;
    p2Header.appendChild(makeText("Cosmetic Admin CRM — Master Components & Design System Variants", fontBold, 18, "Text / Inverse (White)", "Title", "RIGHT"));
    p2Header.appendChild(makeText("کامپوننت‌های اتمیک با واریانت‌های کامل (دکمه‌ها، بج‌های وضعیت، تاگل‌ها، اینپوت‌ها و سایدبار ادمین).", fontMed, 12, "Text / Sidebar (Slate 300)", "Sub", "RIGHT"));
    page2.appendChild(p2Header);

    // 1. BUTTON COMPONENT (Variants: Primary, Secondary, Danger, Ghost | Sizes: SM, MD)
    const btnVariants = [];
    const btnConfigs = [
      { type: "Primary", size: "MD", pad: [10, 20, 10, 20], font: fontBold, fSize: 12, bg: "Brand / Primary (Berry 60)", textCol: "Text / Inverse (White)" },
      { type: "Primary", size: "SM", pad: [6, 12, 6, 12], font: fontMed, fSize: 11, bg: "Brand / Primary (Berry 60)", textCol: "Text / Inverse (White)" },
      { type: "Secondary", size: "MD", pad: [10, 18, 10, 18], font: fontBold, fSize: 12, bg: "Neutral / Surface White", textCol: "Text / Primary (Slate 900)", border: "Neutral / Border" },
      { type: "Secondary", size: "SM", pad: [6, 12, 6, 12], font: fontMed, fSize: 11, bg: "Neutral / Surface White", textCol: "Text / Primary (Slate 900)", border: "Neutral / Border" },
      { type: "Danger", size: "MD", pad: [10, 18, 10, 18], font: fontBold, fSize: 12, bg: "Semantic / Danger-Tint", textCol: "Semantic / Danger (Red)", border: "Semantic / Danger (Red)" },
      { type: "Ghost", size: "MD", pad: [10, 14, 10, 14], font: fontMed, fSize: 12, bg: null, textCol: "Text / Muted (Slate 500)" }
    ];
    for (const cfg of btnConfigs) {
      const bComp = makeComponent(`Type=${cfg.type}, Size=${cfg.size}`, "HORIZONTAL", 8, cfg.pad, cfg.bg, cfg.border);
      bComp.cornerRadius = 6; bComp.counterAxisAlignItems = "CENTER";
      bComp.appendChild(makeText("دکمه عملیات", cfg.font, cfg.fSize, cfg.textCol, "Label"));
      btnVariants.push(bComp);
    }
    const btnCompSet = createVariantSet("Button", btnVariants, page2, 0, 140, 16);

    // 2. STATUS BADGES (7 Variants)
    const badgeVariants = [];
    const badgeConfigs = [
      { status: "InStock", label: "موجود در انبار", col: "Semantic / Success (Emerald 80)", bg: "Semantic / Success-Tint (Emerald 10)" },
      { status: "LowStock", label: "کمبود انبار (محدود)", col: "Semantic / Warning (Amber)", bg: "Semantic / Warning-Tint" },
      { status: "OutOfStock", label: "اتمام موجودی", col: "Semantic / Danger (Red)", bg: "Semantic / Danger-Tint" },
      { status: "Processing", label: "در حال پردازش انبار", col: "Brand / Primary (Berry 60)", bg: "Brand / Primary-Tint (Berry 10)" },
      { status: "Delivered", label: "تحویل پست شد", col: "Semantic / Success (Emerald 80)", bg: "Semantic / Success-Tint (Emerald 10)" },
      { status: "VIP", label: "سطح طلایی VIP", col: "Semantic / Success (Emerald 80)", bg: "Semantic / Success-Tint (Emerald 10)" },
      { status: "SnappPay", label: "اقساط اسنپ‌پی: فعال", col: "Semantic / Action Blue (SnappPay)", bg: "Semantic / Action Blue-Tint" }
    ];
    for (const b of badgeConfigs) {
      const bgComp = makeComponent(`Status=${b.status}`, "HORIZONTAL", 6, [4, 10, 4, 10], b.bg, b.col);
      bgComp.cornerRadius = 12; bgComp.counterAxisAlignItems = "CENTER";
      const dot = figma.createEllipse(); dot.resize(6, 6); applyFill(dot, b.col);
      bgComp.appendChild(dot);
      bgComp.appendChild(makeText(b.label, fontBold, 10, b.col, "Label"));
      badgeVariants.push(bgComp);
    }
    const badgeCompSet = createVariantSet("Status Badge", badgeVariants, page2, 0, 240, 16);

    // 3. SWITCH TOGGLE (2 Variants: ON / OFF)
    const switchVariants = [];
    const swOn = makeComponent("State=ON", "HORIZONTAL", 0, [3, 4, 3, 4], "Brand / Primary (Berry 60)");
    swOn.resize(44, 24); swOn.cornerRadius = 12; swOn.counterAxisAlignItems = "CENTER"; swOn.primaryAxisAlignItems = "MAX";
    const knobOn = figma.createEllipse(); knobOn.resize(18, 18); applyFill(knobOn, "Neutral / Surface White");
    swOn.appendChild(knobOn);
    switchVariants.push(swOn);

    const swOff = makeComponent("State=OFF", "HORIZONTAL", 0, [3, 4, 3, 4], "Neutral / Border");
    swOff.resize(44, 24); swOff.cornerRadius = 12; swOff.counterAxisAlignItems = "CENTER"; swOff.primaryAxisAlignItems = "MIN";
    const knobOff = figma.createEllipse(); knobOff.resize(18, 18); applyFill(knobOff, "Neutral / Surface White");
    swOff.appendChild(knobOff);
    switchVariants.push(swOff);
    const switchCompSet = createVariantSet("Control / Switch Toggle", switchVariants, page2, 0, 330, 16);

    // 4. TAB ITEM (2 Variants: Active / Inactive)
    const tabVariants = [];
    const tActive = makeComponent("State=Active", "HORIZONTAL", 6, [8, 16, 8, 16], "Brand / Primary-Tint (Berry 10)", "Brand / Primary-Border (Berry 30)");
    tActive.cornerRadius = 6; tActive.counterAxisAlignItems = "CENTER";
    tActive.appendChild(makeText("عنوان تب فعال", fontBold, 11, "Brand / Primary (Berry 60)", "Label"));
    tabVariants.push(tActive);

    const tInactive = makeComponent("State=Inactive", "HORIZONTAL", 6, [8, 16, 8, 16]);
    tInactive.cornerRadius = 6; tInactive.counterAxisAlignItems = "CENTER";
    tInactive.appendChild(makeText("عنوان تب عادی", fontMed, 11, "Text / Muted (Slate 500)", "Label"));
    tabVariants.push(tInactive);
    const tabCompSet = createVariantSet("Navigation / Tab Item", tabVariants, page2, 0, 410, 16);

    // 5. INPUT FIELD (3 Variants: Default / Focused / Filled)
    const inputVariants = [];
    const inDef = makeComponent("State=Default", "HORIZONTAL", 8, [9, 14, 9, 14], "Neutral / Surface White", "Neutral / Border");
    inDef.resize(280, 38); inDef.cornerRadius = 6; inDef.counterAxisAlignItems = "CENTER";
    inDef.appendChild(makeText("متن پیش‌فرض ورودی...", fontReg, 11, "Text / Light (Slate 400)", "Value"));
    inputVariants.push(inDef);

    const inFoc = makeComponent("State=Focused", "HORIZONTAL", 8, [9, 14, 9, 14], "Neutral / Surface White", "Brand / Primary (Berry 60)", 1.5);
    inFoc.resize(280, 38); inFoc.cornerRadius = 6; inFoc.counterAxisAlignItems = "CENTER";
    inFoc.appendChild(makeText("متن در حال ویرایش...", fontMed, 11, "Text / Primary (Slate 900)", "Value"));
    inputVariants.push(inFoc);

    const inFill = makeComponent("State=Filled", "HORIZONTAL", 8, [9, 14, 9, 14], "Neutral / Background", "Neutral / Border");
    inFill.resize(280, 38); inFill.cornerRadius = 6; inFill.counterAxisAlignItems = "CENTER";
    inFill.appendChild(makeText("مقدار انتخاب‌شده ▼", fontMed, 11, "Text / Primary (Slate 900)", "Value"));
    inputVariants.push(inFill);
    const inputCompSet = createVariantSet("Form / Input Field", inputVariants, page2, 0, 500, 20);

    // 6. MASTER 260px DARK SIDEBAR (RTL-FIRST, ZERO-CLIPPING GUARANTEED)
    const masterSidebar = makeComponent("Navigation / WordPress Dark Sidebar", "VERTICAL", 0, [0, 0, 0, 0], "Brand / Obsidian Base");
    masterSidebar.resize(260, 960); masterSidebar.x = 0; masterSidebar.y = 620;

    // Header Logo Block
    const bHeader = makeFrame("Brand Header", "HORIZONTAL", 10, [18, 16, 18, 16], "Brand / Obsidian Muted");
    bHeader.resize(260, 68); bHeader.counterAxisAlignItems = "CENTER"; bHeader.primaryAxisAlignItems = "SPACE_BETWEEN";

    const bLogo = makeFrame("Logo Box", "HORIZONTAL", 0, [8, 8, 8, 8], "Brand / Primary (Berry 60)");
    bLogo.cornerRadius = 6; bLogo.appendChild(createVectorIcon("catalog", 16, "Text / Inverse (White)"));
    bHeader.appendChild(bLogo);

    const bTitle = makeFrame("Title Stack", "VERTICAL", 2);
    bTitle.appendChild(makeText("مدیریت جامع آرایشی", fontBold, 13, "Text / Inverse (White)", "Name", "RIGHT"));
    bTitle.appendChild(makeText("v2.4 Enterprise CRM & CMS", fontReg, 9, "Text / Sidebar (Slate 300)", "Ver", "RIGHT"));
    bHeader.appendChild(bTitle);
    masterSidebar.appendChild(bHeader);

    // Nav List Block
    const navList = makeFrame("Nav List", "VERTICAL", 12, [14, 12, 14, 12]);
    navList.resize(260, 824);

    // Section 1: کاتالوگ و انبارداری
    const s1 = makeFrame("Sec 1", "VERTICAL", 4);
    s1.appendChild(makeText("مدیریت فروش و انبارداری", fontBold, 10, "Text / Light (Slate 400)", "ST1", "RIGHT"));

    const navItems1 = [
      { title: "داشبورد کلان و فروش", active: false, pill: "زنده" },
      { title: "محصولات و کاتالوگ", active: true, pill: "۲۸ کالا" },
      { title: "افزودن و ویرایش کالا", active: false },
      { title: "سفارشات و لجستیک", active: false, pill: "۴ جدید" },
      { title: "مشتریان و پرونده پوستی (CRM)", active: false }
    ];
    for (const ni of navItems1) {
      const nRow = makeFrame("Nav Item", "HORIZONTAL", 8, [7, 10, 7, 10], ni.active ? "Brand / Primary (Berry 60)" : null);
      nRow.cornerRadius = 6; nRow.resize(236, 34); nRow.counterAxisAlignItems = "CENTER"; nRow.primaryAxisAlignItems = "SPACE_BETWEEN";
      if (ni.pill) {
        const pBox = makeFrame("Pill", "HORIZONTAL", 0, [2, 6, 2, 6], ni.active ? "Brand / Primary-Tint (Berry 10)" : "Brand / Obsidian Border");
        pBox.cornerRadius = 8;
        pBox.appendChild(makeText(ni.pill, fontBold, 9, ni.active ? "Brand / Primary (Berry 60)" : "Text / Sidebar (Slate 300)", "P", "CENTER"));
        nRow.appendChild(pBox);
      } else {
        const dummy = makeFrame("Dummy", "HORIZONTAL", 0); dummy.resize(1, 1); nRow.appendChild(dummy);
      }
      nRow.appendChild(makeText(ni.title, ni.active ? fontBold : fontMed, 11, ni.active ? "Text / Inverse (White)" : "Text / Sidebar (Slate 300)", "T", "RIGHT"));
      s1.appendChild(nRow);
    }
    navList.appendChild(s1);

    // Section 2: محتوا و ویترین (CMS)
    const s2 = makeFrame("Sec 2", "VERTICAL", 4);
    s2.appendChild(makeText("محتوا و قوانین ویترین (CMS)", fontBold, 10, "Text / Light (Slate 400)", "ST2", "RIGHT"));

    const navItems2 = [
      { title: "تنظیمات ۴۷گانه ویترین", active: false },
      { title: "کوئیز روتین پوستی", active: false },
      { title: "تخفیف‌ها و اقساط اسنپ‌پی", active: false },
      { title: "دیزاین سیستم و توکن‌ها", active: false }
    ];
    for (const ni of navItems2) {
      const nRow = makeFrame("Nav Item", "HORIZONTAL", 8, [7, 10, 7, 10]);
      nRow.cornerRadius = 6; nRow.resize(236, 34); nRow.counterAxisAlignItems = "CENTER"; nRow.primaryAxisAlignItems = "SPACE_BETWEEN";
      const dummy = makeFrame("Dummy", "HORIZONTAL", 0); dummy.resize(1, 1); nRow.appendChild(dummy);
      nRow.appendChild(makeText(ni.title, fontMed, 11, "Text / Sidebar (Slate 300)", "T", "RIGHT"));
      s2.appendChild(nRow);
    }
    navList.appendChild(s2);
    masterSidebar.appendChild(navList);

    // User Profile Footer
    const uFoot = makeFrame("User Footer", "HORIZONTAL", 10, [12, 14, 12, 14], "Brand / Obsidian Muted");
    uFoot.resize(260, 68); uFoot.counterAxisAlignItems = "CENTER"; uFoot.primaryAxisAlignItems = "SPACE_BETWEEN";
    const avt = makeFrame("Avatar", "HORIZONTAL", 0, [6, 8, 6, 8], "Brand / Primary (Berry 60)");
    avt.cornerRadius = 16; avt.appendChild(makeText("ع‌م", fontBold, 11, "Text / Inverse (White)"));
    uFoot.appendChild(avt);

    const uInfo = makeFrame("User Info", "VERTICAL", 2);
    uInfo.appendChild(makeText("عطا محمدی", fontBold, 11, "Text / Inverse (White)", "UN", "RIGHT"));
    uInfo.appendChild(makeText("مدیر ارشد کاتالوگ و سیستم", fontReg, 9, "Text / Sidebar (Slate 300)", "UR", "RIGHT"));
    uFoot.appendChild(uInfo);
    masterSidebar.appendChild(uFoot);

    page2.appendChild(masterSidebar);

    // ========================================================================
    // PAGE 3: 🖥️ ADMIN DASHBOARD SCREENS (MATCHING HTML 1:1)
    // ========================================================================
    figma.currentPage = page3;

    function createTopHeader(titleStr, categoryStr = "کاتالوگ جامع محصولات آرایشی و انبارداری") {
      const h = makeFrame("Top Header Bar", "HORIZONTAL", 16, [14, 24, 14, 24], "Neutral / Surface White", "Neutral / Border");
      h.resize(1180, 64); h.counterAxisAlignItems = "CENTER"; h.primaryAxisAlignItems = "SPACE_BETWEEN";

      // Left: Action Buttons
      const leftActions = makeFrame("Left Actions", "HORIZONTAL", 10);
      leftActions.counterAxisAlignItems = "CENTER";
      const bSave = makeFrame("Btn Save", "HORIZONTAL", 6, [8, 16, 8, 16], "Brand / Primary (Berry 60)");
      bSave.cornerRadius = 6; bSave.appendChild(makeText("ذخیره تغییرات", fontBold, 11, "Text / Inverse (White)"));
      leftActions.appendChild(bSave);

      const bPrev = makeFrame("Btn Preview", "HORIZONTAL", 6, [8, 14, 8, 14], "Neutral / Surface White", "Neutral / Border");
      bPrev.cornerRadius = 6; bPrev.appendChild(makeText("پیش‌نمایش در فروشگاه", fontMed, 11, "Text / Primary (Slate 900)"));
      leftActions.appendChild(bPrev);

      const syncText = makeText("همگام‌سازی ابری: لحظاتی پیش", fontReg, 10, "Text / Muted (Slate 500)");
      leftActions.appendChild(syncText);
      h.appendChild(leftActions);

      // Right: Breadcrumb & Title
      const rightMeta = makeFrame("Right Meta", "HORIZONTAL", 14);
      rightMeta.counterAxisAlignItems = "CENTER";
      const stPill = getVariantInstance(badgeCompSet, "Status=InStock");
      rightMeta.appendChild(stPill);

      const bcCol = makeFrame("Breadcrumb Col", "VERTICAL", 2);
      bcCol.appendChild(makeText(categoryStr, fontBold, 12, "Text / Primary (Slate 900)", "Cat", "RIGHT"));
      bcCol.appendChild(makeText("خانه > " + titleStr, fontReg, 10, "Text / Muted (Slate 500)", "Breadcrumb", "RIGHT"));
      rightMeta.appendChild(bcCol);
      h.appendChild(rightMeta);

      return h;
    }

    // Helper to assemble full screen frame
    function createScreenFrame(name, screenX, screenY, height = 960) {
      const scr = makeFrame(name, "HORIZONTAL", 0, [0, 0, 0, 0], "Neutral / Background");
      scr.resize(1440, height); scr.x = screenX; scr.y = screenY;
      return scr;
    }

    // ------------------------------------------------------------------------
    // SCREEN 1: 01 - DASHBOARD OVERVIEW & EXECUTIVE METRICS (1440 × 960)
    // ------------------------------------------------------------------------
    const screen1 = createScreenFrame("01 - Dashboard Overview & Executive Metrics", 0, 0, 960);
    const ws1 = makeFrame("Workspace 1", "VERTICAL", 0);
    ws1.resize(1180, 960);
    ws1.appendChild(createTopHeader("داشبورد مدیریتی", "داشبورد کلان اجرایی، عملکرد فروش و هشدارهای انبار"));

    const content1 = makeFrame("Content Canvas 1", "VERTICAL", 16, [20, 24, 20, 24]);
    content1.resize(1180, 896);

    // 4 KPI Cards
    const kpiRow1 = makeFrame("KPI Metrics Bar", "HORIZONTAL", 16);
    kpiRow1.resize(1132, 92);
    const kpis1 = [
      { title: "آزمون‌های تکمیل‌شده روتین", val: "۱۸۲ تکمیل", delta: "نرخ تبدیل خرید: ۶۴.۲٪", dCol: "Semantic / Success (Emerald 80)", dTint: "Semantic / Success-Tint (Emerald 10)" },
      { title: "هشدارهای کسری بحرانی انبار", val: "۷ قلم کالا", delta: "نیازمند ثبت سفارش فوری", dCol: "Semantic / Warning (Amber)", dTint: "Semantic / Warning-Tint" },
      { title: "سهم فروش اقساطی اسنپ‌پی", val: "۳۲,۱۰۰,۰۰۰ تومان", delta: "۶۶.۲٪ کل سفارشات امروز", dCol: "Semantic / Action Blue (SnappPay)", dTint: "Semantic / Action Blue-Tint" },
      { title: "فروش ناخالص امروز", val: "۴۸,۵۰۰,۰۰۰ تومان", delta: "+۱۸.۴٪ نسبت به دیروز", dCol: "Semantic / Success (Emerald 80)", dTint: "Semantic / Success-Tint (Emerald 10)" }
    ];
    for (const kd of kpis1) {
      const kCard = makeFrame("KPI: " + kd.title, "VERTICAL", 6, [14, 16, 14, 16], "Neutral / Surface White", "Neutral / Border");
      kCard.cornerRadius = 8; kCard.resize(271, 92);
      kCard.appendChild(makeText(kd.title, fontMed, 11, "Text / Muted (Slate 500)", "Title", "RIGHT"));
      kCard.appendChild(makeText(kd.val, fontBold, 15, "Text / Primary (Slate 900)", "Value", "RIGHT"));
      const dBadge = makeFrame("Delta", "HORIZONTAL", 0, [2, 6, 2, 6], kd.dTint);
      dBadge.cornerRadius = 4; dBadge.appendChild(makeText(kd.delta, fontBold, 9, kd.dCol, "Delta", "RIGHT"));
      kCard.appendChild(dBadge);
      kpiRow1.appendChild(kCard);
    }
    content1.appendChild(kpiRow1);

    // Overview 2-Column Section (Right = Urgent Orders Table, Left = Critical Stock + Quiz Conversion)
    const overGrid = makeFrame("Overview Grid", "HORIZONTAL", 16);
    overGrid.resize(1132, 670);

    // Left Col: Stock Alerts + Quiz Widget (360px)
    const ovLeft = makeFrame("Left Widgets", "VERTICAL", 16);
    ovLeft.resize(360, 670);

    const alertCard = makeFrame("Critical Stock Card", "VERTICAL", 12, [16, 16, 16, 16], "Neutral / Surface White", "Neutral / Border");
    alertCard.cornerRadius = 8; alertCard.resize(360, 310);
    alertCard.appendChild(makeText("هشدارهای فوری کسری انبارداری", fontBold, 12, "Text / Primary (Slate 900)", "T", "RIGHT"));

    const alertItems = [
      { title: "کرم کاسه‌ای ۲۵۰g سراوی", stock: "۳ عدد باقی‌مانده", status: "کمبود شدید" },
      { title: "رژ لب شماره ۴۲۰ میبلین", stock: "۰ عدد (اتمام موجودی)", status: "کسری انبار" },
      { title: "سرم نیاسینامید ۱۰٪ اوردینری", stock: "۱۲ عدد باقی‌مانده", status: "نزدیک به حد سفارش" }
    ];
    for (const ai of alertItems) {
      const aiBox = makeFrame("Alert Item", "VERTICAL", 4, [10, 12, 10, 12], "Semantic / Warning-Tint", "Semantic / Warning (Amber)", 1);
      aiBox.cornerRadius = 6; aiBox.resize(326, 64);
      aiBox.appendChild(makeText(ai.title, fontBold, 11, "Text / Primary (Slate 900)", "T", "RIGHT"));
      const aiSub = makeFrame("Sub", "HORIZONTAL", 0, [0, 0, 0, 0]);
      aiSub.primaryAxisAlignItems = "SPACE_BETWEEN"; aiSub.resize(302, 16);
      aiSub.appendChild(makeText(ai.status, fontBold, 10, "Semantic / Warning (Amber)", "S", "LEFT"));
      aiSub.appendChild(makeText(ai.stock, fontReg, 10, "Text / Muted (Slate 500)", "St", "RIGHT"));
      aiBox.appendChild(aiSub);
      alertCard.appendChild(aiBox);
    }
    ovLeft.appendChild(alertCard);

    const quizStatCard = makeFrame("Quiz Conversion Card", "VERTICAL", 12, [16, 16, 16, 16], "Neutral / Surface White", "Neutral / Border");
    quizStatCard.cornerRadius = 8; quizStatCard.resize(360, 344);
    quizStatCard.appendChild(makeText("آمار اثربخشی آزمون روتین پوستی", fontBold, 12, "Text / Primary (Slate 900)", "T", "RIGHT"));
    quizStatCard.appendChild(makeText("نرخ تکمیل آزمون تا افزودن پکیج به سبد خرید", fontReg, 10, "Text / Muted (Slate 500)", "S", "RIGHT"));

    const statRows = [
      { label: "پوست‌های مختلط و مستعد لک", val: "۴۲.۵٪ کاربران", lead: "پیشنهاد کرم لورال + نیاسینامید" },
      { label: "پوست‌های خشک و دهیدراته", val: "۳۱.۰٪ کاربران", lead: "پیشنهاد پکیج مرطوب‌کننده سراوی" },
      { label: "پوست‌های چرب و جوش‌دار", val: "۲۶.۵٪ کاربران", lead: "پیشنهاد سالیسیلیک + ایزدین" }
    ];
    for (const sr of statRows) {
      const sBox = makeFrame("Stat", "VERTICAL", 4, [10, 12, 10, 12], "Semantic / Success-Tint (Emerald 10)", "Semantic / Success (Emerald 80)", 1);
      sBox.cornerRadius = 6; sBox.resize(326, 68);
      sBox.appendChild(makeText(sr.label + " — " + sr.val, fontBold, 11, "Semantic / Success (Emerald 80)", "T", "RIGHT"));
      sBox.appendChild(makeText(sr.lead, fontReg, 10, "Text / Primary (Slate 900)", "L", "RIGHT"));
      quizStatCard.appendChild(sBox);
    }
    ovLeft.appendChild(quizStatCard);

    overGrid.appendChild(ovLeft);

    // Right Col: Urgent Orders Table (756px)
    const ovRight = makeFrame("Right Orders Table", "VERTICAL", 12, [16, 18, 16, 18], "Neutral / Surface White", "Neutral / Border");
    ovRight.cornerRadius = 8; ovRight.resize(756, 670);
    ovRight.appendChild(makeText("سفارشات جدید نیازمند اقدام فوری انبارداری", fontBold, 13, "Text / Primary (Slate 900)", "T", "RIGHT"));

    const ordTableRows = [
      { id: "#ORD-9821", name: "سارا احمدی (تهران)", items: "۳ قلم (لورال #۱۱۰ + اوردینری)", total: "۱,۴۲۰,۰۰۰ تومان", courier: "📦 پیشتاز", status: "Status=Processing" },
      { id: "#ORD-9820", name: "مریم رضایی (اصفهان)", items: "۱ قلم (کاسه‌ای سراوی ۲۵۰g)", total: "۸۹۰,۰۰۰ تومان", courier: "🚚 تیپاکس", status: "Status=Processing" },
      { id: "#ORD-9819", name: "زهرا حسینی (مشهد)", items: "۴ قلم (ضدآفتاب ایزدین)", total: "۲,۳۱۰,۰۰۰ تومان", courier: "📦 پیشتاز", status: "Status=Delivered" },
      { id: "#ORD-9818", name: "نیلوفر کریمی (شیراز)", items: "۲ قلم (رژ لب میبلین ۴۲۰)", total: "۷۸۰,۰۰۰ تومان", courier: "🛵 اسنپ‌باکس", status: "Status=Processing" }
    ];

    for (const otr of ordTableRows) {
      const rBox = makeFrame("Row: " + otr.id, "HORIZONTAL", 0, [12, 14, 12, 14], "Neutral / Background", "Neutral / Border-Muted");
      rBox.cornerRadius = 6; rBox.resize(720, 68); rBox.counterAxisAlignItems = "CENTER"; rBox.primaryAxisAlignItems = "SPACE_BETWEEN";

      const rLeft = makeFrame("Left Actions", "HORIZONTAL", 12);
      rLeft.counterAxisAlignItems = "CENTER";
      const bInst = getVariantInstance(badgeCompSet, otr.status);
      rLeft.appendChild(bInst);
      rLeft.appendChild(makeText(otr.total, fontBold, 12, "Brand / Primary (Berry 60)", "Total", "LEFT"));
      rBox.appendChild(rLeft);

      const rRight = makeFrame("Right Info", "VERTICAL", 3);
      rRight.appendChild(makeText(otr.name + " • " + otr.id, fontBold, 11, "Text / Primary (Slate 900)", "Title", "RIGHT"));
      rRight.appendChild(makeText(otr.items + " | " + otr.courier, fontReg, 10, "Text / Muted (Slate 500)", "Sub", "RIGHT"));
      rBox.appendChild(rRight);

      ovRight.appendChild(rBox);
    }
    overGrid.appendChild(ovRight);

    content1.appendChild(overGrid);
    ws1.appendChild(content1);
    screen1.appendChild(ws1);
    screen1.appendChild(masterSidebar.createInstance());
    page3.appendChild(screen1);


    // ------------------------------------------------------------------------
    // SCREEN 2: 02 - PRODUCTS CATALOG & FACETED FILTERS (1440 × 960)
    // ------------------------------------------------------------------------
    const screen2 = createScreenFrame("02 - Products Catalog & Faceted Filters", 1600, 0, 960);
    const ws2 = makeFrame("Workspace 2", "VERTICAL", 0);
    ws2.resize(1180, 960);
    ws2.appendChild(createTopHeader("کاتالوگ محصولات", "کاتالوگ جامع کالاها و مدیریت موجودی چندبعدی"));

    const content2 = makeFrame("Content Canvas 2", "VERTICAL", 16, [20, 24, 20, 24]);
    content2.resize(1180, 896);

    // Faceted Filter Bar (1132 × 54px)
    const filterCard2 = makeFrame("Faceted Filter Bar", "HORIZONTAL", 12, [8, 14, 8, 14], "Neutral / Surface White", "Neutral / Border");
    filterCard2.cornerRadius = 8; filterCard2.resize(1132, 54); filterCard2.counterAxisAlignItems = "CENTER"; filterCard2.primaryAxisAlignItems = "SPACE_BETWEEN";

    const btnAddProd = makeFrame("Btn Add", "HORIZONTAL", 6, [8, 14, 8, 14], "Brand / Primary (Berry 60)");
    btnAddProd.cornerRadius = 6; btnAddProd.appendChild(makeText("+ افزودن محصول جدید", fontBold, 11, "Text / Inverse (White)"));
    filterCard2.appendChild(btnAddProd);

    const fControls2 = makeFrame("Filters & Search", "HORIZONTAL", 10);
    fControls2.counterAxisAlignItems = "CENTER";

    const selStock2 = getVariantInstance(inputCompSet, "State=Filled");
    selStock2.resize(140, 36); overrideText(selStock2, "Value", "وضعیت: موجودها ▼"); fControls2.appendChild(selStock2);

    const selBrand2 = getVariantInstance(inputCompSet, "State=Filled");
    selBrand2.resize(150, 36); overrideText(selBrand2, "Value", "برند: لورآل پاریس ▼"); fControls2.appendChild(selBrand2);

    const selCat2 = getVariantInstance(inputCompSet, "State=Filled");
    selCat2.resize(160, 36); overrideText(selCat2, "Value", "دسته‌بندی: همه ▼"); fControls2.appendChild(selCat2);

    const searchBox2 = makeFrame("Search", "HORIZONTAL", 8, [8, 12, 8, 12], "Neutral / Background", "Neutral / Border");
    searchBox2.cornerRadius = 6; searchBox2.resize(280, 36); searchBox2.counterAxisAlignItems = "CENTER";
    searchBox2.appendChild(createVectorIcon("search", 14, "Text / Muted (Slate 500)"));
    searchBox2.appendChild(makeText("جستجوی عنوان، بارکد یا SKU...", fontReg, 11, "Text / Muted (Slate 500)"));
    fControls2.appendChild(searchBox2);

    filterCard2.appendChild(fControls2);
    content2.appendChild(filterCard2);

    // Enterprise Dense Table (1132px)
    const tableCard2 = makeFrame("Products Table Card", "VERTICAL", 0, [0, 0, 0, 0], "Neutral / Surface White", "Neutral / Border");
    tableCard2.cornerRadius = 8; tableCard2.resize(1132, 600);

    // Header Row
    const thRow2 = makeFrame("Table Header Row", "HORIZONTAL", 0, [10, 18, 10, 18], "Neutral / Background", "Neutral / Border");
    thRow2.resize(1132, 42); thRow2.counterAxisAlignItems = "CENTER";
    
    // Column Widths: Edit (120px) | Status (160px) | Stock (150px) | Price (170px) | Title & Image (494px)
    const th5 = makeFrame("TH5", "HORIZONTAL", 0); th5.resize(120, 20); th5.appendChild(makeText("عملیات", fontBold, 11, "Text / Muted (Slate 500)")); thRow2.appendChild(th5);
    const th4 = makeFrame("TH4", "HORIZONTAL", 0); th4.resize(160, 20); th4.appendChild(makeText("وضعیت کالا", fontBold, 11, "Text / Muted (Slate 500)")); thRow2.appendChild(th4);
    const th3 = makeFrame("TH3", "HORIZONTAL", 0); th3.resize(150, 20); th3.appendChild(makeText("موجودی و بچ‌کد", fontBold, 11, "Text / Muted (Slate 500)")); thRow2.appendChild(th3);
    const th2 = makeFrame("TH2", "HORIZONTAL", 0); th2.resize(170, 20); th2.appendChild(makeText("قیمت پایه و اقساط", fontBold, 11, "Text / Muted (Slate 500)")); thRow2.appendChild(th2);
    const th1 = makeFrame("TH1", "HORIZONTAL", 0); th1.resize(494, 20); th1.appendChild(makeText("تصویر، عنوان فارسی/انگلیسی، برند و کد SKU", fontBold, 11, "Text / Muted (Slate 500)", "Label", "RIGHT")); thRow2.appendChild(th1);
    tableCard2.appendChild(thRow2);

    const catalogData2 = [
      { title: "کرم پودر مات ۲۴ ساعته اینفائیبل ۳۰ml", meta: "L'Oréal Paris • SKU: LOR-INF-110 • بارکد: 6902395648123", price: "۷۴۰,۰۰۰ تومان", sub: "قسطی: ۱۸۵,۰۰۰ × ۴ ماه", stock: "۶۴ عدد", exp: "EXP 2026/08", status: "Status=InStock", hex: "#F5D6B8", border: "#E8C4A2" },
      { title: "سرم ضد جوش نیاسینامید ۱۰٪ + زینک ۱٪ اوردینری", meta: "The Ordinary • SKU: ORD-NIA-030 • بارکد: 769915190600", price: "۶۸۰,۰۰۰ تومان", sub: "قسطی: ۱۷۰,۰۰۰ × ۴ ماه", stock: "۱۲ عدد", exp: "EXP 2026/11", status: "Status=InStock", hex: "#FFF0F7", border: "#FFAFD6" },
      { title: "کرم مرطوب‌کننده کاسه‌ای ۲۵۰g سراوی", meta: "CeraVe • SKU: CRV-MOI-250 • بارکد: 3337875597371", price: "۹۲۰,۰۰۰ تومان", sub: "قسطی: ۲۳۰,۰۰۰ × ۴ ماه", stock: "۳ عدد", exp: "EXP 2026/04", status: "Status=LowStock", hex: "#EFF6FF", border: "#1890FF" },
      { title: "رژ لب مات مخملی شماره ۴۲۰ میبلین", meta: "Maybelline New York • SKU: MAY-LIP-420 • بارکد: 3600531543884", price: "۴۳۰,۰۰۰ تومان", sub: "قسطی: ۱۰۷,۵۰۰ × ۴ ماه", stock: "۰ عدد", exp: "EXP 2025/12", status: "Status=OutOfStock", hex: "#FF8EC6", border: "#E24F97" },
      { title: "ضد آفتاب بدون چربی فیوژن واتر SPF 50 ایزدین", meta: "ISDIN Fusion Water • SKU: ISD-FUS-050 • بارکد: 8429421422734", price: "۱,۱۵۰,۰۰۰ تومان", sub: "قسطی: ۲۸۷,۵۰۰ × ۴ ماه", stock: "۲۸ عدد", exp: "EXP 2027/02", status: "Status=InStock", hex: "#D0FFE8", border: "#1E9E61" }
    ];

    for (const item of catalogData2) {
      const row = makeFrame("Row: " + item.title, "HORIZONTAL", 0, [8, 18, 8, 18], "Neutral / Surface White", "Neutral / Border-Muted");
      row.resize(1132, 60); row.counterAxisAlignItems = "CENTER";

      // Col 5: Edit Button (120px)
      const c5 = makeFrame("C5", "HORIZONTAL", 6);
      c5.resize(120, 32); c5.counterAxisAlignItems = "CENTER";
      const eBtn = makeFrame("Btn", "HORIZONTAL", 6, [5, 12, 5, 12], "Neutral / Surface White", "Neutral / Border");
      eBtn.cornerRadius = 4; eBtn.counterAxisAlignItems = "CENTER";
      eBtn.appendChild(createVectorIcon("edit", 12, "Text / Muted (Slate 500)"));
      eBtn.appendChild(makeText("ویرایش", fontMed, 10, "Text / Primary (Slate 900)"));
      c5.appendChild(eBtn);
      row.appendChild(c5);

      // Col 4: Status Badge (160px)
      const c4 = makeFrame("C4", "HORIZONTAL", 0);
      c4.resize(160, 26); c4.counterAxisAlignItems = "CENTER";
      const bInst = getVariantInstance(badgeCompSet, item.status);
      c4.appendChild(bInst);
      row.appendChild(c4);

      // Col 3: Stock & Batch (150px)
      const c3 = makeFrame("C3", "VERTICAL", 2);
      c3.resize(150, 34);
      c3.appendChild(makeText(item.stock, fontBold, 11, "Text / Primary (Slate 900)", "Stock", "RIGHT"));
      c3.appendChild(makeText(item.exp, fontReg, 9, "Text / Muted (Slate 500)", "Exp", "RIGHT"));
      row.appendChild(c3);

      // Col 2: Price & SnappPay (170px)
      const c2 = makeFrame("C2", "VERTICAL", 2);
      c2.resize(170, 34);
      c2.appendChild(makeText(item.price, fontBold, 11, "Text / Primary (Slate 900)", "Price", "RIGHT"));
      c2.appendChild(makeText(item.sub, fontReg, 9, "Semantic / Action Blue (SnappPay)", "Sub", "RIGHT"));
      row.appendChild(c2);

      // Col 1: Swatch + Title Stack (494px)
      const c1 = makeFrame("C1", "HORIZONTAL", 12);
      c1.resize(494, 44); c1.counterAxisAlignItems = "CENTER"; c1.primaryAxisAlignItems = "MAX";

      const txtCol = makeFrame("Txt", "VERTICAL", 2);
      txtCol.appendChild(makeText(item.title, fontBold, 11, "Text / Primary (Slate 900)", "Title", "RIGHT"));
      txtCol.appendChild(makeText(item.meta, fontReg, 9, "Text / Muted (Slate 500)", "Meta", "RIGHT"));
      c1.appendChild(txtCol);

      const thumb = makeCosmeticThumb(34, item.hex, item.border, PALETTE.berry60);
      c1.appendChild(thumb);
      row.appendChild(c1);

      tableCard2.appendChild(row);
    }
    content2.appendChild(tableCard2);

    ws2.appendChild(content2);
    screen2.appendChild(ws2);
    screen2.appendChild(masterSidebar.createInstance());
    page3.appendChild(screen2);


    // ------------------------------------------------------------------------
    // SCREEN 3: 03 - PRODUCT & VARIANT EDITOR (1440 × 1280)
    // ------------------------------------------------------------------------
    const screen3 = createScreenFrame("03 - Product & Variant Editor", 3200, 0, 1280);
    const ws3 = makeFrame("Workspace 3", "VERTICAL", 0);
    ws3.resize(1180, 1280);
    ws3.appendChild(createTopHeader("ویرایشگر کالا", "افزودن و پیکربندی جامع محصول آرایشی و شیدها"));

    const content3 = makeFrame("Content Canvas 3", "VERTICAL", 16, [20, 24, 20, 24]);
    content3.resize(1180, 1216);

    // Segmented Tab Bar
    const tabStrip3 = makeFrame("Segmented Tab Bar", "HORIZONTAL", 4, [0, 0, 8, 0], null, "Neutral / Border", 1);
    tabStrip3.resize(1132, 44); tabStrip3.primaryAxisAlignItems = "MAX";
    const tabNames3 = ["مشخصات اصلی کالا", "شیدها و تنوع‌ها (۴)", "فرمولاسیون و INCI", "انبارداری و بچ‌کد", "قیمت و اقساط اسنپ‌پی", "تنظیمات سئو"];
    for (let i = tabNames3.length - 1; i >= 0; i--) {
      const isAct = (i === 0);
      const tInst = getVariantInstance(tabCompSet, isAct ? "State=Active" : "State=Inactive");
      overrideText(tInst, "Label", tabNames3[i]);
      tabStrip3.appendChild(tInst);
    }
    content3.appendChild(tabStrip3);

    // Form Grid: Left = Contextual Sidebar (360px), Right = Main Form Column (756px)
    const formGrid3 = makeFrame("Form Grid (12-Col)", "HORIZONTAL", 16);
    formGrid3.resize(1132, 1140);

    // Left Column: Contextual Sidebar (360px)
    const sideCol3 = makeFrame("Sidebar Column", "VERTICAL", 16);
    sideCol3.resize(360, 1140);

    // Box 1: Publish Status
    const sbStatus3 = makeFrame("Publish Status Box", "VERTICAL", 10, [16, 18, 16, 18], "Neutral / Surface White", "Neutral / Border");
    sbStatus3.cornerRadius = 8; sbStatus3.resize(360, 160);
    sbStatus3.appendChild(makeText("وضعیت و انتشار در فروشگاه", fontBold, 11, "Text / Primary (Slate 900)", "Title", "RIGHT"));
    const selPub3 = getVariantInstance(inputCompSet, "State=Filled");
    selPub3.resize(324, 36); overrideText(selPub3, "Value", "منتشر شده در فروشگاه (عمومی) ▼");
    sbStatus3.appendChild(selPub3);
    sbStatus3.appendChild(makeText("• نمایش در کالاهای شگفت‌انگیز صفحه اصلی", fontReg, 10, "Text / Primary (Slate 900)", "Check1", "RIGHT"));
    sbStatus3.appendChild(makeText("• تضمین اصالت کالا و برچسب هولوگرام رسمی", fontReg, 10, "Semantic / Success (Emerald 80)", "Check2", "RIGHT"));
    sideCol3.appendChild(sbStatus3);

    // Box 2: Brand & Origin
    const sbBrand3 = makeFrame("Brand Box", "VERTICAL", 10, [16, 18, 16, 18], "Neutral / Surface White", "Neutral / Border");
    sbBrand3.cornerRadius = 8; sbBrand3.resize(360, 120);
    sbBrand3.appendChild(makeText("برند و کشور سازنده", fontBold, 11, "Text / Primary (Slate 900)", "Title", "RIGHT"));
    const selBr3 = getVariantInstance(inputCompSet, "State=Filled");
    selBr3.resize(324, 36); overrideText(selBr3, "Value", "L'Oreal Paris (فرانسه) ▼");
    sbBrand3.appendChild(selBr3);
    sideCol3.appendChild(sbBrand3);

    // Box 3: Skincare Quiz Linkage
    const sbQuiz3 = makeFrame("Routine Quiz Box", "VERTICAL", 10, [16, 18, 16, 18], "Semantic / Success-Tint (Emerald 10)", "Semantic / Success (Emerald 80)", 1);
    sbQuiz3.cornerRadius = 8; sbQuiz3.resize(360, 140);
    sbQuiz3.appendChild(makeText("اتصال به آزمون روتین پوستی", fontBold, 11, "Semantic / Success (Emerald 80)", "Title", "RIGHT"));
    sbQuiz3.appendChild(makeText("این کالا در گام ۳ روتین (یکدست‌کننده و محافظت) برای پوست‌های چرب و مختلط در نتیجه کوئیز پیشنهاد داده می‌شود.", fontReg, 10, "Text / Primary (Slate 900)", "Desc", "RIGHT"));
    sbQuiz3.appendChild(makeText("ویرایش قوانین درخت تصمیم آزمون ←", fontBold, 10, "Semantic / Success (Emerald 80)", "Link", "RIGHT"));
    sideCol3.appendChild(sbQuiz3);

    // Box 4: SnappPay BNPL
    const sbPay3 = makeFrame("SnappPay Box", "VERTICAL", 10, [16, 18, 16, 18], "Semantic / Action Blue-Tint", "Semantic / Action Blue (SnappPay)", 1);
    sbPay3.cornerRadius = 8; sbPay3.resize(360, 130);
    sbPay3.appendChild(makeText("خرید اقساطی ۴ ماهه اسنپ‌پی", fontBold, 11, "Semantic / Action Blue (SnappPay)", "Title", "RIGHT"));
    sbPay3.appendChild(makeText("مبلغ هر قسط ماهانه برای خریدار: ۱۸۵,۰۰۰ تومان (بدون کارمزد)", fontReg, 10, "Text / Primary (Slate 900)", "Desc", "RIGHT"));
    sideCol3.appendChild(sbPay3);

    formGrid3.appendChild(sideCol3);

    // Right Column: Main Form Column (756px)
    const mainCol3 = makeFrame("Main Form Column", "VERTICAL", 16);
    mainCol3.resize(756, 1140);

    // Card 1: General Details + Simple vs Variable (Comments 15 & 19)
    const c1 = makeFrame("Card 1: General Details", "VERTICAL", 14, [18, 20, 18, 20], "Neutral / Surface White", "Neutral / Border");
    c1.cornerRadius = 8; c1.resize(756, 290);
    c1.appendChild(makeText("اطلاعات پایه و نوع محصول (کنترل شروط کامنت‌های ۱۵ و ۱۹)", fontBold, 12, "Text / Primary (Slate 900)", "Title", "RIGHT"));

    const typeRow = makeFrame("Product Type Toggle Row", "HORIZONTAL", 0, [8, 12, 8, 12], "Brand / Primary-Tint (Berry 10)", "Brand / Primary-Border (Berry 30)");
    typeRow.cornerRadius = 6; typeRow.resize(716, 46); typeRow.counterAxisAlignItems = "CENTER"; typeRow.primaryAxisAlignItems = "SPACE_BETWEEN";
    typeRow.appendChild(getVariantInstance(switchCompSet, "State=ON"));
    const typeInfo = makeFrame("Type Info", "VERTICAL", 2);
    typeInfo.appendChild(makeText("نوع محصول: کالای متغیر آرایشی (دارای شیدهای رنگی و حجم‌های مختلف)", fontBold, 11, "Brand / Primary (Berry 60)", "T1", "RIGHT"));
    typeInfo.appendChild(makeText("کامنت ۱۵: دکمه خرید در فرانت تا زمان انتخاب شید روی «انتخاب گزینه‌ها» قفل بماند.", fontReg, 9, "Text / Muted (Slate 500)", "T2", "RIGHT"));
    typeRow.appendChild(typeInfo);
    c1.appendChild(typeRow);

    const fFa = makeFrame("Fa Title Field", "VERTICAL", 4);
    fFa.appendChild(makeText("عنوان فارسی محصول *", fontBold, 10, "Text / Primary (Slate 900)", "Lbl", "RIGHT"));
    const inpFa = getVariantInstance(inputCompSet, "State=Focused");
    inpFa.resize(716, 36); overrideText(inpFa, "Value", "کرم پودر مات ۲۴ ساعته لورال اینفائیبل ۳۰ml");
    fFa.appendChild(inpFa);
    c1.appendChild(fFa);

    const twoCol3 = makeFrame("Two Col Inputs", "HORIZONTAL", 16);
    twoCol3.resize(716, 60);

    const fSlug = makeFrame("Slug", "VERTICAL", 4);
    fSlug.appendChild(makeText("نامک یکتا (Slug URL)", fontBold, 10, "Text / Primary (Slate 900)", "L", "RIGHT"));
    const inpSlug = getVariantInstance(inputCompSet, "State=Filled");
    inpSlug.resize(350, 36); overrideText(inpSlug, "Value", "loreal-infallible-24h-matte-foundation");
    fSlug.appendChild(inpSlug);
    twoCol3.appendChild(fSlug);

    const fEn = makeFrame("En Name", "VERTICAL", 4);
    fEn.appendChild(makeText("نام انگلیسی (Latin Name)", fontBold, 10, "Text / Primary (Slate 900)", "L", "RIGHT"));
    const inpEn = getVariantInstance(inputCompSet, "State=Filled");
    inpEn.resize(350, 36); overrideText(inpEn, "Value", "L'Oreal Paris Infallible Foundation");
    fEn.appendChild(inpEn);
    twoCol3.appendChild(fEn);

    c1.appendChild(twoCol3);
    mainCol3.appendChild(c1);

    // Card 2: Cosmetic Shade Matrix with REAL skin tone hex colors
    const c2 = makeFrame("Card 2: Shade Matrix", "VERTICAL", 14, [18, 20, 18, 20], "Neutral / Surface White", "Neutral / Border");
    c2.cornerRadius = 8; c2.resize(756, 340);

    const c2Header = makeFrame("C2 Header", "HORIZONTAL", 0);
    c2Header.resize(716, 28); c2Header.counterAxisAlignItems = "CENTER"; c2Header.primaryAxisAlignItems = "SPACE_BETWEEN";
    const btnAddShade = makeFrame("Btn Add Shade", "HORIZONTAL", 6, [5, 12, 5, 12], "Brand / Primary (Berry 60)");
    btnAddShade.cornerRadius = 4; btnAddShade.appendChild(makeText("+ افزودن شید جدید", fontBold, 10, "Text / Inverse (White)"));
    c2Header.appendChild(btnAddShade);
    c2Header.appendChild(makeText("ماتریس تنوع و شیدهای رنگی (Cosmetic Shade Matrix)", fontBold, 12, "Text / Primary (Slate 900)", "T", "RIGHT"));
    c2.appendChild(c2Header);

    const shades = [
      { code: "#110 - Rose Ivory", fa: "(عاجی رز)", undertone: "سرد (Cool)", hex: "#F5D6B8", price: "۷۴۰,۰۰۰ تومان", stock: "۴۵ عدد", status: "Status=InStock" },
      { code: "#125 - Natural Beige", fa: "(بژ طبیعی)", undertone: "طبیعی (Neutral)", hex: "#E8C4A2", price: "۷۴۰,۰۰۰ تومان", stock: "۱۸ عدد", status: "Status=InStock" },
      { code: "#140 - Golden Beige", fa: "(بژ طلایی)", undertone: "گرم (Warm)", hex: "#D6A982", price: "۷۴۰,۰۰۰ تومان", stock: "۳ عدد", status: "Status=LowStock" },
      { code: "#200 - Warm Sand", fa: "(شنی تیره)", undertone: "گرم (Warm)", hex: "#C4936B", price: "۷۴۰,۰۰۰ تومان", stock: "۰ عدد", status: "Status=OutOfStock" }
    ];

    for (const s of shades) {
      const sRow = makeFrame("Shade Row", "HORIZONTAL", 0, [8, 12, 8, 12], "Neutral / Background", "Neutral / Border-Muted");
      sRow.cornerRadius = 6; sRow.resize(716, 44); sRow.counterAxisAlignItems = "CENTER"; sRow.primaryAxisAlignItems = "SPACE_BETWEEN";

      const sLeft = makeFrame("Left", "HORIZONTAL", 16);
      sLeft.counterAxisAlignItems = "CENTER";
      const sBadge = getVariantInstance(badgeCompSet, s.status);
      sLeft.appendChild(sBadge);
      sLeft.appendChild(makeText("موجودی: " + s.stock, fontMed, 11, "Text / Muted (Slate 500)"));
      sLeft.appendChild(makeText(s.price, fontBold, 11, "Text / Primary (Slate 900)"));
      sRow.appendChild(sLeft);

      const sRight = makeFrame("Right", "HORIZONTAL", 10);
      sRight.counterAxisAlignItems = "CENTER";
      sRight.appendChild(makeText(`${s.code} ${s.fa} | ${s.undertone}`, fontBold, 11, "Text / Primary (Slate 900)", "Lbl", "RIGHT"));
      const swDot = figma.createEllipse(); swDot.resize(22, 22);
      swDot.fills = [{ type: "SOLID", color: hexToRgb(s.hex) }];
      applyStroke(swDot, "Neutral / Border", 1);
      sRight.appendChild(swDot);
      sRow.appendChild(sRight);

      c2.appendChild(sRow);
    }
    mainCol3.appendChild(c2);

    // Card 3: INCI Ingredients
    const c3 = makeFrame("Card 3: INCI", "VERTICAL", 12, [18, 20, 18, 20], "Neutral / Surface White", "Neutral / Border");
    c3.cornerRadius = 8; c3.resize(756, 190);
    c3.appendChild(makeText("فرمولاسیون، ترکیبات فعال و لیست استاندارد INCI", fontBold, 12, "Text / Primary (Slate 900)", "T", "RIGHT"));

    const inciChips = ["نیاسینامید ۴٪ (ضد التهاب)", "سالیسیلیک اسید ۰.۵٪ (ضد آکنه)", "ویتامین E (آنتی‌اکسیدان)", "هیالورونیک اسید (آبرسان)"];
    const chipRow = makeFrame("Chip Row", "HORIZONTAL", 8);
    chipRow.counterAxisAlignItems = "CENTER"; chipRow.primaryAxisAlignItems = "MAX";
    for (const ic of inciChips) {
      const chip = makeFrame("Chip", "HORIZONTAL", 0, [6, 12, 6, 12], "Brand / Primary-Tint (Berry 10)", "Brand / Primary-Border (Berry 30)");
      chip.cornerRadius = 6; chip.appendChild(makeText(ic, fontMed, 10, "Brand / Primary (Berry 60)", "Lbl", "RIGHT"));
      chipRow.appendChild(chip);
    }
    c3.appendChild(chipRow);

    const inciFull = makeFrame("INCI Textbox", "HORIZONTAL", 0, [10, 14, 10, 14], "Neutral / Background", "Neutral / Border");
    inciFull.cornerRadius = 6; inciFull.resize(716, 50); inciFull.counterAxisAlignItems = "CENTER";
    inciFull.appendChild(makeText("AQUA / WATER, DIMETHICONE, ISODODECANE, ALCOHOL DENAT., TITANIUM DIOXIDE, PERLITE, NYLON-12, TOCOPHEROL, SODIUM HYALURONATE", fontReg, 10, "Text / Muted (Slate 500)", "INCI", "LEFT"));
    c3.appendChild(inciFull);
    mainCol3.appendChild(c3);

    // Card 4: Related Articles (Comments 18 & 41)
    const c4 = makeFrame("Card 4: Articles", "VERTICAL", 12, [18, 20, 18, 20], "Neutral / Surface White", "Neutral / Border");
    c4.cornerRadius = 8; c4.resize(756, 130);
    c4.appendChild(makeText("محصولات مکمل و مقالات آموزشی راهنمای خرید (کامنت‌های ۱۸ و ۴۱)", fontBold, 12, "Text / Primary (Slate 900)", "T", "RIGHT"));

    const relRow = makeFrame("Rel Row", "HORIZONTAL", 12);
    relRow.counterAxisAlignItems = "CENTER"; relRow.primaryAxisAlignItems = "MAX";
    const art1 = makeFrame("Art 1", "HORIZONTAL", 0, [8, 14, 8, 14], "Semantic / Success-Tint (Emerald 10)", "Semantic / Success (Emerald 80)", 1);
    art1.cornerRadius = 6; art1.appendChild(makeText("📄 ۱. راهنمای انتخاب شید بر اساس آندرتون پوست", fontBold, 10, "Semantic / Success (Emerald 80)", "L", "RIGHT"));
    relRow.appendChild(art1);

    const art2 = makeFrame("Art 2", "HORIZONTAL", 0, [8, 14, 8, 14], "Semantic / Success-Tint (Emerald 10)", "Semantic / Success (Emerald 80)", 1);
    art2.cornerRadius = 6; art2.appendChild(makeText("📄 ۲. روتین تثبیت کرم‌پودر ۲۴ ساعته", fontBold, 10, "Semantic / Success (Emerald 80)", "L", "RIGHT"));
    relRow.appendChild(art2);
    c4.appendChild(relRow);
    mainCol3.appendChild(c4);

    formGrid3.appendChild(mainCol3);
    content3.appendChild(formGrid3);

    ws3.appendChild(content3);
    screen3.appendChild(ws3);
    screen3.appendChild(masterSidebar.createInstance());
    page3.appendChild(screen3);


    // ------------------------------------------------------------------------
    // SCREEN 4: 04 - ORDERS & LOGISTICS PIPELINE (1440 × 960)
    // ------------------------------------------------------------------------
    const screen4 = createScreenFrame("04 - Orders & Logistics Pipeline", 4800, 0, 960);
    const ws4 = makeFrame("Workspace 4", "VERTICAL", 0);
    ws4.resize(1180, 960);
    ws4.appendChild(createTopHeader("سفارش‌ها و لجستیک", "خط پردازش سفارشات، انبارداری و لجستیک مرسولات"));

    const content4 = makeFrame("Content Canvas 4", "HORIZONTAL", 16, [20, 24, 20, 24]);
    content4.resize(1180, 896);

    // Left Column: 10x15cm Thermal Label Station (440px)
    const labelStation = makeFrame("Fulfillment Station", "VERTICAL", 14, [18, 20, 18, 20], "Neutral / Surface White", "Neutral / Border");
    labelStation.cornerRadius = 8; labelStation.resize(440, 856);

    labelStation.appendChild(makeText("ایستگاه چاپ لیبل حرارتی پستی (۱۰×۱۵cm)", fontBold, 13, "Text / Primary (Slate 900)", "Title", "RIGHT"));
    labelStation.appendChild(makeText("سفارش جاری: سارا احمدی (#ORD-9821)", fontMed, 11, "Brand / Primary (Berry 60)", "VIP", "RIGHT"));

    // Thermal Label Box (Realistic 10x15 Ratio)
    const thermalBox = makeFrame("Thermal Label (10x15cm Preview)", "VERTICAL", 10, [14, 16, 14, 16], "Neutral / Surface White", "Text / Primary (Slate 900)", 2);
    thermalBox.cornerRadius = 6; thermalBox.resize(400, 520);

    thermalBox.appendChild(makeText("جمهوری اسلامی ایران • شرکت ملی پست", fontBold, 12, "Text / Primary (Slate 900)", "PostTitle", "RIGHT"));
    thermalBox.appendChild(makeText("سفارش فروشگاه اینترنتی آرایشی #ORD-9821", fontReg, 10, "Text / Muted (Slate 500)", "Tracking", "RIGHT"));

    const barBox = makeFrame("Barcode Simulation", "VERTICAL", 4, [10, 12, 10, 12], "Neutral / Background", "Neutral / Border");
    barBox.cornerRadius = 4; barBox.resize(368, 64); barBox.counterAxisAlignItems = "CENTER";
    barBox.appendChild(createVectorIcon("barcode", 24, "Brand / Obsidian Base"));
    barBox.appendChild(makeText("||| | ||||| || |||| ||||| ||||| || 349810293847120", fontBold, 11, "Brand / Obsidian Base", "Bar", "CENTER"));
    thermalBox.appendChild(barBox);

    const recipBox = makeFrame("Recipient Block", "VERTICAL", 4, [10, 12, 10, 12], "Neutral / Background", "Neutral / Border-Muted");
    recipBox.cornerRadius = 4; recipBox.resize(368, 110);
    recipBox.appendChild(makeText("گیرنده: سارا احمدی | همراه: ۰۹۱۲۳۴۵۶۷۸۹", fontBold, 11, "Text / Primary (Slate 900)", "R1", "RIGHT"));
    recipBox.appendChild(makeText("تهران، سعادت‌آباد، سرو غربی، پلاک ۱۲، واحد ۴", fontReg, 10, "Text / Primary (Slate 900)", "R2", "RIGHT"));
    recipBox.appendChild(makeText("کد پستی: ۱۹۹۸۷۱۲۳۴۵ | شیوه ارسال: پست پیشتاز", fontMed, 10, "Semantic / Action Blue (SnappPay)", "R3", "RIGHT"));
    thermalBox.appendChild(recipBox);

    const itemsBox = makeFrame("Package Contents", "VERTICAL", 4, [10, 12, 10, 12], "Neutral / Background", "Neutral / Border-Muted");
    itemsBox.cornerRadius = 4; itemsBox.resize(368, 100);
    itemsBox.appendChild(makeText("محتویات مرسوله آرایشی:", fontBold, 10, "Text / Primary (Slate 900)", "H", "RIGHT"));
    itemsBox.appendChild(makeText("۱. کرم پودر اینفائیبل مات لورال #۱۱۰ × ۱", fontReg, 10, "Text / Primary (Slate 900)", "I1", "RIGHT"));
    itemsBox.appendChild(makeText("۲. سرم ضد لک نیاسینامید ۱۰٪ اوردینری × ۱", fontReg, 10, "Text / Primary (Slate 900)", "I2", "RIGHT"));
    itemsBox.appendChild(makeText("۳. پد آرایشی اسفنجی بیوتی‌بلندر × ۱", fontReg, 10, "Text / Primary (Slate 900)", "I3", "RIGHT"));
    thermalBox.appendChild(itemsBox);

    labelStation.appendChild(thermalBox);

    const printBtn = makeFrame("Print Action", "HORIZONTAL", 8, [12, 16, 12, 16], "Brand / Primary (Berry 60)");
    printBtn.cornerRadius = 6; printBtn.resize(400, 44); printBtn.counterAxisAlignItems = "CENTER"; printBtn.primaryAxisAlignItems = "CENTER";
    printBtn.appendChild(createVectorIcon("printer", 16, "Text / Inverse (White)"));
    printBtn.appendChild(makeText("🖨️ چاپ فوری برچسب پستی حرارتی", fontBold, 11, "Text / Inverse (White)"));
    labelStation.appendChild(printBtn);

    content4.appendChild(labelStation);

    // Right Column: Orders Queue Table (676px)
    const queueCard = makeFrame("Orders Queue Card", "VERTICAL", 14, [18, 20, 18, 20], "Neutral / Surface White", "Neutral / Border");
    queueCard.cornerRadius = 8; queueCard.resize(676, 856);
    queueCard.appendChild(makeText("سفارش‌های در حال پردازش انبارداری (۴ سفارش فعال)", fontBold, 13, "Text / Primary (Slate 900)", "Title", "RIGHT"));

    const ordersData = [
      { id: "#ORD-9821", name: "سارا احمدی", city: "تهران، سعادت‌آباد", courier: "📦 پست پیشتاز", amount: "۱,۴۲۰,۰۰۰ تومان", items: "۳ قلم کالا (شید #۱۱۰)", active: true, status: "Status=Processing" },
      { id: "#ORD-9820", name: "مریم رضایی", city: "اصفهان، چهارباغ", courier: "🚚 تیپاکس اکسپرس", amount: "۸۹۰,۰۰۰ تومان", items: "۱ قلم کالا | سراوی ۲۵۰g", active: false, status: "Status=Processing" },
      { id: "#ORD-9819", name: "زهرا حسینی", city: "مشهد، احمدآباد", courier: "📦 پست پیشتاز", amount: "۲,۳۱۰,۰۰۰ تومان", items: "۴ قلم کالا | ایزدین", active: false, status: "Status=Delivered" },
      { id: "#ORD-9818", name: "نیلوفر کریمی", city: "شیراز، زند", courier: "🛵 اسنپ‌باکس شهری", amount: "۷۸۰,۰۰۰ تومان", items: "۲ قلم کالا | میبلین ۴۲۰", active: false, status: "Status=Processing" }
    ];

    for (const od of ordersData) {
      const oCard = makeFrame("Order Item", "HORIZONTAL", 0, [14, 16, 14, 16], od.active ? "Brand / Primary-Tint (Berry 10)" : "Neutral / Background", od.active ? "Brand / Primary (Berry 60)" : "Neutral / Border");
      oCard.cornerRadius = 6; oCard.resize(636, 84); oCard.counterAxisAlignItems = "CENTER"; oCard.primaryAxisAlignItems = "SPACE_BETWEEN";

      const oLeft = makeFrame("L", "VERTICAL", 4);
      oLeft.appendChild(makeText(od.amount, fontBold, 12, "Brand / Primary (Berry 60)", "Amt", "LEFT"));
      const bOrd = getVariantInstance(badgeCompSet, od.status);
      oLeft.appendChild(bOrd);
      oCard.appendChild(oLeft);

      const oRight = makeFrame("R", "VERTICAL", 3);
      oRight.appendChild(makeText(`${od.name} - ${od.id}`, fontBold, 12, "Text / Primary (Slate 900)", "Name", "RIGHT"));
      oRight.appendChild(makeText(`${od.city} | ${od.items} | ${od.courier}`, fontReg, 10, "Text / Muted (Slate 500)", "Meta", "RIGHT"));
      oCard.appendChild(oRight);

      queueCard.appendChild(oCard);
    }
    content4.appendChild(queueCard);

    ws4.appendChild(content4);
    screen4.appendChild(ws4);
    screen4.appendChild(masterSidebar.createInstance());
    page3.appendChild(screen4);


    // ------------------------------------------------------------------------
    // SCREEN 5: 05 - CRM & CUSTOMER SKIN PROFILES (1440 × 960)
    // ------------------------------------------------------------------------
    const screen5 = createScreenFrame("05 - CRM & Customer Skin Profiles", 6400, 0, 960);
    const ws5 = makeFrame("Workspace 5", "VERTICAL", 0);
    ws5.resize(1180, 960);
    ws5.appendChild(createTopHeader("سیستم CRM و مشتریان", "پروفایل‌های پوستی مشتریان و تحلیل ارزش چرخه عمر (CLV)"));

    const content5 = makeFrame("Content Canvas 5", "VERTICAL", 16, [20, 24, 20, 24]);
    content5.resize(1180, 896);

    // CRM KPI Row
    const kpiRow5 = makeFrame("CRM KPI Row", "HORIZONTAL", 16);
    kpiRow5.resize(1132, 92);
    const kpis5 = [
      { title: "اعتبار اقساطی فعال اسنپ‌پی", val: "۸۹۰ خریدار", delta: "نرخ نکول صفر درصد", dCol: "Brand / Primary (Berry 60)", dTint: "Brand / Primary-Tint (Berry 10)" },
      { title: "پروفایل‌های دارای پرونده پوستی", val: "۳,۱۲۰ پرونده", delta: "۷۲.۸٪ کل کاربران", dCol: "Semantic / Success (Emerald 80)", dTint: "Semantic / Success-Tint (Emerald 10)" },
      { title: "میانگین ارزش چرخه عمر (CLV)", val: "۱,۸۵۰,۰۰۰ تومان", delta: "خرید مجدد هر ۴۵ روز", dCol: "Semantic / Action Blue (SnappPay)", dTint: "Semantic / Action Blue-Tint" },
      { title: "مشتریان ثبت‌شده فعال", val: "۴,۲۸۰ نفر", delta: "+۱۴۰ مشتری جدید ماه", dCol: "Semantic / Success (Emerald 80)", dTint: "Semantic / Success-Tint (Emerald 10)" }
    ];
    for (const kd of kpis5) {
      const kCard = makeFrame("KPI: " + kd.title, "VERTICAL", 6, [14, 16, 14, 16], "Neutral / Surface White", "Neutral / Border");
      kCard.cornerRadius = 8; kCard.resize(271, 92);
      kCard.appendChild(makeText(kd.title, fontMed, 11, "Text / Muted (Slate 500)", "Title", "RIGHT"));
      kCard.appendChild(makeText(kd.val, fontBold, 15, "Text / Primary (Slate 900)", "Value", "RIGHT"));
      const dBadge = makeFrame("Delta", "HORIZONTAL", 0, [2, 6, 2, 6], kd.dTint);
      dBadge.cornerRadius = 4; dBadge.appendChild(makeText(kd.delta, fontBold, 9, kd.dCol, "Delta", "RIGHT"));
      kCard.appendChild(dBadge);
      kpiRow5.appendChild(kCard);
    }
    content5.appendChild(kpiRow5);

    // CRM Customer Table
    const crmTableCard = makeFrame("CRM Table Card", "VERTICAL", 0, [0, 0, 0, 0], "Neutral / Surface White", "Neutral / Border");
    crmTableCard.cornerRadius = 8; crmTableCard.resize(1132, 600);

    const crmThRow = makeFrame("CRM TH Row", "HORIZONTAL", 0, [10, 18, 10, 18], "Neutral / Background", "Neutral / Border");
    crmThRow.resize(1132, 42); crmThRow.counterAxisAlignItems = "CENTER";
    
    // Widths: Club Status (160px) | Orders Count (130px) | CLV Total (160px) | Routine Products (260px) | Name & Skin Type (422px)
    const cth5 = makeFrame("CTH5", "HORIZONTAL", 0); cth5.resize(160, 20); cth5.appendChild(makeText("باشگاه مشتریان", fontBold, 11, "Text / Muted (Slate 500)")); crmThRow.appendChild(cth5);
    const cth4 = makeFrame("CTH4", "HORIZONTAL", 0); cth4.resize(130, 20); cth4.appendChild(makeText("تعداد سفارشات", fontBold, 11, "Text / Muted (Slate 500)")); crmThRow.appendChild(cth4);
    const cth3 = makeFrame("CTH3", "HORIZONTAL", 0); cth3.resize(160, 20); cth3.appendChild(makeText("مجموع خرید (CLV)", fontBold, 11, "Text / Muted (Slate 500)")); crmThRow.appendChild(cth3);
    const cth2 = makeFrame("CTH2", "HORIZONTAL", 0); cth2.resize(260, 20); cth2.appendChild(makeText("محصولات پیشنهادی روتین", fontBold, 11, "Text / Muted (Slate 500)")); crmThRow.appendChild(cth2);
    const cth1 = makeFrame("CTH1", "HORIZONTAL", 0); cth1.resize(422, 20); cth1.appendChild(makeText("نام مشتری، تماس و تیپ پوستی", fontBold, 11, "Text / Muted (Slate 500)", "Label", "RIGHT")); crmThRow.appendChild(cth1);
    crmTableCard.appendChild(crmThRow);

    const crmData = [
      { name: "سارا احمدی", phone: "۰۹۱۲۳۴۵۶۷۸۹ • تهران", skin: "پوست مختلط، مستعد لک و جوش", routine: "کرم پودر لورال #۱۱۰ + اوردینری", clv: "۴,۴۵۰,۰۰۰ تومان", orders: "۶ سفارش", tier: "Status=VIP" },
      { name: "مریم رضایی", phone: "۰۹۱۳۲۲۲۳۳۴۴ • اصفهان", skin: "پوست خشک و حساس، دهیدراته", routine: "کرم مرطوب‌کننده کاسه‌ای سراوی", clv: "۱,۸۹۰,۰۰۰ تومان", orders: "۲ سفارش", tier: "Status=SnappPay" },
      { name: "زهرا حسینی", phone: "۰۹۱۵۳۳۳۴۴۵۵ • مشهد", skin: "پوست چرب، منافذ باز و براقی", routine: "ضد آفتاب فیوژن واتر SPF 50 ایزدین", clv: "۲,۳۱۰,۰۰۰ تومان", orders: "۳ سفارش", tier: "Status=InStock" }
    ];

    for (const cd of crmData) {
      const row = makeFrame("CRM Row: " + cd.name, "HORIZONTAL", 0, [10, 18, 10, 18], "Neutral / Surface White", "Neutral / Border-Muted");
      row.resize(1132, 64); row.counterAxisAlignItems = "CENTER";

      const c5 = makeFrame("C5", "HORIZONTAL", 0); c5.resize(160, 26); c5.counterAxisAlignItems = "CENTER";
      c5.appendChild(getVariantInstance(badgeCompSet, cd.tier));
      row.appendChild(c5);

      const c4 = makeFrame("C4", "HORIZONTAL", 0); c4.resize(130, 20); c4.counterAxisAlignItems = "CENTER";
      c4.appendChild(makeText(cd.orders, fontMed, 11, "Text / Muted (Slate 500)"));
      row.appendChild(c4);

      const c3 = makeFrame("C3", "HORIZONTAL", 0); c3.resize(160, 20); c3.counterAxisAlignItems = "CENTER";
      c3.appendChild(makeText(cd.clv, fontBold, 12, "Brand / Primary (Berry 60)"));
      row.appendChild(c3);

      const c2 = makeFrame("C2", "HORIZONTAL", 0); c2.resize(260, 20); c2.counterAxisAlignItems = "CENTER";
      c2.appendChild(makeText(cd.routine, fontMed, 11, "Text / Primary (Slate 900)"));
      row.appendChild(c2);

      const c1 = makeFrame("C1", "VERTICAL", 2);
      c1.resize(422, 36);
      c1.appendChild(makeText(cd.name + " (" + cd.phone + ")", fontBold, 11, "Text / Primary (Slate 900)", "N", "RIGHT"));
      c1.appendChild(makeText(cd.skin, fontReg, 10, "Text / Muted (Slate 500)", "S", "RIGHT"));
      row.appendChild(c1);

      crmTableCard.appendChild(row);
    }
    content5.appendChild(crmTableCard);

    ws5.appendChild(content5);
    screen5.appendChild(ws5);
    screen5.appendChild(masterSidebar.createInstance());
    page3.appendChild(screen5);


    // ------------------------------------------------------------------------
    // SCREEN 6: 06 - SKINCARE ROUTINE QUIZ BUILDER (1440 × 960)
    // ------------------------------------------------------------------------
    const screen6 = createScreenFrame("06 - Skincare Routine Quiz Builder", 8000, 0, 960);
    const ws6 = makeFrame("Workspace 6", "VERTICAL", 0);
    ws6.resize(1180, 960);
    ws6.appendChild(createTopHeader("آزمون روتین پوستی", "طراحی تعاملی درخت تصمیم روتین ۳ مرحله‌ای هوشمند"));

    const content6 = makeFrame("Content Canvas 6", "VERTICAL", 16, [20, 24, 20, 24]);
    content6.resize(1180, 896);

    const banner6 = makeFrame("Pipeline Steps Banner", "HORIZONTAL", 0, [10, 16, 10, 16], "Neutral / Surface White", "Neutral / Border");
    banner6.cornerRadius = 6; banner6.resize(1132, 44); banner6.counterAxisAlignItems = "CENTER"; banner6.primaryAxisAlignItems = "SPACE_BETWEEN";
    const btnAddStep = makeFrame("Btn Add Step", "HORIZONTAL", 6, [6, 12, 6, 12], "Brand / Primary (Berry 60)");
    btnAddStep.cornerRadius = 4; btnAddStep.appendChild(makeText("+ افزودن گام منطقی جدید", fontBold, 10, "Text / Inverse (White)"));
    banner6.appendChild(btnAddStep);
    banner6.appendChild(makeText("ساختار درخت تصمیم روتین ۳ مرحله‌ای (تشخیص تیپ پوستی ➔ تعیین دغدغه ➔ پکیج پیشنهادی با تخفیف)", fontBold, 11, "Text / Primary (Slate 900)", "T", "RIGHT"));
    content6.appendChild(banner6);

    // 3 Balanced Columns (366px each = 1132px)
    const flowCanvas6 = makeFrame("Flow Canvas", "HORIZONTAL", 16);
    flowCanvas6.resize(1132, 780);

    // Step 3 (Left): Recommended Routine Bundle
    const node3 = makeFrame("Step 3: Bundle", "VERTICAL", 12, [18, 18, 18, 18], "Neutral / Surface White", "Semantic / Success (Emerald 80)", 1.5);
    node3.cornerRadius = 8; node3.resize(366, 760);
    node3.appendChild(makeText("گام ۳: پکیج روتین پیشنهادی هوشمند", fontBold, 12, "Semantic / Success (Emerald 80)", "T", "RIGHT"));
    node3.appendChild(makeText("نتیجه نهایی و پکیج ۳ مرحله‌ای مراقبت روزانه:", fontReg, 10, "Text / Muted (Slate 500)", "D", "RIGHT"));

    const recProducts = [
      { title: "ژل شستشوی سالیسیلیک اسید سراوی", desc: "پاکسازی عمقی چربی اضافی و منافذ" },
      { title: "سرم ضد جوش نیاسینامید اوردینری", desc: "کنترل سبوم و تسکین قرمزی جوش" },
      { title: "ضد آفتاب بدون چربی فیوژن واتر ایزدین", desc: "محافظت کامل SPF 50 بدون برق پوست" }
    ];
    for (const rp of recProducts) {
      const rpBox = makeFrame("Product Box", "VERTICAL", 2, [10, 12, 10, 12], "Semantic / Success-Tint (Emerald 10)", "Semantic / Success (Emerald 80)", 1);
      rpBox.cornerRadius = 6; rpBox.resize(330, 56);
      rpBox.appendChild(makeText(rp.title, fontBold, 10, "Text / Primary (Slate 900)", "T", "RIGHT"));
      rpBox.appendChild(makeText(rp.desc, fontReg, 9, "Text / Muted (Slate 500)", "D", "RIGHT"));
      node3.appendChild(rpBox);
    }

    const buyBundle = makeFrame("Add Bundle Action", "HORIZONTAL", 8, [12, 14, 12, 14], "Brand / Primary (Berry 60)");
    buyBundle.cornerRadius = 6; buyBundle.resize(330, 44); buyBundle.counterAxisAlignItems = "CENTER"; buyBundle.primaryAxisAlignItems = "CENTER";
    buyBundle.appendChild(makeText("🛍️ افزودن هر ۳ محصول به سبد (با ۱۰٪ تخفیف)", fontBold, 11, "Text / Inverse (White)"));
    node3.appendChild(buyBundle);
    flowCanvas6.appendChild(node3);

    // Step 2 (Center): Concerns
    const node2 = makeFrame("Step 2: Concerns", "VERTICAL", 12, [18, 18, 18, 18], "Neutral / Surface White", "Neutral / Border");
    node2.cornerRadius = 8; node2.resize(366, 760);
    node2.appendChild(makeText("گام ۲: تعیین دغدغه و نیاز پوستی", fontBold, 12, "Text / Primary (Slate 900)", "T", "RIGHT"));
    node2.appendChild(makeText("انتخاب چندگزینه‌ای کاربر:", fontReg, 10, "Text / Muted (Slate 500)", "D", "RIGHT"));

    const concerns = ["جوش فعال و آکنه سرسیاه", "لک و جای جوش تیره", "منافذ باز و براقی مداوم", "دهیدراتگی با وجود چربی"];
    for (const c of concerns) {
      const cBox = makeFrame("Concern", "HORIZONTAL", 0, [10, 12, 10, 12], "Neutral / Background", "Neutral / Border");
      cBox.cornerRadius = 6; cBox.resize(330, 42); cBox.counterAxisAlignItems = "CENTER"; cBox.primaryAxisAlignItems = "MAX";
      cBox.appendChild(makeText(c, fontMed, 10, "Text / Primary (Slate 900)", "T", "RIGHT"));
      node2.appendChild(cBox);
    }
    flowCanvas6.appendChild(node2);

    // Step 1 (Right): Skin Types
    const node1 = makeFrame("Step 1: Skin Type", "VERTICAL", 12, [18, 18, 18, 18], "Neutral / Surface White", "Neutral / Border");
    node1.cornerRadius = 8; node1.resize(366, 760);
    node1.appendChild(makeText("گام ۱: تشخیص تیپ پوستی", fontBold, 12, "Text / Primary (Slate 900)", "T", "RIGHT"));
    node1.appendChild(makeText("انتخاب تک‌گزینه‌ای توسط کاربر:", fontReg, 10, "Text / Muted (Slate 500)", "D", "RIGHT"));

    const skinTypes = ["پوست چرب (Oily)", "پوست خشک (Dry)", "پوست مختلط (Combination)", "پوست حساس (Sensitive)"];
    for (const st of skinTypes) {
      const stBox = makeFrame("Option", "HORIZONTAL", 0, [10, 12, 10, 12], "Neutral / Background", "Neutral / Border");
      stBox.cornerRadius = 6; stBox.resize(330, 42); stBox.counterAxisAlignItems = "CENTER"; stBox.primaryAxisAlignItems = "MAX";
      stBox.appendChild(makeText(st, fontMed, 10, "Text / Primary (Slate 900)", "T", "RIGHT"));
      node1.appendChild(stBox);
    }
    flowCanvas6.appendChild(node1);

    content6.appendChild(flowCanvas6);
    ws6.appendChild(content6);
    screen6.appendChild(ws6);
    screen6.appendChild(masterSidebar.createInstance());
    page3.appendChild(screen6);


    // ------------------------------------------------------------------------
    // SCREEN 7: 07 - STOREFRONT EXPERIENCE & 47 COMMENTS RULES (1440 × 960)
    // ------------------------------------------------------------------------
    const screen7 = createScreenFrame("07 - Storefront Experience & 47 Comments Rules", 9600, 0, 960);
    const ws7 = makeFrame("Workspace 7", "VERTICAL", 0);
    ws7.resize(1180, 960);
    ws7.appendChild(createTopHeader("تنظیمات ویترین ۴۷گانه", "مرکز کنترل تعاملات فرانت و شروط ۴۷ کامنت فیگما"));

    const content7 = makeFrame("Content Canvas 7", "VERTICAL", 16, [20, 24, 20, 24]);
    content7.resize(1180, 896);

    const banner7 = makeFrame("Notice Banner", "HORIZONTAL", 0, [12, 16, 12, 16], "Brand / Primary-Tint (Berry 10)", "Brand / Primary-Border (Berry 30)");
    banner7.cornerRadius = 6; banner7.resize(1132, 44); banner7.counterAxisAlignItems = "CENTER"; banner7.primaryAxisAlignItems = "SPACE_BETWEEN";
    banner7.appendChild(makeText("۴۷ / ۴۷ شرط کنترلی فعال", fontBold, 11, "Semantic / Success (Emerald 80)"));
    banner7.appendChild(makeText("مرکز کنترل اختصاصی رفتارهای فرانت‌اند و تعاملات ثبت شده در ۴۷ کامنت فیگما", fontBold, 11, "Brand / Primary (Berry 60)", "T", "RIGHT"));
    content7.appendChild(banner7);

    // 2x2 Grid of CMS & Storefront Rules
    const grid7 = makeFrame("Grid 2x2", "VERTICAL", 16);
    grid7.resize(1132, 780);

    const rRow1 = makeFrame("Row 1", "HORIZONTAL", 16);
    rRow1.resize(1132, 380);

    // Card A: Hero & Multimedia (558px)
    const cardA = makeFrame("Card Hero", "VERTICAL", 12, [18, 20, 18, 20], "Neutral / Surface White", "Neutral / Border");
    cardA.cornerRadius = 8; cardA.resize(558, 380);
    cardA.appendChild(makeText("۳. بنر Hero و المان‌های چندرسانه‌ای (کامنت‌های ۸، ۳۳، ۴۳، ۴۵)", fontBold, 11, "Text / Primary (Slate 900)", "Title", "RIGHT"));

    const rulesA = [
      { text: "ویدئوی لوپ بی‌پایان در پس‌زمینه هدر اصلی (کامنت ۳۳)" },
      { text: "نشان چرخان اصالت برند با سرعت انیمیشن ۲۰s (کامنت ۸)" },
      { text: "سه‌گانه بنرهای فستیوال با لینک مستقیم به دسته‌ها (کامنت ۴۳)" }
    ];
    for (const r of rulesA) {
      const rBox = makeFrame("Rule", "HORIZONTAL", 0, [10, 12, 10, 12], "Neutral / Background", "Neutral / Border-Muted");
      rBox.cornerRadius = 6; rBox.resize(518, 44); rBox.counterAxisAlignItems = "CENTER"; rBox.primaryAxisAlignItems = "SPACE_BETWEEN";
      rBox.appendChild(getVariantInstance(switchCompSet, "State=ON"));
      rBox.appendChild(makeText(r.text, fontMed, 10, "Text / Primary (Slate 900)", "T", "RIGHT"));
      cardA.appendChild(rBox);
    }
    rRow1.appendChild(cardA);

    // Card B: Menu & Navigation (558px)
    const cardB = makeFrame("Card Menu", "VERTICAL", 12, [18, 20, 18, 20], "Neutral / Surface White", "Neutral / Border");
    cardB.cornerRadius = 8; cardB.resize(558, 380);
    cardB.appendChild(makeText("۱. مدیریت دسته‌بندی‌ها و مگامنو (کامنت‌های ۱۱، ۱۲، ۱۳، ۲۲، ۲۹)", fontBold, 11, "Text / Primary (Slate 900)", "Title", "RIGHT"));

    const rulesB = [
      { text: "مخفی‌سازی خودکار دسته‌های فاقد موجودی در منو (کامنت ۲۹)" },
      { text: "دراور تمام‌صفحه راست برای منوی دسته‌ها در موبایل (کامنت ۱۲)" },
      { text: "نمایش بج شمارنده تعداد کالاهای هر دسته (کامنت ۳۶)" }
    ];
    for (const r of rulesB) {
      const rBox = makeFrame("Rule", "HORIZONTAL", 0, [10, 12, 10, 12], "Neutral / Background", "Neutral / Border-Muted");
      rBox.cornerRadius = 6; rBox.resize(518, 44); rBox.counterAxisAlignItems = "CENTER"; rBox.primaryAxisAlignItems = "SPACE_BETWEEN";
      rBox.appendChild(getVariantInstance(switchCompSet, "State=ON"));
      rBox.appendChild(makeText(r.text, fontMed, 10, "Text / Primary (Slate 900)", "T", "RIGHT"));
      cardB.appendChild(rBox);
    }
    rRow1.appendChild(cardB);
    grid7.appendChild(rRow1);

    const rRow2 = makeFrame("Row 2", "HORIZONTAL", 16);
    rRow2.resize(1132, 360);

    // Card C: AJAX Cart & Toast (558px)
    const cardC = makeFrame("Card Cart", "VERTICAL", 12, [18, 20, 18, 20], "Neutral / Surface White", "Neutral / Border");
    cardC.cornerRadius = 8; cardC.resize(558, 360);
    cardC.appendChild(makeText("۴. سبد خرید AJAX و پیام‌های موقت (کامنت‌های ۱۴، ۱۶، ۴۷)", fontBold, 11, "Text / Primary (Slate 900)", "Title", "RIGHT"));

    const rulesC = [
      { text: "پیام موقت Toast افزودن به سبد با بسته شدن ۴ ثانیه‌ای (کامنت ۴۷)" },
      { text: "محاسبه مجدد زنده قیمت اقساط اسنپ‌پی در سبد خرید (کامنت ۱۴)" }
    ];
    for (const r of rulesC) {
      const rBox = makeFrame("Rule", "HORIZONTAL", 0, [10, 12, 10, 12], "Neutral / Background", "Neutral / Border-Muted");
      rBox.cornerRadius = 6; rBox.resize(518, 44); rBox.counterAxisAlignItems = "CENTER"; rBox.primaryAxisAlignItems = "SPACE_BETWEEN";
      rBox.appendChild(getVariantInstance(switchCompSet, "State=ON"));
      rBox.appendChild(makeText(r.text, fontMed, 10, "Text / Primary (Slate 900)", "T", "RIGHT"));
      cardC.appendChild(rBox);
    }
    rRow2.appendChild(cardC);

    // Card D: Sticky Glass Filters (558px)
    const cardD = makeFrame("Card Filter", "VERTICAL", 12, [18, 20, 18, 20], "Neutral / Surface White", "Neutral / Border");
    cardD.cornerRadius = 8; cardD.resize(558, 360);
    cardD.appendChild(makeText("۲. فیلترهای شیشه‌ای و چسبان (کامنت‌های ۷، ۲۰، ۲۱، ۲۳، ۲۸، ۴۴)", fontBold, 11, "Text / Primary (Slate 900)", "Title", "RIGHT"));

    const rulesD = [
      { text: "نوار فیلتر چسبان با بلور شیشه‌ای ۱۲px (کامنت‌های ۷ و ۴۴)" },
      { text: "قفل اسکرول صفحه زمینه هنگام باز شدن دراور فیلتر در موبایل (کامنت ۲۸)" }
    ];
    for (const r of rulesD) {
      const rBox = makeFrame("Rule", "HORIZONTAL", 0, [10, 12, 10, 12], "Neutral / Background", "Neutral / Border-Muted");
      rBox.cornerRadius = 6; rBox.resize(518, 44); rBox.counterAxisAlignItems = "CENTER"; rBox.primaryAxisAlignItems = "SPACE_BETWEEN";
      rBox.appendChild(getVariantInstance(switchCompSet, "State=ON"));
      rBox.appendChild(makeText(r.text, fontMed, 10, "Text / Primary (Slate 900)", "T", "RIGHT"));
      cardD.appendChild(rBox);
    }
    rRow2.appendChild(cardD);
    grid7.appendChild(rRow2);

    content7.appendChild(grid7);
    ws7.appendChild(content7);
    screen7.appendChild(ws7);
    screen7.appendChild(masterSidebar.createInstance());
    page3.appendChild(screen7);


    // Zoom into all generated screens
    figma.viewport.scrollAndZoomIntoView([screen1, screen2, screen3, screen4, screen5, screen6, screen7]);

    figma.notify("🎉 سیستم دیزاین، توکن‌ها و ۷ صفحه کامل پنل مدیریت ادمین CRM با موفقیت تولید شد!", { timeout: 5000 });
  } catch (err) {
    console.error("Plugin Error:", err);
    figma.notify("⚠️ خطا: " + (err.message || String(err)), { error: true, timeout: 7000 });
  } finally {
    figma.closePlugin();
  }
})();
