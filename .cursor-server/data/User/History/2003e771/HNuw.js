import { DAYS } from "../config.js";
import { formatDuration } from "./time.js";
import { deriveTypeColor, deriveCategoryColor, rgbArrayToCss } from "./colorPalette.js";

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
 * 📄 Export PDF professionnel (Broadcast SN+)
 * DESIGN: Style TV broadcast pro, lisible, adapté impression et envoi
 */
export async function exportWeekToPdf(programs = []) {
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

  // === FOOTER ===
  // DESIGN: Footer fin et discret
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

  // === SAVE ===
  doc.save(`grille-hebdomadaire-${new Date().toISOString().slice(0,10)}.pdf`);
}

/**
 * 📄 Export PDF journalier professionnel (Broadcast SN+)
 */
export async function exportDayToPdf(programs = [], day = "Lundi") {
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
  doc.setFillColor(242, 183, 5); // accent gold
  doc.rect(0, 0, doc.internal.pageSize.width, 70, "F");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(20);
  doc.setTextColor(0, 0, 0);
  doc.text(`📺 Broadcast SN+ — Grille du ${day}`, 40, 45);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(11);
  doc.setTextColor(60, 60, 60);
  doc.text(`Exporté le ${new Date().toLocaleString("fr-FR")}`, 40, 85);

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
    // Afficher un message dans le PDF
    doc.setFont("helvetica", "normal");
    doc.setFontSize(12);
    doc.setTextColor(100);
    doc.text(`Aucun programme programmé pour le ${day}`, 40, 120);
    doc.text(`Total programmes disponibles: ${programs.length}`, 40, 140);
    
    // Footer
    const footerY = doc.internal.pageSize.height - 30;
    doc.line(40, footerY - 10, doc.internal.pageSize.width - 40, footerY - 10);
    doc.setFont("helvetica", "italic");
    doc.setFontSize(9);
    doc.setTextColor(100);
    doc.text("© Broadcast SN+ — Généré automatiquement depuis la grille partagée", 40, footerY);
    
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

    // Statut opérationnel avec couleur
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

    return [
      `${row.start} – ${row.end}`,
      row.title,
      {
        content: row.category,
        styles: { textColor: [catColor[0], catColor[1], catColor[2]] },
      },
      {
        content: row.type,
        styles: { textColor: [typeColor[0], typeColor[1], typeColor[2]] },
      },
      formatDuration(row.duration),
      {
        content: statusLabel,
        styles: { textColor: [statusColor[0], statusColor[1], statusColor[2]] },
      },
    ];
  });

  autoTable(doc, {
    head: [["Horaire", "Programme", "Catégorie", "Type", "Durée", "Statut"]],
    body,
    startY: 100,
    styles: {
      fontSize: 10,
      cellPadding: 7,
      lineColor: [230, 230, 230],
      textColor: [33, 37, 41],
      halign: "left",
      valign: "middle",
    },
    headStyles: {
      fillColor: [14, 165, 233], // bleu broadcast
      textColor: 255,
      fontStyle: "bold",
      fontSize: 11,
    },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    margin: { top: 90, bottom: 80 },
    didDrawPage: (data) => {
      const pageNumber = doc.internal.getNumberOfPages();
      const str = `Page ${pageNumber}`;
      doc.setFontSize(9);
      doc.setTextColor(120);
      doc.text(str, data.settings.margin.left, doc.internal.pageSize.height - 10);
    },
  });

  // === STATISTIQUES DU JOUR ===
  let statsY = doc.lastAutoTable.finalY + 25;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor(40);
  doc.text("Statistiques du jour :", 40, statsY);

  const totalDuration = rows.reduce((sum, r) => sum + r.duration, 0);
  const totalPrograms = rows.length;
  const programsByStatus = rows.reduce((acc, r) => {
    acc[r.opStatus] = (acc[r.opStatus] || 0) + 1;
    return acc;
  }, {});

  statsY += 15;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.text(`Total programmes : ${totalPrograms}`, 50, statsY);
  statsY += 14;
  doc.text(`Durée totale : ${formatDuration(totalDuration)}`, 50, statsY);
  statsY += 14;
  doc.text(`Temps libre : ${formatDuration(24 * 60 - totalDuration)}`, 50, statsY);

  // === LÉGENDE ===
  let legendY = statsY + 25;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text("Légende :", 40, legendY);

  const legends = [
    ["Direct", deriveTypeColor("Direct")],
    ["PAD", deriveTypeColor("PAD")],
    ["Rediffusion", deriveTypeColor("Rediffusion")],
    ["Replay", deriveTypeColor("Replay")],
    ["Spécial", deriveTypeColor("Spécial")],
  ];

  legendY += 12;
  legends.forEach(([label, color]) => {
    doc.setFillColor(...color);
    doc.circle(45, legendY, 4, "F");
    doc.setFont("helvetica", "normal");
    doc.setTextColor(40);
    doc.text(label, 60, legendY + 2);
    legendY += 16;
  });

  // === FOOTER ===
  const footerY = doc.internal.pageSize.height - 30;
  doc.setDrawColor(230);
  doc.line(40, footerY - 10, doc.internal.pageSize.width - 40, footerY - 10);
  doc.setFont("helvetica", "italic");
  doc.setFontSize(9);
  doc.setTextColor(100);
  doc.text("© Broadcast SN+ — Généré automatiquement depuis la grille partagée", 40, footerY);

  // === SAVE ===
  const dateStr = new Date().toISOString().slice(0, 10);
  const daySlug = day.toLowerCase().replace(/é/g, "e");
  doc.save(`grille-${daySlug}-${dateStr}.pdf`);
}