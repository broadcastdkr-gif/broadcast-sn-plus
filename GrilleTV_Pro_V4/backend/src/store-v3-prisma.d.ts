/**
 * Store V3 avec Prisma - Remplacement de store-v3.js
 *
 * Utilise PostgreSQL comme source de vérité via Prisma
 * Compatible avec l'API existante
 */
export declare function getGrids(): Promise<any>;
export declare function getGrid(id: string): Promise<any>;
export declare function setGrids(list: any[]): Promise<void>;
export declare function saveGrid(grid: any): Promise<any>;
export declare function deleteGrid(id: string): Promise<any>;
export declare function getPrograms(gridId?: string | null): Promise<any>;
export declare function getProgram(id: string): Promise<any>;
export declare function setPrograms(list: any[]): Promise<void>;
export declare function saveProgram(program: any): Promise<any>;
export declare function deleteProgram(id: string): Promise<any>;
export declare function getIncidents(gridId?: string | null): Promise<any>;
export declare function saveIncident(incident: any): Promise<any>;
export declare function deleteIncident(id: string): Promise<any>;
export declare function getDeviations(gridId?: string | null): Promise<any>;
export declare function saveDeviation(deviation: any): Promise<any>;
export declare function getAdLogs(gridId?: string | null): Promise<any>;
export declare function saveAdLog(adLog: any): Promise<any>;
export declare function getShiftLogs(gridId?: string | null): Promise<any>;
export declare function saveShiftLog(shiftLog: any): Promise<any>;
export declare function getNotificationRules(): Promise<any>;
export declare function saveNotificationRule(rule: any): Promise<any>;
export declare function deleteNotificationRule(id: string): Promise<any>;
export declare function getUsers(): Promise<any>;
export declare function getUserByEmail(email: string): Promise<any>;
export declare function saveUser(user: any): Promise<any>;
//# sourceMappingURL=store-v3-prisma.d.ts.map