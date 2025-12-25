import { DAYS } from "../config.js";
import { formatDuration } from "./time.js";
import { deriveTypeColor, deriveCategoryColor, rgbArrayToCss } from "./colorPalette.js";

/**
 * Types de modes d'export PDF
 */
export type ExportMode = "STANDARD" | "REGIE" | "DIRECTION";

/**
 * Version de l'application pour le footer
 */
const APP_VERSION = "v4.1";
const APP_NAME = "GrilleTV Pro";
const APP_BRAND = "Broadcast SN+";

/**
 * 🧩 Étend les programmes sur les jours concernés
 */
function expandPrograms(programs = []) {
  const rows = [];
  for (const program of programs) {
    const days = Array.isArray(program.days) ? program.days : [];
    const duration =
      Number.isFinite(program.duration) && program.duration > 0
        ? program.duration
        : 0;
    for (const day of days.length ? days : ["—"]) {
      rows.push({
        day,
        start: program.start || "00:00",
        end: program.end || "00:00",
        title: program.title || "Sans titre",
        category: program.category || "Autre",
        type: program.typeDiffusion || "Autre",
        duration,
      });
    }
  }
  return rows.sort((a, b) => {
    const dayIndexA = DAYS.indexOf(a.day);
    const dayIndexB = DAYS.indexOf(b.day);
    if (dayIndexA !== dayIndexB) return dayIndexA - dayIndexB;
    return a.start.localeCompare(b.start);
  });
}

/**
 * Génère le footer standardisé pour tous les PDFs
 */
function addStandardFooter(doc, exportMode = "STANDARD") {
  const footerY = doc.internal.pageSize.height - 20;
  doc.setDrawColor(220, 220, 220);
  doc.line(40, footerY - 5, doc.internal.pageSize.width - 40, footerY - 5);
  
  const now = new Date();
  const exportDate = now.toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
  const exportTime = now.toLocaleTimeString("fr-FR", {
    hour: "2-digit",
    minute: "2-digit",
  });
  
  const footerText = `${APP_NAME} ${APP_VERSION} | ${APP_BRAND} | Export ${exportDate} ${exportTime} | Mode: ${exportMode}`;
  
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(120, 120, 120);
  doc.text(footerText, 40, footerY + 5);
}

/**
 * Ajoute un watermark au document
 * Note: jsPDF ne supporte pas directement l'opacité, on utilise une couleur grise
 */
function addWatermark(doc, text, opacity = 0.1) {
  const pageCount = doc.internal.getNumberOfPages();
  // Convertir l'opacité en couleur grise (0-255)
  const grayValue = Math.round(255 * (1 - opacity));
  
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setTextColor(grayValue, grayValue, grayValue);
    doc.setFontSize(60);
    doc.setFont("helvetica", "bold");
    const textWidth = doc.getTextWidth(text);
    const x = (doc.internal.pageSize.width - textWidth) / 2;
    const y = doc.internal.pageSize.height / 2;
    // jsPDF ne supporte pas l'angle directement, on utilise une transformation manuelle
    // Pour simplifier, on affiche le texte horizontalement centré
    doc.text(text, x, y);
  }
}

/**
 * 📄 Export PDF professionnel (Broadcast SN+)
 * DESIGN: Style TV broadcast pro, lisible, adapté impression et envoi
 * 
 * @param programs Liste des programmes
 * @param exportMode Mode d'export : "STANDARD" | "REGIE" | "DIRECTION"
 */
