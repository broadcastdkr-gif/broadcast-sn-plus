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
            ? `Dernière sync: ${new Date(lastSync).toLocaleTimeString()}`
            : 'Synchronisation active',
        }
      case 'disabled':
        return {
          icon: CloudOff,
          color: 'text-gray-500',
          bgColor: 'bg-gray-500/10',
          label: 'Firebase désactivé',
          tooltip: 'Firebase n\'est pas configuré',
        }
      case 'unauthenticated':
        return {
          icon: CloudOff,
          color: 'text-yellow-500',
          bgColor: 'bg-yellow-500/10',
          label: 'Non connecté',
          tooltip: 'Connectez-vous pour synchroniser',
        }
      case 'error':
        return {
          icon: AlertCircle,
          color: 'text-red-500',
          bgColor: 'bg-red-500/10',
          label: 'Erreur de sync',
          tooltip: reason ? `Erreur: ${reason}` : 'Erreur de synchronisation',
        }
      default:
        return {
          icon: Cloud,
          color: 'text-gray-400',
          bgColor: 'bg-gray-400/10',
          label: 'Inconnu',
          tooltip: 'État inconnu',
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

