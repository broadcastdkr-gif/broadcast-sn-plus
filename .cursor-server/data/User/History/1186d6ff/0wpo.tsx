/**
 * Composant pour afficher l'état de synchronisation Firebase
 */

import React from 'react'
import { useCloudSync } from '../hooks/useCloudSync'
import { Cloud, CloudOff, AlertCircle, CheckCircle2 } from 'lucide-react'

const CloudSyncIndicator: React.FC = () => {
  const { status, reason, lastSync } = useCloudSync()

  const getStatusConfig = () => {
    switch (status) {
      case 'enabled':
        return {
          icon: CheckCircle2,
          color: 'text-green-500',
          bgColor: 'bg-green-500/10',
          label: 'Synchronisé',
          tooltip: lastSync
            ? `Synchronisation temps réel Firebase active\nDernière sync: ${new Date(lastSync).toLocaleTimeString()}\n\nLa grille est synchronisée en temps réel avec les autres utilisateurs.`
            : 'Synchronisation temps réel Firebase active\n\nLa grille est synchronisée en temps réel avec les autres utilisateurs.',
        }
      case 'disabled':
        return {
          icon: CloudOff,
          color: 'text-gray-500',
          bgColor: 'bg-gray-500/10',
          label: 'Cloud Sync désactivé',
          tooltip: 'Firebase n\'est pas configuré\n\nLa grille reste entièrement fonctionnelle. PostgreSQL est la source de vérité principale. La synchronisation temps réel est désactivée.',
        }
      case 'unauthenticated':
        return {
          icon: CloudOff,
          color: 'text-yellow-500',
          bgColor: 'bg-yellow-500/10',
          label: 'Non connecté',
          tooltip: 'Connectez-vous pour activer la synchronisation temps réel\n\nLa grille fonctionne normalement, mais la synchronisation temps réel Firebase nécessite une authentification.',
        }
      case 'error':
        return {
          icon: AlertCircle,
          color: 'text-red-500',
          bgColor: 'bg-red-500/10',
          label: 'Erreur de sync',
          tooltip: reason 
            ? `Erreur de synchronisation Firebase: ${reason}\n\nLa grille reste fonctionnelle. Vérifiez la console pour plus de détails.`
            : 'Erreur de synchronisation Firebase\n\nLa grille reste fonctionnelle. Vérifiez la console pour plus de détails.',
        }
      default:
        return {
          icon: Cloud,
          color: 'text-gray-400',
          bgColor: 'bg-gray-400/10',
          label: 'État inconnu',
          tooltip: 'État de synchronisation inconnu\n\nLa grille fonctionne normalement.',
        }
    }
  }

  const config = getStatusConfig()
  const Icon = config.icon

  return (
    <div
      className={`flex items-center gap-2 px-3 py-1.5 rounded-lg ${config.bgColor} ${config.color} text-sm`}
      title={config.tooltip}
    >
      <Icon className="w-4 h-4" />
      <span className="hidden sm:inline">{config.label}</span>
    </div>
  )
}

export default CloudSyncIndicator

