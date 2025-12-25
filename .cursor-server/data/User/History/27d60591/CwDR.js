#!/usr/bin/env node

/**
 * GaLSEN24 TV - Générateur de Programmation Automatique
 * 
 * Ce script génère les playlists ErsatzTV à partir de la grille de programmes
 * et des fichiers vidéo disponibles dans /ersatztv/media
 */

const path = require('path');
const fs = require('fs');
const {
  readJSON,
  writeJSON,
  getDuration,
  matchVideosByTag,
  convertTimeToMinutes,
  minutesToTime,
  buildPlaylistStructure,
  scanVideoFiles,
  selectVideosForDuration
} = require('./utils');

// Configuration
const SCHEDULE_FILE = path.join(__dirname, 'galsen24tv_schedule.json');
const MEDIA_DIR = path.join(__dirname, '..', 'ersatztv', 'media');
const OUTPUT_DIR = path.join(__dirname, 'output');
const BLOCKS_DIR = path.join(OUTPUT_DIR, 'blocks');

// Mapping des tags pour chaque programme
const PROGRAM_TAGS = {
  'morning': ['morning', 'réveil', 'matin', 'breakfast'],
  'news_loop': ['news', 'info', 'actualité', 'journal', 'flash'],
  'talk_societe': ['talk', 'société', 'débat', 'discussion', 'parlons'],
  'journal_midi': ['journal', 'midi', 'news', 'info'],
  'docs': ['doc', 'documentaire', 'reportage'],
  'urban24': ['urban', 'musique', 'culture', 'music', 'culturel'],
  'diaspora': ['diaspora', 'immigration', 'expat'],
  'sport': ['sport', 'football', 'basket', 'athlétisme'],
  'flash': ['flash', 'actu', 'news', 'info', 'bref'],
  'grand_journal': ['journal', 'grand', 'soir', 'news'],
  'magazine': ['magazine', 'mag', 'soir', 'émission'],
  'galsen_show': ['show', 'divertissement', 'galsen', 'fun', 'comédie'],
  'night_replay': [] // Tous les contenus pour les rediffusions
};

/**
 * Crée les dossiers de sortie nécessaires
 */
function ensureOutputDirs() {
  [OUTPUT_DIR, BLOCKS_DIR].forEach(dir => {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
      console.log(`📁 Dossier créé: ${dir}`);
    }
  });
}

/**
 * Charge la grille de programmes
 */
function loadSchedule() {
  console.log(`\n📋 Chargement de la grille: ${SCHEDULE_FILE}`);
  const schedule = readJSON(SCHEDULE_FILE);
  
  console.log(`   ✅ ${schedule.channels.length} chaîne(s) chargée(s)`);
  console.log(`   ✅ ${schedule.templates.programs.length} programmes définis`);
  console.log(`   ✅ ${schedule.schedule.length} créneaux programmés`);
  
  return schedule;
}

/**
 * Scanne les fichiers vidéo disponibles
 */
function loadVideoFiles() {
  console.log(`\n🎬 Scan des fichiers vidéo: ${MEDIA_DIR}`);
  const videoFiles = scanVideoFiles(MEDIA_DIR);
  
  console.log(`   ✅ ${videoFiles.length} fichier(s) vidéo trouvé(s)`);
  
  if (videoFiles.length === 0) {
    console.warn(`   ⚠️  Aucun fichier vidéo trouvé dans ${MEDIA_DIR}`);
    console.warn(`   💡 Ajoutez vos vidéos dans ce répertoire`);
  }
  
  return videoFiles;
}

/**
 * Construit un bloc de programme pour ErsatzTV
 */
function buildProgramBlock(programId, programTemplate, videoFiles, schedule) {
  const tags = PROGRAM_TAGS[programId] || [];
  const targetDuration = programTemplate.duration * 60; // Convertir en secondes
  
  console.log(`\n   📺 ${programTemplate.title} (${programTemplate.duration} min)`);
  console.log(`      Tags recherchés: ${tags.length > 0 ? tags.join(', ') : 'tous'}`);
  
  // Sélectionner les vidéos
  const selectedVideos = selectVideosForDuration(
    videoFiles,
    targetDuration,
    tags.length > 0 ? tags[0] : null
  );
  
  if (selectedVideos.length === 0) {
    console.warn(`      ⚠️  Aucune vidéo sélectionnée, création d'un bloc vide`);
    return {
      name: programTemplate.title,
      items: []
    };
  }
  
  const totalDuration = selectedVideos.reduce((sum, v) => sum + v.duration, 0);
  const durationMinutes = Math.round(totalDuration / 60);
  
  console.log(`      ✅ ${selectedVideos.length} vidéo(s) sélectionnée(s) (${durationMinutes} min)`);
  selectedVideos.forEach((v, i) => {
    const name = path.basename(v.file);
    const dur = Math.round(v.duration / 60);
    console.log(`         ${i + 1}. ${name} (${dur} min)`);
  });
  
  // Construire la structure ErsatzTV
  const block = {
    name: programTemplate.title,
    items: buildPlaylistStructure(selectedVideos)
  };
  
  return block;
}

/**
 * Génère tous les blocs de programmes
 */
