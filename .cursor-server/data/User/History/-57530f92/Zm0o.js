const fs = require('fs');
const path = require('path');

/**
 * Lit un fichier JSON et retourne l'objet parsé
 * @param {string} filePath - Chemin vers le fichier JSON
 * @returns {Object} - Objet JSON parsé
 */
function readJSON(filePath) {
  try {
    const content = fs.readFileSync(filePath, 'utf8');
    return JSON.parse(content);
  } catch (error) {
    console.error(`❌ Erreur lors de la lecture de ${filePath}:`, error.message);
    throw error;
  }
}

/**
 * Écrit un objet dans un fichier JSON avec formatage
 * @param {string} filePath - Chemin vers le fichier de sortie
 * @param {Object} data - Données à écrire
 * @param {boolean} pretty - Formater le JSON (défaut: true)
 */
function writeJSON(filePath, data, pretty = true) {
  try {
    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    
    const content = pretty 
      ? JSON.stringify(data, null, 2) 
      : JSON.stringify(data);
    
    fs.writeFileSync(filePath, content, 'utf8');
    console.log(`✅ Fichier écrit: ${filePath}`);
  } catch (error) {
    console.error(`❌ Erreur lors de l'écriture de ${filePath}:`, error.message);
    throw error;
  }
}

/**
 * Estime la durée d'une vidéo en secondes
 * Pour l'instant, utilise une estimation basée sur la taille du fichier
 * TODO: Intégrer FFprobe pour obtenir la durée réelle
 * @param {string} filePath - Chemin vers le fichier vidéo
 * @returns {number} - Durée estimée en secondes
 */
function getDuration(filePath) {
  try {
    if (!fs.existsSync(filePath)) {
      return 0;
    }
    
    const stats = fs.statSync(filePath);
    const sizeMB = stats.size / (1024 * 1024);
    
    // Estimation: ~1 MB = 1 seconde pour une vidéo compressée moyenne
    // Ajustez selon vos fichiers réels
    const estimatedSeconds = Math.round(sizeMB * 0.8);
    
    // Minimum 30 secondes, maximum 2 heures
    return Math.max(30, Math.min(estimatedSeconds, 7200));
  } catch (error) {
    console.warn(`⚠️  Impossible d'estimer la durée de ${filePath}:`, error.message);
    return 300; // Durée par défaut: 5 minutes
  }
}

/**
 * Trouve des vidéos correspondant à un tag dans le nom du fichier
 * @param {Array<string>} videoFiles - Liste des chemins de fichiers vidéo
 * @param {string} tag - Tag à rechercher (ex: "journal", "sport", "diaspora")
 * @returns {Array<string>} - Fichiers correspondants
 */
function matchVideosByTag(videoFiles, tag) {
  const tagLower = tag.toLowerCase();
  return videoFiles.filter(file => {
    const fileName = path.basename(file, path.extname(file)).toLowerCase();
    return fileName.includes(tagLower);
  });
}

/**
 * Convertit une heure au format "HH:MM" en minutes depuis minuit
 * @param {string} timeStr - Heure au format "HH:MM"
 * @returns {number} - Minutes depuis minuit
 */
function convertTimeToMinutes(timeStr) {
  const [hours, minutes] = timeStr.split(':').map(Number);
  return hours * 60 + minutes;
}

/**
 * Convertit des minutes depuis minuit en format "HH:MM"
 * @param {number} minutes - Minutes depuis minuit
 * @returns {string} - Heure au format "HH:MM"
 */
function minutesToTime(minutes) {
  const hours = Math.floor(minutes / 60) % 24;
  const mins = minutes % 60;
  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
}

/**
 * Construit la structure de playlist ErsatzTV
 * @param {Array<Object>} items - Liste d'items avec { file, duration }
 * @returns {Array<Object>} - Structure de playlist ErsatzTV
 */
