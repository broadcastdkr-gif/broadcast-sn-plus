import { useMutation, useQueryClient, useQuery } from '@tanstack/react-query';
import { streamsApi, Stream, StreamStatus } from '../api/streams';
import toast from 'react-hot-toast';
import { formatDistanceToNow } from 'date-fns';
import { fr } from 'date-fns/locale';
import './StreamCard.css';

interface StreamCardProps {
  stream: Stream;
}

export default function StreamCard({ stream }: StreamCardProps) {
  const queryClient = useQueryClient();
  const isRunning = stream.status === 'RUNNING';

  // Fetch stream status to get fallback and recording state
  // Always fetch status to show MediaMTX state even when FFmpeg is stopped
  const { data: streamStatus } = useQuery<StreamStatus>({
    queryKey: ['stream-status', stream.id],
    queryFn: () => streamsApi.getStatus(stream.id),
    refetchInterval: 5000, // Always poll to show MediaMTX state
  });

  // MediaMTX is the source of truth for LIVE/FALLBACK
  const mediamtxPublishing = streamStatus?.mediamtxPublishing;
  const fallbackState = mediamtxPublishing ? 'LIVE' : 'FALLBACK';
  const recordingState = streamStatus?.recordingState;

  const startMutation = useMutation({
    mutationFn: () => streamsApi.start(stream.id),
    onSuccess: () => {
      toast.success(`Stream "${stream.name}" démarré`);
      queryClient.invalidateQueries({ queryKey: ['streams'] });
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error || 'Erreur au démarrage');
    },
  });

  const stopMutation = useMutation({
    mutationFn: () => streamsApi.stop(stream.id),
    onSuccess: () => {
      toast.success(`Stream "${stream.name}" arrêté`);
      queryClient.invalidateQueries({ queryKey: ['streams'] });
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error || 'Erreur à l\'arrêt');
    },
  });

  const startRecordingMutation = useMutation({
    mutationFn: () => streamsApi.startRecording(stream.id),
    onSuccess: () => {
      toast.success(`Enregistrement démarré pour "${stream.name}"`);
      queryClient.invalidateQueries({ queryKey: ['streams'] });
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error || 'Erreur au démarrage de l\'enregistrement');
    },
  });

  const stopRecordingMutation = useMutation({
    mutationFn: () => streamsApi.stopRecording(stream.id),
    onSuccess: () => {
      toast.success(`Enregistrement arrêté pour "${stream.name}"`);
      queryClient.invalidateQueries({ queryKey: ['streams'] });
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error || 'Erreur à l\'arrêt de l\'enregistrement');
    },
  });


  const getStatusColor = () => {
    switch (stream.status) {
      case 'RUNNING':
        return '#10b981';
      case 'ERROR':
        return '#ef4444';
      case 'WAITING_INPUT':
        return '#f59e0b';
      default:
        return '#64748b';
    }
  };

  return (
    <div className="stream-card">
      <div className="stream-card-header">
        <div>
          <h3>{stream.name}</h3>
          <p className="stream-key">{stream.streamKey}</p>
        </div>
        <div className="status-badges">
          <div
            className="status-badge"
            style={{ backgroundColor: getStatusColor() }}
          >
            {isRunning ? (fallbackState === 'FALLBACK' ? '🟡 FALLBACK' : '🔴 LIVE') : stream.status}
          </div>
          {recordingState === 'RECORDING_ON' && (
            <div className="status-badge recording-badge">
              ⏺️ ENREGISTREMENT
            </div>
          )}
        </div>
      </div>

      <div className="stream-card-body">
        <div className="stream-info">
          <div className="info-item">
            <span className="info-label">Input:</span>
            <span className="info-value">{stream.inputType.toUpperCase()}</span>
          </div>
          <div className="info-item">
            <span className="info-label">Outputs:</span>
            <span className="info-value">{stream.outputTypes.join(', ').toUpperCase()}</span>
          </div>
          <div className="info-item">
            <span className="info-label">Template:</span>
            <span className="info-value">{stream.template}</span>
          </div>
          {stream.updatedAt && (
            <div className="info-item">
              <span className="info-label">Dernière mise à jour:</span>
              <span className="info-value">
                {formatDistanceToNow(new Date(stream.updatedAt), {
                  addSuffix: true,
                  locale: fr,
                })}
              </span>
            </div>
          )}
        </div>

        <div className="stream-actions">
          {isRunning ? (
            <>
              <button
                onClick={() => stopMutation.mutate()}
                disabled={stopMutation.isPending}
                className="btn btn-stop"
              >
                {stopMutation.isPending ? 'Arrêt...' : 'Arrêter'}
              </button>
              {recordingState === 'RECORDING_ON' ? (
                <button
                  onClick={() => stopRecordingMutation.mutate()}
                  disabled={stopRecordingMutation.isPending}
                  className="btn btn-record-stop"
                  title="Arrêter l'enregistrement"
                >
                  ⏹️ Arrêter Enregistrement
                </button>
              ) : (
                <button
                  onClick={() => startRecordingMutation.mutate()}
                  disabled={startRecordingMutation.isPending}
                  className="btn btn-record-start"
                  title="Démarrer l'enregistrement"
                >
                  ⏺️ Enregistrer
                </button>
              )}
            </>
          ) : (
            <button
              onClick={() => startMutation.mutate()}
              disabled={startMutation.isPending || !stream.enabled}
              className="btn btn-start"
            >
              {startMutation.isPending ? 'Démarrage...' : 'Démarrer'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

