/**
 * QR codes : dessin à l'écran (SVG) et image à envoyer ou imprimer (PNG).
 * Le calcul du QR code est fait par vendor/qrcode/qrcode.js (variable globale `qrcode`),
 * hébergé avec le site : rien n'est envoyé à un service extérieur.
 */

const SVG_NS = 'http://www.w3.org/2000/svg';
const QUIET_ZONE = 4; // marge blanche obligatoire autour d'un QR code (en modules)

function encode(text) {
  const qr = globalThis.qrcode(0, 'M'); // taille automatique, correction d'erreur moyenne
  qr.addData(text);
  qr.make();
  return qr;
}

/** Crée un élément <svg> contenant le QR code (net à toutes les tailles). */
export function qrSvg(text, label) {
  const qr = encode(text);
  const count = qr.getModuleCount();
  const size = count + QUIET_ZONE * 2;

  let path = '';
  for (let row = 0; row < count; row++) {
    for (let col = 0; col < count; col++) {
      if (qr.isDark(row, col)) path += `M${col + QUIET_ZONE} ${row + QUIET_ZONE}h1v1h-1z`;
    }
  }

  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', `0 0 ${size} ${size}`);
  svg.setAttribute('shape-rendering', 'crispEdges');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', label);

  const background = document.createElementNS(SVG_NS, 'rect');
  background.setAttribute('width', size);
  background.setAttribute('height', size);
  background.setAttribute('fill', '#ffffff');

  const modules = document.createElementNS(SVG_NS, 'path');
  modules.setAttribute('d', path);
  modules.setAttribute('fill', '#2b2420');

  svg.append(background, modules);
  return svg;
}

/** Coupe un texte en lignes qui tiennent dans `maxWidth` (le lien n'a pas d'espaces). */
function wrapChars(ctx, text, maxWidth) {
  const lines = [];
  let line = '';
  for (const char of text) {
    if (line && ctx.measureText(line + char).width > maxWidth) {
      lines.push(line);
      line = '';
    }
    line += char;
  }
  if (line) lines.push(line);
  return lines;
}

/**
 * Image PNG : « Pour Awa », le QR code, puis le lien écrit en dessous.
 * @returns {Promise<Blob>}
 */
export async function qrCardPng({ title, url }) {
  try {
    await Promise.all([document.fonts.load('48px Gloock'), document.fonts.load('22px Karla')]);
  } catch {
    // Polices indisponibles : le navigateur utilise les polices de secours.
  }

  const width = 640;
  const pad = 48;
  const qrSize = width - pad * 2;
  const qr = encode(url);
  const count = qr.getModuleCount();
  const cell = qrSize / (count + QUIET_ZONE * 2);

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  ctx.font = '17px ui-monospace, Consolas, monospace';
  const linkLines = wrapChars(ctx, url, width - pad * 2);

  const qrTop = 150;
  const linkTop = qrTop + qrSize + 70;
  canvas.width = width;
  canvas.height = linkTop + linkLines.length * 24 + pad;

  ctx.fillStyle = '#fbf7ef';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#c23a22';
  ctx.font = '700 22px Karla, system-ui, sans-serif';
  ctx.fillText("CHUT… C'EST UN SECRET", width / 2, 62);
  ctx.fillStyle = '#2b2420';
  ctx.font = '44px Gloock, Georgia, serif';
  ctx.fillText(title, width / 2, 116, width - pad * 2);

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(pad, qrTop, qrSize, qrSize);
  ctx.fillStyle = '#2b2420';
  for (let row = 0; row < count; row++) {
    for (let col = 0; col < count; col++) {
      if (qr.isDark(row, col)) {
        const x = Math.floor(pad + (col + QUIET_ZONE) * cell);
        const y = Math.floor(qrTop + (row + QUIET_ZONE) * cell);
        ctx.fillRect(x, y, Math.ceil(cell + 0.5), Math.ceil(cell + 0.5));
      }
    }
  }

  ctx.fillStyle = '#6e6156';
  ctx.font = '20px Karla, system-ui, sans-serif';
  ctx.fillText('Scanne le code, ou ouvre ce lien :', width / 2, qrTop + qrSize + 40);
  ctx.fillStyle = '#c23a22';
  ctx.font = '17px ui-monospace, Consolas, monospace';
  linkLines.forEach((line, i) => ctx.fillText(line, width / 2, linkTop + i * 24));

  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('PNG impossible'))), 'image/png'));
}
