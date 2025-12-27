/**
 * Types pour le système de templates Ramadan
 */
import { ProgramType, OpStatus } from '@prisma/client';
/**
 * Types de templates Ramadan disponibles
 */
export declare enum RamadanTemplateType {
    WEEK = "WEEK",// Semaine normale
    FRIDAY = "FRIDAY",// Vendredi (jour spécial)
    WEEKEND = "WEEKEND",// Week-end (Samedi-Dimanche)
    COMMERCIAL = "COMMERCIAL",// Template commercial/sponsorisé
    FALLBACK = "FALLBACK",// Template de secours/urgence
    DIASPORA = "DIASPORA"
}
/**
 * Flags métier pour les programmes Ramadan
 */
export interface RamadanFlags {
    isRamadan: boolean;
    isCritical: boolean;
    isEvent: boolean;
    isCommercial: boolean;
    fallbackContent?: string;
}
/**
 * Programme Ramadan à générer
 */
export interface RamadanProgram {
    title: string;
    category?: string;
    type: ProgramType;
    startTime: string;
    endTime: string;
    durationMin: number;
    days: number[];
    description?: string;
    opStatus: OpStatus;
    flags: RamadanFlags;
}
/**
 * Configuration d'un template Ramadan
 */
export interface RamadanTemplate {
    id: string;
    name: string;
    type: RamadanTemplateType;
    description: string;
    programs: RamadanProgram[];
    metadata?: {
        version: string;
        createdAt: Date;
        updatedAt: Date;
    };
}
/**
 * Options pour appliquer un template
 */
export interface ApplyTemplateOptions {
    gridId: string;
    templateType: RamadanTemplateType;
    startDate: Date;
    endDate: Date;
    userId: string;
    overwriteExisting?: boolean;
}
/**
 * Résultat de l'application d'un template
 */
export interface ApplyTemplateResult {
    success: boolean;
    programsCreated: number;
    programsSkipped: number;
    errors: string[];
    templateId: string;
    templateName: string;
}
//# sourceMappingURL=types.d.ts.map