function buildPlaylistStructure(items) {
  return items.map(item => ({
    file: item.file,
    ...(item.duration && { duration: item.duration })
  }));
}

/**
 * Scanne un répertoire récursivement pour trouver tous les fichiers vidéo
 * @param {string} dirPath - Chemin du répertoire à scanner
 * @param {Array<string>} extensions - Extensions de fichiers à rechercher (défaut: .mp4, .mkv, .avi, .mov)
 * @returns {Array<string>} - Liste des fichiers vidéo trouvés
 */
function scanVideoFiles(dirPath, extensions = ['.mp4', '.mkv', '.avi', '.mov', '.m4v']) {
  const videoFiles = [];
  
  if (!fs.existsSync(dirPath)) {
    console.warn(`⚠️  Répertoire non trouvé: ${dirPath}`);
    return videoFiles;
  }
  
  function scanDir(currentPath) {
    try {
      const entries = fs.readdirSync(currentPath, { withFileTypes: true });
      
      for (const entry of entries) {
        const fullPath = path.join(currentPath, entry.name);
        
        if (entry.isDirectory()) {
          scanDir(fullPath);
        } else if (entry.isFile()) {
          const ext = path.extname(entry.name).toLowerCase();
          if (extensions.includes(ext)) {
            videoFiles.push(fullPath);
          }
        }
      }
    } catch (error) {
      console.warn(`⚠️  Erreur lors du scan de ${currentPath}:`, error.message);
    }
  }
  
  scanDir(dirPath);
  return videoFiles;
}

/**
 * Trouve les vidéos les plus adaptées pour remplir une durée cible
 * @param {Array<string>} videoFiles - Liste des fichiers vidéo
 * @param {number} targetDuration - Durée cible en secondes
 * @param {string} tag - Tag optionnel pour filtrer les vidéos
 * @returns {Array<Object>} - Liste des vidéos sélectionnées avec { file, duration }
 */
function selectVideosForDuration(videoFiles, targetDuration, tag = null) {
  let candidates = tag 
    ? matchVideosByTag(videoFiles, tag) 
    : videoFiles;
  
  if (candidates.length === 0) {
    console.warn(`⚠️  Aucune vidéo trouvée pour le tag "${tag}", utilisation de toutes les vidéos`);
    candidates = videoFiles;
  }
  
  // Obtenir les durées de toutes les vidéos candidates
  const videosWithDuration = candidates.map(file => ({
    file,
    duration: getDuration(file)
  })).filter(v => v.duration > 0);
  
  if (videosWithDuration.length === 0) {
    return [];
  }
  
  // Trier par durée (plus proche de la durée cible)
  videosWithDuration.sort((a, b) => {
    const diffA = Math.abs(a.duration - targetDuration);
    const diffB = Math.abs(b.duration - targetDuration);
    return diffA - diffB;
  });
  
  const selected = [];
  let totalDuration = 0;
  
  // Sélectionner les vidéos jusqu'à atteindre la durée cible
  for (const video of videosWithDuration) {
    if (totalDuration + video.duration <= targetDuration * 1.1) { // 10% de marge
      selected.push(video);
      totalDuration += video.duration;
    }
  }
  
  // Si on n'a pas assez de contenu, dupliquer/looper les vidéos
  if (totalDuration < targetDuration * 0.8 && selected.length > 0) {
    const needed = targetDuration - totalDuration;
    let looped = [...selected];
    
    while (totalDuration < targetDuration) {
      for (const video of selected) {
        if (totalDuration >= targetDuration) break;
        looped.push({ ...video });
        totalDuration += video.duration;
      }
    }
    
    return looped;
  }
  
  return selected;
}

module.exports = {
  readJSON,
  writeJSON,
  getDuration,
  matchVideosByTag,
  convertTimeToMinutes,
  minutesToTime,
  buildPlaylistStructure,
  scanVideoFiles,
  selectVideosForDuration
};

