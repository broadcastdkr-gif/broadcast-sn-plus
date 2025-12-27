/**
 * Générateurs de programmes Ramadan réalistes
 */
import { ProgramType } from '@prisma/client';
import type { RamadanProgram } from './types.js';
/**
 * Programme de secours (fallback)
 */
export declare function createFallbackProgram(startTime: string, endTime: string, days: number[]): RamadanProgram;
/**
 * SUHUR (repas avant l'aube)
 */
export declare function createSuhurProgram(startTime: string, endTime: string, days: number[]): RamadanProgram;
/**
 * FAJR (prière de l'aube)
 */
export declare function createFajrProgram(startTime: string, endTime: string, days: number[]): RamadanProgram;
/**
 * TAFSIR (exégèse coranique)
 */
export declare function createTafsirProgram(startTime: string, endTime: string, days: number[]): RamadanProgram;
/**
 * PLATEAU PRÉ-IFTAR
 */
export declare function createPreIftarPlateauProgram(startTime: string, endTime: string, days: number[], isCommercial?: boolean): RamadanProgram;
/**
 * IFTAR EN DIRECT
 */
export declare function createIftarProgram(startTime: string, endTime: string, days: number[]): RamadanProgram;
/**
 * TARAWIH EN DIRECT
 */
export declare function createTarawihProgram(startTime: string, endTime: string, days: number[]): RamadanProgram;
/**
 * XASSIDA / CORAN / INVOCATION
 */
export declare function createXassidaProgram(startTime: string, endTime: string, days: number[]): RamadanProgram;
/**
 * Programme commercial/sponsorisé
 */
export declare function createCommercialProgram(title: string, startTime: string, endTime: string, days: number[], sponsor?: string): RamadanProgram;
/**
 * Programme générique (replay, pad, etc.)
 */
export declare function createGenericProgram(title: string, type: ProgramType, startTime: string, endTime: string, days: number[], category?: string): RamadanProgram;
//# sourceMappingURL=programs.d.ts.map