export async function exportWeekToPdf(programs = [], exportMode = "STANDARD") {
  const [{ default: jsPDF }, autoTableModule] = await Promise.all([
    import("jspdf"),
    import("jspdf-autotable"),
  ]);
  const autoTable = autoTableModule.default || autoTableModule;
  const doc = new jsPDF({
    orientation: "landscape",
    unit: "pt",
  });

  // === HEADER ===
  // DESIGN: Bandeau sobre, pas trop haut
  doc.setFillColor(245, 245, 245); // gris très clair
  doc.rect(0, 0, doc.internal.pageSize.width, 50, "F");
  
  // DESIGN: Titre clair, hiérarchie visuelle forte
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.setTextColor(20, 20, 20);
  doc.text("Grille des Programmes — Broadcast SN+", 40, 32);

  // DESIGN: Sous-titre discret
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(100, 100, 100);
  const exportDate = new Date().toLocaleDateString("fr-FR", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
  doc.text(`Semaine — Exporté le ${exportDate}`, 40, 48);

  // === TABLEAU ===
  const rows = expandPrograms(programs);
  const body = rows.map((row) => {
    const typeColor = deriveTypeColor(row.type);
    const catColor = deriveCategoryColor(row.category);

    // DESIGN: Horaire en gras léger pour lisibilité
    return [
      row.day,
      {
        content: `${row.start} – ${row.end}`,
        styles: { fontStyle: "bold", fontSize: 9 },
      },
      row.title, // DESIGN: Titre = élément principal visuel
      {
        content: row.category,
        styles: { 
          textColor: [catColor[0], catColor[1], catColor[2]],
          fontSize: 9,
        },
      },
      {
        content: row.type,
        styles: { 
          textColor: [typeColor[0], typeColor[1], typeColor[2]],
          fontSize: 9,
        },
      },
      formatDuration(row.duration),
    ];
  });

  autoTable(doc, {
    head: [["Jour", "Horaire", "Programme", "Catégorie", "Type", "Durée"]],
    body,
    startY: 65,
    styles: {
      // DESIGN: Typographie claire, tailles recommandées
      fontSize: 9,
      font: "helvetica",
      cellPadding: { top: 8, right: 6, bottom: 8, left: 6 },
      lineColor: [220, 220, 220], // lignes discrètes
      textColor: [40, 40, 40],
      halign: "left",
      valign: "middle",
    },
    headStyles: {
      // DESIGN: En-tête discret, pas de couleur agressive
      fillColor: [60, 60, 60], // gris foncé sobre
      textColor: 255,
      fontStyle: "bold",
      fontSize: 10,
      font: "helvetica",
    },
    // DESIGN: Lignes alternées gris très clair
    alternateRowStyles: { fillColor: [250, 250, 250] },
    margin: { top: 60, bottom: 60 },
    // DESIGN: Colonnes bien alignées, largeurs optimisées
    columnStyles: {
      0: { cellWidth: 80 }, // Jour
      1: { cellWidth: 90, halign: "center" }, // Horaire
      2: { cellWidth: "auto" }, // Programme (plus large)
      3: { cellWidth: 90 }, // Catégorie
      4: { cellWidth: 90 }, // Type
      5: { cellWidth: 70, halign: "center" }, // Durée
    },
    didDrawPage: (data) => {
      // DESIGN: Pagination discrète en bas de page
      const pageNumber = data.pageNumber;
      const totalPages = doc.internal.getNumberOfPages();
      const str = `Page ${pageNumber} / ${totalPages}`;
      doc.setFontSize(8);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(150, 150, 150);
      doc.text(
        str,
        doc.internal.pageSize.width - data.settings.margin.right - 50,
        doc.internal.pageSize.height - 15
      );
    },
  });

  // === LÉGENDE ===
  // DESIGN: Placée en fin de document, simple, pastilles petites
  let legendY = doc.lastAutoTable.finalY + 25;
  
  // Vérifier si on a besoin d'une nouvelle page
  if (legendY > doc.internal.pageSize.height - 80) {
    doc.addPage();
    legendY = 40;
  }

  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(40, 40, 40);
  doc.text("Légende", 40, legendY);

  const legends = [
    ["Direct", deriveTypeColor("Direct")],
    ["PAD", deriveTypeColor("PAD")],
    ["Rediffusion", deriveTypeColor("Rediffusion")],
    ["Replay", deriveTypeColor("Replay")],
    ["Spécial", deriveTypeColor("Spécial")],
  ];

  legendY += 10;
  let xPos = 40;
  legends.forEach(([label, color], index) => {
    // DESIGN: Pastilles petites + texte, disposition horizontale compacte
    doc.setFillColor(...color);
    doc.circle(xPos, legendY, 3, "F");
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(60, 60, 60);
    doc.text(label, xPos + 8, legendY + 2);
    
    // Disposition horizontale avec espacement
    xPos += 60;
    if (xPos > doc.internal.pageSize.width - 100 && index < legends.length - 1) {
      xPos = 40;
      legendY += 15;
    }
  });

  // === WATERMARK ===
  if (exportMode === "REGIE") {
    addWatermark(doc, "NE PAS DIFFUSER", 0.15);
  } else if (exportMode === "DIRECTION") {
    addWatermark(doc, "DOCUMENT INTERNE", 0.1);
  }

  // === FOOTER ===
  addStandardFooter(doc, exportMode);

  // === SAVE ===
  const modeSuffix = exportMode !== "STANDARD" ? `-${exportMode.toLowerCase()}` : "";
  doc.save(`grille-hebdomadaire${modeSuffix}-${new Date().toISOString().slice(0,10)}.pdf`);
}

/**
 * 📄 Export PDF journalier professionnel (Broadcast SN+)
 * DESIGN: Style TV broadcast pro, lisible, adapté impression et envoi
 * 
 * @param programs Liste des programmes
 * @param day Jour de la semaine
 * @param exportMode Mode d'export : "STANDARD" | "REGIE" | "DIRECTION"
 */
export async function exportDayToPdf(programs = [], day = "Lundi", exportMode = "STANDARD") {
  const [{ default: jsPDF }, autoTableModule] = await Promise.all([
    import("jspdf"),
    import("jspdf-autotable"),
  ]);
  const autoTable = autoTableModule.default || autoTableModule;
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "pt",
  });

  // === HEADER ===
  // DESIGN: Bandeau sobre, pas trop haut
  doc.setFillColor(245, 245, 245); // gris très clair
  doc.rect(0, 0, doc.internal.pageSize.width, 50, "F");
  
  // DESIGN: Titre clair, hiérarchie visuelle forte
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.setTextColor(20, 20, 20);
  doc.text("Grille des Programmes — Broadcast SN+", 40, 32);

  // DESIGN: Sous-titre discret avec jour et date
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(100, 100, 100);
  const exportDate = new Date().toLocaleDateString("fr-FR", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
  doc.text(`${day} — Exporté le ${exportDate}`, 40, 48);

  // === FILTRER LES PROGRAMMES DU JOUR ===
  const dayPrograms = programs.filter((p) => {
    const days = Array.isArray(p.days) ? p.days : [];
    // Normaliser les noms de jours pour la comparaison
    const normalizedDay = day.trim();
    return days.some(d => d.trim() === normalizedDay);
  });

  // Vérifier si des programmes ont été trouvés
  if (dayPrograms.length === 0) {
    console.warn(`Aucun programme trouvé pour le jour: ${day}`);
    // DESIGN: Message discret si aucun programme
    doc.setFont("helvetica", "normal");
    doc.setFontSize(11);
    doc.setTextColor(120, 120, 120);
    doc.text(`Aucun programme programmé pour le ${day}`, 40, 100);
    doc.setFontSize(9);
    doc.text(`Total programmes disponibles: ${programs.length}`, 40, 115);
    
    // Footer
    const footerY = doc.internal.pageSize.height - 20;
    doc.setDrawColor(220, 220, 220);
    doc.line(40, footerY - 5, doc.internal.pageSize.width - 40, footerY - 5);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(120, 120, 120);
    doc.text(
      "Document généré automatiquement — Broadcast SN+",
      40,
      footerY + 5
    );
    
    const dateStr = new Date().toISOString().slice(0, 10);
    const daySlug = day.toLowerCase().replace(/é/g, "e");
    doc.save(`grille-${daySlug}-${dateStr}.pdf`);
    return;
  }

  // === TABLEAU ===
  const rows = dayPrograms
    .map((program) => {
      const duration =
        Number.isFinite(program.duration) && program.duration > 0
          ? program.duration
          : 0;
      return {
        start: program.start || "00:00",
        end: program.end || "00:00",
        title: program.title || "Sans titre",
        category: program.category || "Autre",
        type: program.typeDiffusion || "Autre",
        duration,
        opStatus: program.opStatus || "PLANNED",
      };
    })
    .sort((a, b) => a.start.localeCompare(b.start));

  const body = rows.map((row) => {
    const typeColor = deriveTypeColor(row.type);
    const catColor = deriveCategoryColor(row.category);

    // Statut opérationnel avec couleur (conservé pour logique métier)
    const statusColors = {
      PLANNED: [148, 163, 184], // slate
      CONFIRMED: [59, 130, 246], // blue
      IN_PRODUCTION: [245, 158, 11], // amber
      READY: [16, 185, 129], // green
      ON_AIR: [239, 68, 68], // red
      DONE: [107, 114, 128], // gray
      CANCELED: [220, 38, 38], // red dark
    };

    const statusLabels = {
      PLANNED: "Planifié",
      CONFIRMED: "Confirmé",
      IN_PRODUCTION: "En prod",
      READY: "Prêt",
      ON_AIR: "ON AIR",
      DONE: "Terminé",
      CANCELED: "Annulé",
    };

    const statusColor = statusColors[row.opStatus] || [148, 163, 184];
    const statusLabel = statusLabels[row.opStatus] || row.opStatus;

    // DESIGN: Horaire en gras léger, titre principal visuel
    return [
      {
        content: `${row.start} – ${row.end}`,
        styles: { fontStyle: "bold", fontSize: 9 },
      },
      row.title, // DESIGN: Titre = élément principal visuel
      {
        content: row.category,
        styles: { 
          textColor: [catColor[0], catColor[1], catColor[2]],
          fontSize: 9,
        },
      },
      {
        content: row.type,
        styles: { 
          textColor: [typeColor[0], typeColor[1], typeColor[2]],
          fontSize: 9,
        },
      },
      formatDuration(row.duration),
      {
        content: statusLabel,
        styles: { 
          textColor: [statusColor[0], statusColor[1], statusColor[2]],
          fontSize: 9,
        },
      },
    ];
  });

  autoTable(doc, {
    head: [["Horaire", "Programme", "Catégorie", "Type", "Durée", "Statut"]],
    body,
    startY: 65,
    styles: {
      // DESIGN: Typographie claire, tailles recommandées
      fontSize: 9,
      font: "helvetica",
      cellPadding: { top: 8, right: 6, bottom: 8, left: 6 },
      lineColor: [220, 220, 220], // lignes discrètes
      textColor: [40, 40, 40],
      halign: "left",
      valign: "middle",
    },
    headStyles: {
      // DESIGN: En-tête discret, pas de couleur agressive
      fillColor: [60, 60, 60], // gris foncé sobre
      textColor: 255,
      fontStyle: "bold",
      fontSize: 10,
      font: "helvetica",
    },
    // DESIGN: Lignes alternées gris très clair
    alternateRowStyles: { fillColor: [250, 250, 250] },
    margin: { top: 60, bottom: 60 },
    // DESIGN: Colonnes bien alignées, largeurs optimisées
    columnStyles: {
      0: { cellWidth: 90, halign: "center" }, // Horaire
      1: { cellWidth: "auto" }, // Programme (plus large)
      2: { cellWidth: 80 }, // Catégorie
      3: { cellWidth: 80 }, // Type
      4: { cellWidth: 70, halign: "center" }, // Durée
      5: { cellWidth: 80 }, // Statut
    },
    didDrawPage: (data) => {
      // DESIGN: Pagination discrète en bas de page
      const pageNumber = data.pageNumber;
      const totalPages = doc.internal.getNumberOfPages();
      const str = `Page ${pageNumber} / ${totalPages}`;
      doc.setFontSize(8);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(150, 150, 150);
      doc.text(
        str,
        doc.internal.pageSize.width - data.settings.margin.right - 50,
        doc.internal.pageSize.height - 15
      );
    },
  });

  // === STATISTIQUES DU JOUR ===
  // Mode REGIE : pas de statistiques (focus sur horaire + titre uniquement)
  // Mode DIRECTION : statistiques complètes
  // Mode STANDARD : statistiques basiques
  if (exportMode !== "REGIE") {
    let statsY = doc.lastAutoTable.finalY + 20;
    
    // Vérifier si on a besoin d'une nouvelle page
    if (statsY > doc.internal.pageSize.height - 100) {
      doc.addPage();
      statsY = 40;
    }

    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(40, 40, 40);
    doc.text("Statistiques", 40, statsY);

    const totalDuration = rows.reduce((sum, r) => sum + r.duration, 0);
    const totalPrograms = rows.length;
    const directCount = rows.filter(r => r.type === "Direct" || r.type === "LIVE").length;
    const replayCount = rows.filter(r => r.type === "Rediffusion" || r.type === "REPLAY").length;
    const onAirCount = rows.filter(r => r.opStatus === "ON_AIR" || r.opStatus === "AIRED").length;

    statsY += 12;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(80, 80, 80);
    doc.text(`Total programmes : ${totalPrograms}`, 50, statsY);
    statsY += 12;
    doc.text(`Durée totale : ${formatDuration(totalDuration)}`, 50, statsY);
    statsY += 12;
    doc.text(`Temps libre : ${formatDuration(24 * 60 - totalDuration)}`, 50, statsY);
    
    // Statistiques avancées pour mode DIRECTION
    if (exportMode === "DIRECTION") {
      statsY += 12;
      doc.text(`Directs : ${directCount}`, 50, statsY);
      statsY += 12;
      doc.text(`Rediffusions : ${replayCount}`, 50, statsY);
      statsY += 12;
      doc.text(`Programmes ON AIR : ${onAirCount}`, 50, statsY);
    }
  }

  // === LÉGENDE ===
  // DESIGN: Placée en fin de document, simple, pastilles petites
  let legendY = statsY + 20;
  
  // Vérifier si on a besoin d'une nouvelle page
  if (legendY > doc.internal.pageSize.height - 80) {
    doc.addPage();
    legendY = 40;
  }

  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(40, 40, 40);
  doc.text("Légende", 40, legendY);

  const legends = [
    ["Direct", deriveTypeColor("Direct")],
    ["PAD", deriveTypeColor("PAD")],
    ["Rediffusion", deriveTypeColor("Rediffusion")],
    ["Replay", deriveTypeColor("Replay")],
    ["Spécial", deriveTypeColor("Spécial")],
  ];

  legendY += 10;
  let xPos = 40;
  legends.forEach(([label, color], index) => {
    // DESIGN: Pastilles petites + texte, disposition horizontale compacte
    doc.setFillColor(...color);
    doc.circle(xPos, legendY, 3, "F");
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(60, 60, 60);
    doc.text(label, xPos + 8, legendY + 2);
    
    // Disposition horizontale avec espacement
    xPos += 60;
    if (xPos > doc.internal.pageSize.width - 100 && index < legends.length - 1) {
      xPos = 40;
      legendY += 15;
    }
  });

  // === WATERMARK ===
  if (exportMode === "REGIE") {
    addWatermark(doc, "NE PAS DIFFUSER", 0.15);
  } else if (exportMode === "DIRECTION") {
    addWatermark(doc, "DOCUMENT INTERNE", 0.1);
  }

  // === FOOTER ===
  addStandardFooter(doc, exportMode);

  // === SAVE ===
  const dateStr = new Date().toISOString().slice(0, 10);
  const daySlug = day.toLowerCase().replace(/é/g, "e");
  const modeSuffix = exportMode !== "STANDARD" ? `-${exportMode.toLowerCase()}` : "";
  doc.save(`grille-${daySlug}${modeSuffix}-${dateStr}.pdf`);
}

