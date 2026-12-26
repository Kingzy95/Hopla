// Démarrage de la page du schéma.
import { $ } from '../commun/js/dom.js';
import { logo } from '../commun/js/icones.js';
import { lancerEssai } from './essai.js';
import { ecouter } from './lecture.js';
import { dessinerPlan } from './plan.js';

$('#logo').innerHTML = logo;
dessinerPlan();
ecouter();
$('#essai').onclick = lancerEssai;
