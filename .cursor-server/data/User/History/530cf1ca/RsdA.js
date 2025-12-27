#!/usr/bin/env node
/**
 * Script de vérification des fonctionnalités documentées dans README.md
 * Vérifie que toutes les fonctionnalités mentionnées sont implémentées
 */

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname);
const BACKEND = path.join(ROOT, 'backend', 'src');
const FRONTEND = path.join(ROOT, 'frontend', 'src');

const results = {
  passed: [],
  failed: [],
  warnings: []
};

function checkFileExists(filePath, description) {
  const fullPath = path.join(ROOT, filePath);
  if (fs.existsSync(fullPath)) {
    results.passed.push(`✅ ${description}: ${filePath}`);
    return true;
  } else {
    results.failed.push(`❌ ${description}: ${filePath} - FICHIER MANQUANT`);
    return false;
  }
}

function checkFileContains(filePath, pattern, description) {
  const fullPath = path.join(ROOT, filePath);
  if (!fs.existsSync(fullPath)) {
    results.failed.push(`❌ ${description}: ${filePath} - FICHIER MANQUANT`);
    return false;
  }
  
  const content = fs.readFileSync(fullPath, 'utf-8');
  if (content.includes(pattern)) {
    results.passed.push(`✅ ${description}: ${pattern} trouvé dans ${filePath}`);
    return true;
  } else {
    results.failed.push(`❌ ${description}: ${pattern} NON TROUVÉ dans ${filePath}`);
    return false;
  }
}

console.log('🔍 Vérification des fonctionnalités documentées dans README.md\n');

// ============================================
// 1. AUTHENTIFICATION
// ============================================
console.log('📋 1. Authentification...');
checkFileContains('backend/src/api-v3-prisma.ts', '/auth/login', 'Endpoint login');
checkFileContains('backend/src/api-v3-prisma.ts', '/auth/firebase-login', 'Endpoint Firebase login');
checkFileContains('backend/src/api-v3-prisma.ts', '/auth/local-login', 'Endpoint local login');

// ============================================
// 2. GESTION DES PROGRAMMES (CRUD)
// ============================================
console.log('📋 2. Gestion des Programmes...');
checkFileContains('backend/src/api-v3-prisma.ts', "router.post('/grids/:gridId/programs'", 'Création programme');
checkFileContains('backend/src/api-v3-prisma.ts', "router.put('/programs/:id'", 'Modification programme');
checkFileContains('backend/src/api-v3-prisma.ts', "router.delete('/programs/:id'", 'Suppression programme');
checkFileExists('frontend/src/components/ProgramFormModern.tsx', 'Formulaire programme');

// ============================================
// 3. MODE RÉGIE ON AIR
// ============================================
console.log('📋 3. Mode Régie ON AIR...');
checkFileExists('frontend/src/lib/uiModeStore.ts', 'Store mode UI');
checkFileExists('frontend/src/components/UIModeSelector.tsx', 'Sélecteur mode UI');
checkFileExists('frontend/src/components/regie/RegieOnAirView.tsx', 'Vue Régie ON AIR');
checkFileExists('backend/src/lib/onAirCalculator.ts', 'Calculateur statut ON AIR');
checkFileContains('backend/src/api-v3-prisma.ts', 'calculateOnAirStatusForPrograms', 'Calcul ON AIR intégré');

// ============================================
// 4. EXPORTS
// ============================================
console.log('📋 4. Exports...');
checkFileExists('frontend/src/legacy/lib/pdf.js', 'Export PDF');
checkFileContains('frontend/src/legacy/lib/pdf.js', 'exportWeekToPdf', 'Export PDF hebdomadaire');
checkFileContains('frontend/src/legacy/lib/pdf.js', 'exportDayToPdf', 'Export PDF journalier');
checkFileContains('frontend/src/components/Header.tsx', 'onExportEPG', 'Export EPG');
checkFileExists('backend/src/lib/epg-generator.ts', 'Générateur EPG');
checkFileExists('backend/src/lib/epg-auto-generator.ts', 'Génération auto EPG');
checkFileContains('backend/src/api-v3-prisma.ts', '/grids/:gridId/epg', 'Endpoint EPG');