/**
 * 📺 Export PDF "RÉGIE ON AIR" — Version opérationnelle pour régie antenne
 * DESIGN: Priorité absolue au temps, mise en évidence ON AIR et DIRECT
 * Usage: Régisseur antenne, Chef d'antenne, Diffusion temps réel
 * 
 * @deprecated Utiliser exportDayToPdf avec exportMode="REGIE" à la place
 */
export async function exportDayToPdfRegieOnAir(programs = [], day = "Lundi") {
  return exportDayToPdf(programs, day, "REGIE");
}
  const [{ default: jsPDF }, autoTableModule] = await Promise.all([
    import("jspdf"),
    import("jspdf-autotable"),
  ]);
  const autoTable = autoTableModule.default || autoTableModule;
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "pt",
  });

  // === HEADER ===
  // DESIGN RÉGIE: Header compact mais visible
  doc.setFillColor(240, 240, 240); // gris très clair
  doc.rect(0, 0, doc.internal.pageSize.width, 45, "F");
  
  // DESIGN RÉGIE: Titre court et direct
  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.setTextColor(20, 20, 20);
  doc.text("RÉGIE ON AIR — Broadcast SN+", 40, 30);

  // DESIGN RÉGIE: Sous-titre avec jour et heure actuelle
  doc.setFont("helvetica", "normal");
  doc.setFontSize(11);
  doc.setTextColor(80, 80, 80);
  const exportDate = new Date().toLocaleDateString("fr-FR", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
  const currentTime = new Date().toLocaleTimeString("fr-FR", {
    hour: "2-digit",
    minute: "2-digit",
  });
  doc.text(`${day} — ${exportDate} — Généré à ${currentTime}`, 40, 45);

  // === FILTRER LES PROGRAMMES DU JOUR ===
  const dayPrograms = programs.filter((p) => {
    const days = Array.isArray(p.days) ? p.days : [];
    const normalizedDay = day.trim();
    return days.some(d => d.trim() === normalizedDay);
  });

  // Vérifier si des programmes ont été trouvés
  if (dayPrograms.length === 0) {
    console.warn(`Aucun programme trouvé pour le jour: ${day}`);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(12);
    doc.setTextColor(120, 120, 120);
    doc.text(`Aucun programme programmé pour le ${day}`, 40, 100);
    
    const footerY = doc.internal.pageSize.height - 20;
    doc.setDrawColor(220, 220, 220);
    doc.line(40, footerY - 5, doc.internal.pageSize.width - 40, footerY - 5);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(120, 120, 120);
    doc.text(
      "Document généré automatiquement — Broadcast SN+ — RÉGIE ON AIR",
      40,
      footerY + 5
    );
    
    const dateStr = new Date().toISOString().slice(0, 10);
    const daySlug = day.toLowerCase().replace(/é/g, "e");
    doc.save(`regie-onair-${daySlug}-${dateStr}.pdf`);
    return;
  }

  // === TABLEAU ===
  const rows = dayPrograms
    .map((program) => {
      const duration =
        Number.isFinite(program.duration) && program.duration > 0
          ? program.duration
          : 0;
      return {
        start: program.start || "00:00",
        end: program.end || "00:00",
        title: program.title || "Sans titre",
        category: program.category || "Autre",
        type: program.typeDiffusion || "Autre",
        duration,
        opStatus: program.opStatus || "PLANNED",
      };
    })
    .sort((a, b) => a.start.localeCompare(b.start));

  const body = rows.map((row) => {
    const typeColor = deriveTypeColor(row.type);
    const catColor = deriveCategoryColor(row.category);

    // DESIGN RÉGIE: Détection ON AIR et DIRECT
    const isOnAir = row.opStatus === "ON_AIR";
    const isDirect = row.type === "Direct";
    const isCritical = isOnAir || isDirect; // Priorité visuelle

    // Statut opérationnel avec couleur (conservé pour logique métier)
    const statusColors = {
      PLANNED: [148, 163, 184],
      CONFIRMED: [59, 130, 246],
      IN_PRODUCTION: [245, 158, 11],
      READY: [16, 185, 129],
      ON_AIR: [239, 68, 68],
      DONE: [107, 114, 128],
      CANCELED: [220, 38, 38],
    };

    const statusLabels = {
      PLANNED: "Planifié",
      CONFIRMED: "Confirmé",
      IN_PRODUCTION: "En prod",
      READY: "Prêt",
      ON_AIR: "ON AIR",
      DONE: "Terminé",
      CANCELED: "Annulé",
    };

    const statusColor = statusColors[row.opStatus] || [148, 163, 184];
    const statusLabel = statusLabels[row.opStatus] || row.opStatus;

    // DESIGN RÉGIE: Horaire PRIORITÉ ABSOLUE — large, gras fort, taille augmentée
    const timeContent = {
      content: `${row.start} - ${row.end}`, // Tiret simple pour lisibilité
      styles: { 
        fontStyle: "bold", 
        fontSize: 11, // Plus grand que standard (9)
        textColor: isCritical ? [200, 0, 0] : [20, 20, 20], // Rouge si critique
      },
    };

    // DESIGN RÉGIE: Titre avec mise en évidence si ON AIR ou DIRECT
    const titleContent = {
      content: row.title,
      styles: {
        fontStyle: isCritical ? "bold" : "normal",
        fontSize: isCritical ? 10 : 9, // Légèrement plus grand si critique
        textColor: isCritical ? [40, 40, 40] : [50, 50, 50],
      },
    };

    // DESIGN RÉGIE: Fond de ligne pour ON AIR et DIRECT
    let rowFillColor = false;
    if (isOnAir && isDirect) {
      // Les deux : fond orange très léger (priorité maximale)
      rowFillColor = [255, 245, 235];
    } else if (isOnAir) {
      // ON AIR uniquement : fond rouge très léger
      rowFillColor = [255, 240, 240];
    } else if (isDirect) {
      // DIRECT uniquement : fond jaune très léger
      rowFillColor = [255, 252, 240];
    }

    // DESIGN RÉGIE: Appliquer le fond de ligne à toutes les cellules de la ligne
    const baseRowStyle = rowFillColor ? { fillColor: rowFillColor } : {};

    return [
      {
        ...timeContent,
        styles: { ...timeContent.styles, ...baseRowStyle },
      },
      {
        ...titleContent,
        styles: { ...titleContent.styles, ...baseRowStyle },
      },
      {
        content: row.category,
        styles: { 
          textColor: [catColor[0], catColor[1], catColor[2]],
          fontSize: 9,
          fontStyle: isCritical ? "bold" : "normal",
          ...baseRowStyle,
        },
      },
      {
        content: row.type,
        styles: { 
          textColor: [typeColor[0], typeColor[1], typeColor[2]],
          fontSize: isDirect ? 10 : 9, // Direct légèrement plus grand
          fontStyle: isDirect ? "bold" : "normal", // Direct en gras
          ...baseRowStyle,
        },
      },
      {
        content: formatDuration(row.duration),
        styles: {
          fontSize: 9,
          halign: "right",
          ...baseRowStyle,
        },
      },
      {
        content: statusLabel,
        styles: { 
          textColor: [statusColor[0], statusColor[1], statusColor[2]],
          fontSize: isOnAir ? 10 : 9, // ON AIR plus grand
          fontStyle: isOnAir ? "bold" : "normal", // ON AIR en gras
          ...baseRowStyle,
        },
      },
    ];
  });

  autoTable(doc, {
    head: [["Horaire", "Programme", "Catégorie", "Type", "Durée", "Statut"]],
    body,
    startY: 60,
    styles: {
      // DESIGN RÉGIE: Police plus grande pour lecture à distance
      fontSize: 10, // Augmenté de 9 à 10
      font: "helvetica",
      cellPadding: { top: 10, right: 8, bottom: 10, left: 8 }, // Plus d'espace
      lineColor: [200, 200, 200], // Lignes un peu plus visibles
      textColor: [40, 40, 40],
      halign: "left",
      valign: "middle",
    },
    headStyles: {
      // DESIGN RÉGIE: En-tête plus visible
      fillColor: [40, 40, 40], // Plus foncé pour contraste
      textColor: 255,
      fontStyle: "bold",
      fontSize: 11, // Plus grand
      font: "helvetica",
    },
    // DESIGN RÉGIE: Lignes alternées plus contrastées
    alternateRowStyles: { fillColor: [248, 248, 248] },
    margin: { top: 55, bottom: 50 },
    // DESIGN RÉGIE: Colonnes optimisées — HORAIRE PRIORITÉ ABSOLUE
    columnStyles: {
      0: { 
        cellWidth: 120, // HORAIRE PLUS LARGE (90 → 120)
        halign: "center",
        fontStyle: "bold", // Gras fort
        fontSize: 11, // Plus grand
      },
      1: { cellWidth: "auto" }, // Programme
      2: { cellWidth: 85 }, // Catégorie
      3: { cellWidth: 90 }, // Type
      4: { cellWidth: 75, halign: "right" }, // Durée
      5: { cellWidth: 90 }, // Statut
    },
    // DESIGN RÉGIE: Mise en évidence des lignes ON AIR / DIRECT via alternateRowStyles personnalisé
    // Note: autoTable applique alternateRowStyles automatiquement, mais on peut aussi
    // utiliser didParseCell pour personnaliser par ligne (voir implémentation dans body.map)
    didDrawPage: (data) => {
      // DESIGN RÉGIE: Pagination visible mais discrète
      const pageNumber = data.pageNumber;
      const totalPages = doc.internal.getNumberOfPages();
      const str = `Page ${pageNumber} / ${totalPages}`;
      doc.setFontSize(9);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(120, 120, 120);
      doc.text(
        str,
        doc.internal.pageSize.width - data.settings.margin.right - 50,
        doc.internal.pageSize.height - 12
      );
    },
  });

  // === LÉGENDE RÉGIE ===
  // DESIGN RÉGIE: Légende compacte en fin de document
  let legendY = doc.lastAutoTable.finalY + 20;
  
  if (legendY > doc.internal.pageSize.height - 70) {
    doc.addPage();
    legendY = 40;
  }

  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(40, 40, 40);
  doc.text("Légende", 40, legendY);

  const legends = [
    ["Direct", deriveTypeColor("Direct")],
    ["PAD", deriveTypeColor("PAD")],
    ["Rediffusion", deriveTypeColor("Rediffusion")],
    ["Replay", deriveTypeColor("Replay")],
    ["Spécial", deriveTypeColor("Spécial")],
  ];

  legendY += 10;
  let xPos = 40;
  legends.forEach(([label, color], index) => {
    doc.setFillColor(...color);
    doc.circle(xPos, legendY, 3, "F");
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(60, 60, 60);
    doc.text(label, xPos + 8, legendY + 2);
    
    xPos += 65;
    if (xPos > doc.internal.pageSize.width - 100 && index < legends.length - 1) {
      xPos = 40;
      legendY += 15;
    }
  });

  // DESIGN RÉGIE: Note spéciale pour ON AIR et DIRECT
  legendY += 20;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(200, 0, 0);
  doc.text("⚠ Priorité visuelle: ON AIR et DIRECT en surbrillance", 40, legendY);

  // === FOOTER ===
  const footerY = doc.internal.pageSize.height - 20;
  doc.setDrawColor(220, 220, 220);
  doc.line(40, footerY - 5, doc.internal.pageSize.width - 40, footerY - 5);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(120, 120, 120);
  doc.text(
    "Document généré automatiquement — Broadcast SN+ — RÉGIE ON AIR",
    40,
    footerY + 5
  );

  // === SAVE ===
  const dateStr = new Date().toISOString().slice(0, 10);
  const daySlug = day.toLowerCase().replace(/é/g, "e");
  doc.save(`regie-onair-${daySlug}-${dateStr}.pdf`);
}