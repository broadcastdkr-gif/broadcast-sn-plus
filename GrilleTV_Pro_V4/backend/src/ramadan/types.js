/**
 * Types pour le système de templates Ramadan
 */
import { ProgramType, OpStatus } from '@prisma/client';
/**
 * Types de templates Ramadan disponibles
 */
export var RamadanTemplateType;
(function (RamadanTemplateType) {
    RamadanTemplateType["WEEK"] = "WEEK";
    RamadanTemplateType["FRIDAY"] = "FRIDAY";
    RamadanTemplateType["WEEKEND"] = "WEEKEND";
    RamadanTemplateType["COMMERCIAL"] = "COMMERCIAL";
    RamadanTemplateType["FALLBACK"] = "FALLBACK";
    RamadanTemplateType["DIASPORA"] = "DIASPORA";
})(RamadanTemplateType || (RamadanTemplateType = {}));
//# sourceMappingURL=types.js.map