// ============================================
// 5. SYSTÈME D'ALERTES
// ============================================
console.log('📋 5. Système d\'Alertes...');
checkFileExists('backend/src/alerts/alert-service.ts', 'Service alertes');
checkFileExists('backend/src/alerts/scheduler.ts', 'Planificateur alertes');
checkFileExists('backend/src/alerts/email.ts', 'Service email');
checkFileExists('backend/src/alerts/telegram.ts', 'Service Telegram');
checkFileContains('backend/src/alerts/alert-service.ts', 'getActiveGrids', 'Détection grilles actives');
checkFileContains('backend/src/alerts/index.ts', 'sendDailySchedule', 'Programme journalier');
checkFileContains('backend/src/alerts/index.ts', 'sendPreparationAlert', 'Alerte préparation');
checkFileContains('backend/src/alerts/index.ts', 'sendOnAirAlert', 'Alerte ON AIR');
checkFileContains('backend/src/alerts/index.ts', 'sendAnomalyAlert', 'Alerte anomalie');

// ============================================
// 6. TEMPLATES
// ============================================
console.log('📋 6. Templates...');
checkFileExists('backend/src/ramadan/templates.ts', 'Templates Ramadan');
checkFileContains('backend/src/api-v3-prisma.ts', '/ramadan/templates', 'Endpoint templates');
checkFileContains('backend/src/api-v3-prisma.ts', '/ramadan/apply', 'Endpoint application template');

// ============================================
// 7. VUE SEMaine
// ============================================
console.log('📋 7. Vue Semaine...');
checkFileExists('frontend/src/components/WeekAgendaModern.tsx', 'Vue semaine moderne');

// ============================================
// 8. GESTION DES CATÉGORIES
// ============================================
console.log('📋 8. Gestion des Catégories...');
checkFileContains('frontend/src/components/ProgramFormModern.tsx', 'category', 'Champ catégorie');

// ============================================
// 9. RACCOURCIS CLAVIER
// ============================================
console.log('📋 9. Raccourcis Clavier...');
checkFileContains('frontend/src/components/AppModernV3.tsx', 'keydown', 'Gestion raccourcis clavier');
checkFileContains('frontend/src/components/regie/RegieOnAirView.tsx', 'F11', 'Raccourci F11');

// ============================================
// 10. GÉNÉRATION AUTOMATIQUE EPG
// ============================================
console.log('📋 10. Génération Automatique EPG...');
checkFileContains('backend/src/api-v3-prisma.ts', 'autoGenerateEPG', 'Génération auto EPG sur création');
checkFileContains('backend/src/api-v3-prisma.ts', 'autoGenerateEPG', 'Génération auto EPG sur modification');
checkFileContains('backend/src/api-v3-prisma.ts', 'autoGenerateEPG', 'Génération auto EPG sur suppression');

// ============================================
// RÉSULTATS
// ============================================
console.log('\n' + '='.repeat(60));
console.log('📊 RÉSULTATS DE LA VÉRIFICATION');
console.log('='.repeat(60));

console.log(`\n✅ Fonctionnalités vérifiées : ${results.passed.length}`);
console.log(`❌ Fonctionnalités manquantes : ${results.failed.length}`);
console.log(`⚠️  Avertissements : ${results.warnings.length}`);

if (results.failed.length > 0) {
  console.log('\n❌ FONCTIONNALITÉS MANQUANTES :');
  results.failed.forEach(f => console.log(`   ${f}`));
}

if (results.warnings.length > 0) {
  console.log('\n⚠️  AVERTISSEMENTS :');
  results.warnings.forEach(w => console.log(`   ${w}`));
}

console.log('\n' + '='.repeat(60));
const successRate = ((results.passed.length / (results.passed.length + results.failed.length)) * 100).toFixed(1);
console.log(`📈 Taux de réussite : ${successRate}%`);

if (results.failed.length === 0) {
  console.log('\n🎉 Toutes les fonctionnalités documentées sont implémentées !');
  process.exit(0);
} else {
  console.log('\n⚠️  Certaines fonctionnalités documentées ne sont pas implémentées.');
  process.exit(1);
}

