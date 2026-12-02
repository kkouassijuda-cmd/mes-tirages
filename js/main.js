/**
 * Point d'entrée de l'application : branche chaque section puis affiche la page.
 */

import { initParticipants } from './ui/participants.js';
import { initPdfImport } from './ui/pdf-import.js';
import { initExclusions } from './ui/exclusions.js';
import { initDrawSection } from './ui/draw-section.js';
import { initReveal } from './ui/reveal.js';
import { initPinDialog } from './ui/pin-dialog.js';
import { initShare } from './ui/share.js';
import { render } from './ui/render.js';

initPinDialog();
initParticipants();
initPdfImport();
initExclusions();
initDrawSection();
initReveal();
initShare();
render();
