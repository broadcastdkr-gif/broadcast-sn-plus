/**
 * Templates de grilles Ramadan
 * Génération automatique de programmes réalistes
 */
import { RamadanTemplateType } from './types.js';
import type { RamadanTemplate } from './types.js';
/**
 * Template SEMaine normale (Lundi-Jeudi)
 */
export declare function getWeekTemplate(): RamadanTemplate;
/**
 * Template VENDREDI (jour spécial)
 */
export declare function getFridayTemplate(): RamadanTemplate;
/**
 * Template WEEK-END (Samedi-Dimanche)
 */
export declare function getWeekendTemplate(): RamadanTemplate;
/**
 * Template COMMERCIAL (sponsorisé)
 */
export declare function getCommercialTemplate(): RamadanTemplate;
/**
 * Template FALLBACK / URGENCE (minimal)
 */
export declare function getFallbackTemplate(): RamadanTemplate;
/**
 * Template DIASPORA (Grille Internationale Diaspora Europe/USA)
 */
export declare function getDiasporaTemplate(): RamadanTemplate;
/**
 * Récupère un template par type
 */
export declare function getTemplate(type: RamadanTemplateType): RamadanTemplate;
/**
 * Liste tous les templates disponibles
 */
export declare function getAllTemplates(): RamadanTemplate[];
//# sourceMappingURL=templates.d.ts.map