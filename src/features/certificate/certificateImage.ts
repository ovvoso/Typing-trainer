/**
 * Image du certificat (PNG), dessinée avec l'API Canvas 2D à partir du
 * certificat affiché : chaque texte et chaque illustration est placé là où la
 * page l'affiche (positions mesurées), avec les polices déjà chargées.
 * Aucune bibliothèque : https://developer.mozilla.org/docs/Web/API/Canvas_API
 *
 * Les fonds du certificat (dégradés, cadre, cartouches) reprennent les
 * couleurs de certificate.css.
 */

/** Largeur de l'image, en pixels (hauteur : format A4 paysage). */
export const IMAGE_WIDTH = 2400;

const GOLD = "#c8930a";

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Nom du fichier de l'image (le code rend chaque certificat unique). */
export function imageFileName(code: string): string {
  return `certificat-frappe-${code}.png`;
}

/** Ombre pleine d'une boîte (`0 4px 0 couleur`), ou `null`. */
export function parseSolidShadow(
  shadow: string,
): { color: string; x: number; y: number } | null {
  const match =
    /^(rgba?\([^)]*\)|#[\da-f]+)\s+(-?[\d.]+)px\s+(-?[\d.]+)px\s+0px/i.exec(
      shadow.trim(),
    );
  if (!match) return null;
  const [, color = "", x = "0", y = "0"] = match;
  return { color, x: Number(x), y: Number(y) };
}

