/**
 * Store V3 avec Prisma - Remplacement de store-v3.js
 *
 * Utilise PostgreSQL comme source de vérité via Prisma
 * Compatible avec l'API existante
 */
export declare function getGrids(): Promise<({
    creator: {
        id: string;
        email: string;
        displayName: string | null;
    };
} & {
    name: string;
    id: string;
    type: import(".prisma/client").$Enums.GridType;
    startDate: Date;
    endDate: Date;
    status: import(".prisma/client").$Enums.GridStatus;
    publishedAt: Date | null;
    archivedAt: Date | null;
    createdBy: string;
    createdAt: Date;
    updatedAt: Date;
})[]>;
export declare function getGrid(id: string): Promise<({
    creator: {
        id: string;
        email: string;
        displayName: string | null;
    };
} & {
    name: string;
    id: string;
    type: import(".prisma/client").$Enums.GridType;
    startDate: Date;
    endDate: Date;
    status: import(".prisma/client").$Enums.GridStatus;
    publishedAt: Date | null;
    archivedAt: Date | null;
    createdBy: string;
    createdAt: Date;
    updatedAt: Date;
}) | null>;
export declare function setGrids(list: any[]): Promise<void>;
export declare function saveGrid(grid: any): Promise<{
    name: string;
    id: string;
    type: import(".prisma/client").$Enums.GridType;
    startDate: Date;
    endDate: Date;
    status: import(".prisma/client").$Enums.GridStatus;
    publishedAt: Date | null;
    archivedAt: Date | null;
    createdBy: string;
    createdAt: Date;
    updatedAt: Date;
}>;
export declare function deleteGrid(id: string): Promise<{
    name: string;
    id: string;
    type: import(".prisma/client").$Enums.GridType;
    startDate: Date;
    endDate: Date;
    status: import(".prisma/client").$Enums.GridStatus;
    publishedAt: Date | null;
    archivedAt: Date | null;
    createdBy: string;
    createdAt: Date;
    updatedAt: Date;
}>;
export declare function getPrograms(gridId?: string | null): Promise<({
    creator: {
        id: string;
        email: string;
        displayName: string | null;
    };
} & {
    id: string;
    type: import(".prisma/client").$Enums.ProgramType;
    createdBy: string;
    createdAt: Date;
    updatedAt: Date;
    gridId: string;
    title: string;
    category: string | null;
    startTime: string;
    endTime: string;
    durationMin: number;
    days: number[];
    description: string | null;
    opStatus: import(".prisma/client").$Enums.OpStatus;
})[]>;
export declare function getProgram(id: string): Promise<({
    creator: {
        id: string;
        email: string;
        displayName: string | null;
    };
} & {
    id: string;
    type: import(".prisma/client").$Enums.ProgramType;
    createdBy: string;
    createdAt: Date;
    updatedAt: Date;
    gridId: string;
    title: string;
    category: string | null;
    startTime: string;
    endTime: string;
    durationMin: number;
    days: number[];
    description: string | null;
    opStatus: import(".prisma/client").$Enums.OpStatus;
}) | null>;
export declare function setPrograms(list: any[]): Promise<void>;
export declare function saveProgram(program: any): Promise<{
    id: string;
    type: import(".prisma/client").$Enums.ProgramType;
    createdBy: string;
    createdAt: Date;
    updatedAt: Date;
    gridId: string;
    title: string;
    category: string | null;
    startTime: string;
    endTime: string;
    durationMin: number;
    days: number[];
    description: string | null;
    opStatus: import(".prisma/client").$Enums.OpStatus;
}>;
export declare function deleteProgram(id: string): Promise<{
    id: string;
    type: import(".prisma/client").$Enums.ProgramType;
    createdBy: string;
    createdAt: Date;
    updatedAt: Date;
    gridId: string;
    title: string;
    category: string | null;
    startTime: string;
    endTime: string;
    durationMin: number;
    days: number[];
    description: string | null;
    opStatus: import(".prisma/client").$Enums.OpStatus;
}>;
export declare function getIncidents(gridId?: string | null): Promise<{
    id: string;
    createdAt: Date;
    gridId: string;
    title: string;
    description: string | null;
    programId: string | null;
    severity: string | null;
}[]>;
export declare function saveIncident(incident: any): Promise<{
    id: string;
    createdAt: Date;
    gridId: string;
    title: string;
    description: string | null;
    programId: string | null;
    severity: string | null;
}>;
export declare function deleteIncident(id: string): Promise<{
    id: string;
    createdAt: Date;
    gridId: string;
    title: string;
    description: string | null;
    programId: string | null;
    severity: string | null;
}>;
export declare function getDeviations(gridId?: string | null): Promise<{
    id: string;
    type: string | null;
    createdAt: Date;
    gridId: string;
    description: string | null;
    programId: string | null;
}[]>;
export declare function saveDeviation(deviation: any): Promise<{
    id: string;
    type: string | null;
    createdAt: Date;
    gridId: string;
    description: string | null;
    programId: string | null;
}>;
export declare function getAdLogs(gridId?: string | null): Promise<{
    id: string;
    createdAt: Date;
    gridId: string;
    title: string | null;
    durationMin: number | null;
    programId: string | null;
}[]>;
export declare function saveAdLog(adLog: any): Promise<{
    id: string;
    createdAt: Date;
    gridId: string;
    title: string | null;
    durationMin: number | null;
    programId: string | null;
}>;
export declare function getShiftLogs(gridId?: string | null): Promise<{
    id: string;
    createdAt: Date;
    gridId: string;
    content: string | null;
}[]>;
export declare function saveShiftLog(shiftLog: any): Promise<{
    id: string;
    createdAt: Date;
    gridId: string;
    content: string | null;
}>;
export declare function getNotificationRules(): Promise<any>;
export declare function saveNotificationRule(rule: any): Promise<any>;
export declare function deleteNotificationRule(id: string): Promise<any>;
export declare function getUsers(): Promise<{
    id: string;
    createdAt: Date;
    updatedAt: Date;
    email: string;
    displayName: string | null;
    role: import(".prisma/client").$Enums.Role;
    passwordHash: string | null;
    isActive: boolean;
}[]>;
export declare function getUserByEmail(email: string): Promise<{
    id: string;
    createdAt: Date;
    updatedAt: Date;
    email: string;
    displayName: string | null;
    role: import(".prisma/client").$Enums.Role;
    passwordHash: string | null;
    isActive: boolean;
} | null>;
export declare function saveUser(user: any): Promise<{
    id: string;
    createdAt: Date;
    updatedAt: Date;
    email: string;
    displayName: string | null;
    role: import(".prisma/client").$Enums.Role;
    passwordHash: string | null;
    isActive: boolean;
}>;
//# sourceMappingURL=store-v3-prisma.d.ts.map