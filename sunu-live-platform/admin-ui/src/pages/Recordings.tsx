import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { streamsApi, Recording } from '../api/streams';
import toast from 'react-hot-toast';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import './Recordings.css';

export default function Recordings() {
  const [selectedStreamId, setSelectedStreamId] = useState<number | null>(null);
  const queryClient = useQueryClient();

  const { data: streams } = useQuery({
    queryKey: ['streams'],
    queryFn: streamsApi.getAll,
  });

  const { data: recordings, isLoading } = useQuery<Recording[]>({
    queryKey: ['recordings', selectedStreamId],
    queryFn: () => streamsApi.getRecordings(selectedStreamId!),
    enabled: !!selectedStreamId,
  });

  const deleteMutation = useMutation({
    mutationFn: ({ id, filename }: { id: number; filename: string }) =>
      streamsApi.deleteRecording(id, filename),
    onSuccess: () => {
      toast.success('Enregistrement supprimé');
      queryClient.invalidateQueries({ queryKey: ['recordings', selectedStreamId] });
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error || 'Erreur lors de la suppression');
    },
  });

  const downloadRecording = async (id: number, filename: string) => {
    try {
      const blob = await streamsApi.downloadRecording(id, filename);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      toast.success('Téléchargement démarré');
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Erreur lors du téléchargement');
    }
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(2) + ' KB';
    if (bytes < 1024 * 1024 * 1024) return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
    return (bytes / (1024 * 1024 * 1024)).toFixed(2) + ' GB';
  };

  return (
    <div className="recordings-page">
      <h1>Enregistrements</h1>
      <div className="recordings-container">
        <div className="streams-sidebar">
          <h3>Sélectionner un stream</h3>
          {streams?.map((stream) => (
            <button
              key={stream.id}
              onClick={() => setSelectedStreamId(stream.id)}
              className={`stream-select-btn ${
                selectedStreamId === stream.id ? 'active' : ''
              }`}
            >
              {stream.name}
            </button>
          ))}
        </div>
        <div className="recordings-content">
          {selectedStreamId ? (
            <>
              {isLoading ? (
                <div className="loading">Chargement...</div>
              ) : recordings && recordings.length > 0 ? (
                <div className="recordings-list">
                  <table>
                    <thead>
                      <tr>
                        <th>Fichier</th>
                        <th>Date</th>
                        <th>Taille</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {recordings.map((recording) => (
                        <tr key={recording.filename}>
                          <td className="filename">{recording.filename}</td>
                          <td>
                            {format(new Date(recording.date), 'PPpp', { locale: fr })}
                          </td>
                          <td>{formatFileSize(recording.size)}</td>
                          <td>
                            <div className="recording-actions">
                              <button
                                onClick={() =>
                                  downloadRecording(selectedStreamId, recording.filename)
                                }
                                className="btn-download"
                                title="Télécharger"
                              >
                                ⬇️
                              </button>
                              <button
                                onClick={() => {
                                  if (
                                    confirm(
                                      `Supprimer l'enregistrement "${recording.filename}" ?`
                                    )
                                  ) {
                                    deleteMutation.mutate({
                                      id: selectedStreamId,
                                      filename: recording.filename,
                                    });
                                  }
                                }}
                                className="btn-delete"
                                title="Supprimer"
                              >
                                🗑️
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="empty-state">
                  <p>Aucun enregistrement disponible</p>
                  <p className="empty-hint">
                    Les enregistrements apparaîtront ici une fois démarrés depuis le Dashboard
                  </p>
                </div>
              )}
            </>
          ) : (
            <div className="empty-state">Sélectionnez un stream pour voir les enregistrements</div>
          )}
        </div>
      </div>
    </div>
  );
}