function generateBlocks(schedule, videoFiles) {
  console.log(`\n🔨 Génération des blocs de programmes...`);
  
  const blocks = {};
  const templates = schedule.templates.programs;
  
  for (const template of templates) {
    const block = buildProgramBlock(template.id, template, videoFiles, schedule);
    blocks[template.id] = block;
    
    // Sauvegarder le bloc individuel
    const blockFile = path.join(BLOCKS_DIR, `${template.id}.json`);
    writeJSON(blockFile, block);
  }
  
  console.log(`\n   ✅ ${Object.keys(blocks).length} bloc(s) généré(s)`);
  
  return blocks;
}

/**
 * Construit la playlist complète de la journée
 */
function buildDailyPlaylist(schedule, blocks) {
  console.log(`\n📅 Construction de la playlist quotidienne...`);
  
  const dailyItems = [];
  let currentTime = 0; // Minutes depuis minuit
  
  for (const slot of schedule.schedule) {
    const slotTime = convertTimeToMinutes(slot.time);
    const programId = slot.program;
    const programTemplate = schedule.templates.programs.find(p => p.id === programId);
    
    if (!programTemplate) {
      console.warn(`   ⚠️  Programme "${programId}" non trouvé dans les templates`);
      continue;
    }
    
    if (!blocks[programId] || blocks[programId].items.length === 0) {
      console.warn(`   ⚠️  Bloc "${programId}" vide, ignoré`);
      continue;
    }
    
    // Ajouter un gap si nécessaire
    if (slotTime > currentTime) {
      const gapMinutes = slotTime - currentTime;
      console.log(`   ⏱️  Gap de ${gapMinutes} minutes jusqu'à ${slot.time}`);
      // TODO: Ajouter un filler (test pattern, logo, etc.)
    }
    
    // Ajouter les items du bloc
    const blockItems = blocks[programId].items.map(item => ({
      ...item,
      startTime: minutesToTime(slotTime),
      program: programTemplate.title
    }));
    
    dailyItems.push(...blockItems);
    currentTime = slotTime + programTemplate.duration;
    
    console.log(`   ✅ ${slot.time} - ${programTemplate.title} (${programTemplate.duration} min)`);
  }
  
  // Calculer la durée totale
  const totalDuration = dailyItems.reduce((sum, item) => {
    return sum + (item.duration || 0);
  }, 0);
  
  const totalHours = Math.floor(totalDuration / 3600);
  const totalMinutes = Math.floor((totalDuration % 3600) / 60);
  
  console.log(`\n   ✅ Playlist complète: ${dailyItems.length} items, ${totalHours}h${totalMinutes}min`);
  
  return {
    channel: schedule.channels[0],
    date: new Date().toISOString().split('T')[0],
    totalDuration: totalDuration,
    items: dailyItems
  };
}

/**
 * Fonction principale
 */
function main() {
  console.log(`
╔══════════════════════════════════════════════════════════╗
║   GaLSEN24 TV - Générateur de Programmation             ║
╚══════════════════════════════════════════════════════════╝
  `);
  
  try {
    // Initialisation
    ensureOutputDirs();
    
    // Chargement des données
    const schedule = loadSchedule();
    const videoFiles = loadVideoFiles();
    
    if (videoFiles.length === 0) {
      console.error(`\n❌ Aucun fichier vidéo disponible. Ajoutez des vidéos dans ${MEDIA_DIR}`);
      process.exit(1);
    }
    
    // Génération des blocs
    const blocks = generateBlocks(schedule, videoFiles);
    
    // Construction de la playlist quotidienne
    const dailyPlaylist = buildDailyPlaylist(schedule, blocks);
    
    // Sauvegarde de la playlist finale
    const finalPlaylistFile = path.join(OUTPUT_DIR, 'final_playlist.json');
    writeJSON(finalPlaylistFile, dailyPlaylist);
    
    // Génération d'un résumé
    const summary = {
      generatedAt: new Date().toISOString(),
      channel: schedule.channels[0].name,
      totalPrograms: schedule.schedule.length,
      totalBlocks: Object.keys(blocks).length,
      totalVideos: dailyPlaylist.items.length,
      totalDuration: {
        seconds: dailyPlaylist.totalDuration,
        minutes: Math.floor(dailyPlaylist.totalDuration / 60),
        hours: Math.floor(dailyPlaylist.totalDuration / 3600)
      },
      blocks: Object.keys(blocks).map(id => ({
        id,
        name: blocks[id].name,
        videoCount: blocks[id].items.length
      }))
    };
    
    const summaryFile = path.join(OUTPUT_DIR, 'summary.json');
    writeJSON(summaryFile, summary);
    
    console.log(`
╔══════════════════════════════════════════════════════════╗
║   ✅ Génération terminée avec succès !                   ║
╚══════════════════════════════════════════════════════════╝

📁 Fichiers générés:
   • ${finalPlaylistFile}
   • ${summaryFile}
   • ${BLOCKS_DIR}/*.json (${Object.keys(blocks).length} blocs)

📊 Résumé:
   • Chaîne: ${summary.channel}
   • Programmes: ${summary.totalPrograms}
   • Vidéos: ${summary.totalVideos}
   • Durée totale: ${summary.totalDuration.hours}h${summary.totalDuration.minutes % 60}min

💡 Prochaines étapes:
   1. Vérifiez les fichiers générés dans ${OUTPUT_DIR}
   2. Importez les blocs dans ErsatzTV
   3. Configurez la grille horaire dans ErsatzTV
   4. Lancez le playout !
    `);
    
  } catch (error) {
    console.error(`\n❌ Erreur fatale:`, error);
    process.exit(1);
  }
}

// Exécution
if (require.main === module) {
  main();
}

module.exports = { main };

