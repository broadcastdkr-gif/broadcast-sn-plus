/**
 * Calcul automatique du statut ON_AIR pour les programmes
 *
 * Règles métier :
 * - Basé sur startTime, endTime, date courante et fuseau horaire
 * - Calcul côté backend uniquement
 * - Override manuel possible pour ADMIN
 */
import { OpStatus } from '@prisma/client';
export interface ProgramTimeData {
    startTime: string;
    endTime: string;
    days?: number[];
    opStatus?: OpStatus;
}
export declare function mapOpStatusToFrontend(status: OpStatus): string;
export declare function mapOpStatusFromFrontend(status: string): OpStatus;
/**
 * Calcule automatiquement le statut ON_AIR d'un programme
 *
 * @param program Données du programme avec startTime, endTime, days
 * @param timezone Fuseau horaire (défaut: "Africa/Dakar" pour SN+)
 * @param currentDate Date/heure de référence (défaut: maintenant)
 * @returns Le statut calculé (ON_AIR si en cours, sinon conserve le statut existant)
 */
export declare function calculateOnAirStatus(program: ProgramTimeData, timezone?: string, currentDate?: Date): OpStatus;
/**
 * Met à jour automatiquement le statut ON_AIR pour une liste de programmes
 */
export declare function calculateOnAirStatusForPrograms(programs: ProgramTimeData[], timezone?: string, currentDate?: Date): Array<ProgramTimeData & {
    calculatedOpStatus: OpStatus;
}>;
//# sourceMappingURL=onAirCalculator.d.ts.map