/** Rotation (radians) d'une transformation CSS calculée (`matrix(...)`). */
export function rotationOf(transform: string): number {
  const match = /^matrix\(([^,]+),\s*([^,]+)/.exec(transform);
  if (!match) return 0;
  return Math.atan2(Number(match[2]), Number(match[1]));
}

function px(value: string): number {
  const n = Number.parseFloat(value);
  return Number.isFinite(n) ? n : 0;
}

function loadSvg(svg: SVGSVGElement, width: number, height: number) {
  const clone = svg.cloneNode(true) as SVGSVGElement;
  clone.setAttribute("width", String(width));
  clone.setAttribute("height", String(height));
  // `currentColor` (icônes) : la couleur affichée.
  clone.style.color = getComputedStyle(svg).color;
  const xml = new XMLSerializer().serializeToString(clone);
  const image = new Image();
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(xml)}`;
  return image.decode().then(() => image);
}

/** Largeur du certificat mesuré : la même quel que soit l'écran. */
const LAYOUT_WIDTH = 1200;

/**
 * Dessine le certificat `card` (élément `#certificate`) en PNG. Une copie
 * hors écran, à largeur fixe, sert de modèle : l'image est identique sur
 * téléphone et sur ordinateur.
 */
export async function certificateImage(card: HTMLElement): Promise<Blob> {
  await document.fonts.ready;
  const stage = document.createElement("div");
  stage.setAttribute("aria-hidden", "true");
  stage.style.cssText = `position:fixed;top:0;left:-${String(LAYOUT_WIDTH * 2)}px;width:${String(LAYOUT_WIDTH)}px;pointer-events:none`;
  const copy = card.cloneNode(true) as HTMLElement;
  copy.removeAttribute("id");
  copy.style.maxWidth = "none";
  stage.append(copy);
  document.body.append(stage);
  try {
    return await draw(copy);
  } finally {
    stage.remove();
  }
}

async function draw(card: HTMLElement): Promise<Blob> {
  const origin = card.getBoundingClientRect();
  const scale = IMAGE_WIDTH / origin.width;
  const canvas = document.createElement("canvas");
  canvas.width = IMAGE_WIDTH;
  canvas.height = Math.round(origin.height * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D indisponible");
  ctx.scale(scale, scale);

  const toBox = (rect: DOMRect): Box => ({
    x: rect.left - origin.left,
    y: rect.top - origin.top,
    w: rect.width,
    h: rect.height,
  });
  const boxOf = (el: Element) => toBox(el.getBoundingClientRect());
  const all = (selector: string) => [...card.querySelectorAll(selector)];
  const one = (selector: string) => {
    const el = card.querySelector(selector);
    if (!el) throw new Error(`Certificat incomplet : ${selector}`);
    return el;
  };
  const radius = (el: Element) => px(getComputedStyle(el).borderTopLeftRadius);
  const fillBox = (box: Box, r: number, fill: string | CanvasGradient) => {
    ctx.beginPath();
    ctx.roundRect(box.x, box.y, box.w, box.h, r);
    ctx.fillStyle = fill;
    ctx.fill();
  };

  /** Boîte pleine (fond, bordure, ombre pleine) d'après ses styles calculés. */
  const drawPlainBox = (el: Element, fill?: string | CanvasGradient) => {
    const style = getComputedStyle(el);
    const box = boxOf(el);
    const r = radius(el);
    ctx.save();
    ctx.globalAlpha = Number(style.opacity);
    const shadow = parseSolidShadow(style.boxShadow);
    if (shadow) {
      fillBox(
        { ...box, x: box.x + shadow.x, y: box.y + shadow.y },
        r,
        shadow.color,
      );
    }
    fillBox(box, r, fill ?? style.backgroundColor);
    const border = px(style.borderTopWidth);
    if (border > 0) {
      ctx.lineWidth = border;
      ctx.strokeStyle = style.borderTopColor;
      ctx.beginPath();
      ctx.roundRect(
        box.x + border / 2,
        box.y + border / 2,
        box.w - border,
        box.h - border,
        Math.max(0, r - border / 2),
      );
      ctx.stroke();
    }
    ctx.restore();
  };

  const drawSvg = async (svg: SVGSVGElement) => {
    const box = boxOf(svg);
    if (box.w === 0 || box.h === 0) return;
    const style = getComputedStyle(svg);
    let target = box;
    // Illustration qui déborde de son cadre (antenne de Clac) : cadre agrandi.
    const viewBox = svg.viewBox.baseVal;
    if (style.overflow === "visible" && viewBox.width > 0) {
      const margin = Math.max(viewBox.width, viewBox.height) * 0.25;
      const unit = box.w / viewBox.width;
      svg = svg.cloneNode(true) as SVGSVGElement;
      svg.setAttribute(
        "viewBox",
        [
          viewBox.x - margin,
          viewBox.y - margin,
          viewBox.width + 2 * margin,
          viewBox.height + 2 * margin,
        ].join(" "),
      );
      target = {
        x: box.x - margin * unit,
        y: box.y - margin * unit,
        w: box.w + 2 * margin * unit,
        h: box.h + 2 * margin * unit,
      };
    }
    const image = await loadSvg(svg, target.w * scale, target.h * scale);
    ctx.save();
    ctx.globalAlpha = Number(style.opacity);
    ctx.drawImage(image, target.x, target.y, target.w, target.h);
    ctx.restore();
  };

  // Feuille dorée (dégradé à 135°) et papier.
  const sheet = one(".cert-sheet");
  const sheetBox = boxOf(sheet);
  const half =
    (Math.abs(sheetBox.w * Math.sin(Math.PI * 0.75)) +
      Math.abs(sheetBox.h * Math.cos(Math.PI * 0.75))) /
    2;
  const cx = sheetBox.x + sheetBox.w / 2;
  const cy = sheetBox.y + sheetBox.h / 2;
  const d = half / Math.SQRT2;
  const gold = ctx.createLinearGradient(cx - d, cy - d, cx + d, cy + d);
  gold.addColorStop(0, "#d9a520");
  gold.addColorStop(0.3, "#f3d77a");
  gold.addColorStop(0.55, "#c8930a");
  gold.addColorStop(0.8, "#f0cf6a");
  gold.addColorStop(1, "#b9850a");
  // Coins droits : l'image n'a pas de fond autour de la feuille.
  fillBox(sheetBox, 0, gold);

  const paper = one(".cert-paper");
  const paperBox = boxOf(paper);
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(paperBox.x, paperBox.y, paperBox.w, paperBox.h, radius(paper));
  ctx.clip();
  // Dégradé elliptique : cercle étiré à la proportion du papier.
  const ratio = paperBox.h / paperBox.w;
  ctx.translate(paperBox.x + paperBox.w / 2, paperBox.y + paperBox.h * 0.4);
  ctx.scale(1, ratio);
  const reach = (paperBox.w / 2) * Math.SQRT2 * 1.2;
  const light = ctx.createRadialGradient(0, 0, 0, 0, 0, reach);
  light.addColorStop(0, "#fffef9");
  light.addColorStop(0.55, "#fffcf3");
  light.addColorStop(1, "#f8f0dc");
  ctx.fillStyle = light;
  ctx.fillRect(-reach, -reach / ratio, reach * 2, (reach * 2) / ratio);
  ctx.restore();

  await drawSvg(one(".cert-guilloche") as SVGSVGElement);

  // Double cadre.
  const frame = one(".cert-frame");
  const frameStyle = getComputedStyle(frame);
  const after = getComputedStyle(frame, "::after");
  const frameBox = boxOf(frame);
  const strokeBox = (box: Box, width: number, alpha: number, r: number) => {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.lineWidth = width;
    ctx.strokeStyle = GOLD;
    ctx.beginPath();
    ctx.roundRect(
      box.x + width / 2,
      box.y + width / 2,
      box.w - width,
      box.h - width,
      r,
    );
    ctx.stroke();
    ctx.restore();
  };
  strokeBox(frameBox, px(frameStyle.borderTopWidth), 1, radius(frame));
  const inset = px(frameStyle.borderTopWidth) + px(after.top);
  strokeBox(
    {
      x: frameBox.x + inset,
      y: frameBox.y + inset,
      w: frameBox.w - 2 * inset,
      h: frameBox.h - 2 * inset,
    },
    px(after.borderTopWidth),
    Number(after.opacity),
    px(after.borderTopLeftRadius),
  );

  // Cartouches et filets.
  const key = one(".cert-key");
  const keyBox = boxOf(key);
  const keyFill = ctx.createLinearGradient(0, keyBox.y, 0, keyBox.y + keyBox.h);
  keyFill.addColorStop(0, "#ffe27a");
  keyFill.addColorStop(1, "#ffc21a");
  drawPlainBox(key, keyFill);

  all(".cert-rule i").forEach((line, index) => {
    const box = boxOf(line);
    const fade = ctx.createLinearGradient(box.x, 0, box.x + box.w, 0);
    fade.addColorStop(index === 0 ? 0 : 1, "rgb(200 147 10 / 0)");
    fade.addColorStop(index === 0 ? 1 : 0, GOLD);
    ctx.fillStyle = fade;
    ctx.fillRect(box.x, box.y, box.w, box.h);
  });

  const name = one(".cert-name");
  const nameBox = boxOf(name);
  const underline = px(getComputedStyle(name).borderBottomWidth);
  ctx.fillStyle = getComputedStyle(name).borderBottomColor;
  ctx.fillRect(
    nameBox.x,
    nameBox.y + nameBox.h - underline,
    nameBox.w,
    underline,
  );

  for (const el of all(".cert-stat, .cert-line")) drawPlainBox(el);

  // Illustrations : coins, icône, étoile, sceau et Clac, dans l'ordre de la page.
  for (const svg of all(".cert-paper svg")) {
    if (svg.classList.contains("cert-guilloche")) continue;
    if (svg.parentElement?.closest("svg")) continue;
    await drawSvg(svg as SVGSVGElement);
  }
  drawPlainBox(one(".cert-level"));

  // Textes, mot par mot, à leur place exacte.
  const walker = document.createTreeWalker(paper, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const parent = node.parentElement;
    const text = node.textContent ?? "";
    if (!parent || parent.closest("svg") || text.trim() === "") continue;
    const style = getComputedStyle(parent);
    ctx.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    ctx.fillStyle = style.color;
    const spacing =
      style.letterSpacing === "normal" ? 0 : px(style.letterSpacing);
    const upper = style.textTransform === "uppercase";
    const angle = rotationOf(
      getComputedStyle(parent.closest(".cert-hand") ?? parent).transform,
    );

    for (const match of text.matchAll(/\S+/g)) {
      range.setStart(node, match.index);
      range.setEnd(node, match.index + match[0].length);
      const rect = range.getClientRects()[0];
      if (!rect) continue;
      const box = toBox(rect);
      const word = upper ? match[0].toLocaleUpperCase("fr") : match[0];
      const metrics = ctx.measureText(word);
      const ascent = metrics.fontBoundingBoxAscent;
      const descent = metrics.fontBoundingBoxDescent;

      ctx.save();
      if (angle !== 0) {
        // Signature penchée : dessinée autour de son centre.
        ctx.translate(box.x + box.w / 2, box.y + box.h / 2);
        ctx.rotate(angle);
        ctx.textAlign = "center";
        ctx.fillText(word, 0, (ascent - descent) / 2);
      } else {
        const baseline = box.y + (box.h - ascent - descent) / 2 + ascent;
        if (spacing === 0) {
          ctx.fillText(word, box.x, baseline);
        } else {
          let x = box.x;
          for (const char of word) {
            ctx.fillText(char, x, baseline);
            x += ctx.measureText(char).width + spacing;
          }
        }
      }
      ctx.restore();
    }
  }

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("Image du certificat impossible à créer"));
    }, "image/png");
  });
}
