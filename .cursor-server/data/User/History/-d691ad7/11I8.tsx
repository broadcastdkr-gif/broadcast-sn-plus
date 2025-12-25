import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { streamsApi, Stream, StreamCreate } from '../api/streams';
import toast from 'react-hot-toast';
import './StreamManager.css';

export default function StreamManager() {
  const [showModal, setShowModal] = useState(false);
  const [editingStream, setEditingStream] = useState<Stream | null>(null);
  const queryClient = useQueryClient();

  const { data: streams, isLoading } = useQuery({
    queryKey: ['streams'],
    queryFn: streamsApi.getAll,
  });

  const createMutation = useMutation({
    mutationFn: streamsApi.create,
    onSuccess: () => {
      toast.success('Stream créé avec succès');
      setShowModal(false);
      queryClient.invalidateQueries({ queryKey: ['streams'] });
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error || 'Erreur lors de la création');
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<StreamCreate> }) =>
      streamsApi.update(id, data),
    onSuccess: () => {
      toast.success('Stream mis à jour');
      setShowModal(false);
      setEditingStream(null);
      queryClient.invalidateQueries({ queryKey: ['streams'] });
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error || 'Erreur lors de la mise à jour');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: streamsApi.delete,
    onSuccess: () => {
      toast.success('Stream supprimé');
      queryClient.invalidateQueries({ queryKey: ['streams'] });
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error || 'Erreur lors de la suppression');
    },
  });

  const handleSubmit = (data: StreamCreate) => {
    if (editingStream) {
      updateMutation.mutate({ id: editingStream.id, data });
    } else {
      createMutation.mutate(data);
    }
  };

  if (isLoading) {
    return <div className="loading">Chargement...</div>;
  }

  return (
    <div className="stream-manager">
      <div className="page-header">
        <h1>Gestion des Streams</h1>
        <button onClick={() => setShowModal(true)} className="btn-primary">
          + Nouveau Stream
        </button>
      </div>

      {showModal && (
        <StreamModal
          stream={editingStream}
          onClose={() => {
            setShowModal(false);
            setEditingStream(null);
          }}
          onSubmit={handleSubmit}
          loading={createMutation.isPending || updateMutation.isPending}
        />
      )}

      <div className="streams-table">
        <table>
          <thead>
            <tr>
              <th>Nom</th>
              <th>Stream Key</th>
              <th>Input</th>
              <th>Outputs</th>
              <th>Template</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {streams?.map((stream) => (
              <tr key={stream.id}>
                <td>{stream.name}</td>
                <td className="monospace">{stream.streamKey}</td>
                <td>{stream.inputType.toUpperCase()}</td>
                <td>{stream.outputTypes.join(', ').toUpperCase()}</td>
                <td>{stream.template}</td>
                <td>
                  <span
                    className={`status ${stream.status.toLowerCase()}`}
                  >
                    {stream.status}
                  </span>
                </td>
                <td>
                  <div className="table-actions">
                    <button
                      onClick={() => {
                        setEditingStream(stream);
                        setShowModal(true);
                      }}
                      className="btn-small btn-edit"
                    >
                      Modifier
                    </button>
                    <button
                      onClick={() => {
                        if (confirm('Supprimer ce stream ?')) {
                          deleteMutation.mutate(stream.id);
                        }
                      }}
                      className="btn-small btn-delete"
                    >
                      Supprimer
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function StreamModal({
  stream,
  onClose,
  onSubmit,
  loading,
}: {
  stream: Stream | null;
  onClose: () => void;
  onSubmit: (data: StreamCreate) => void;
  loading: boolean;
}) {
  const [formData, setFormData] = useState<StreamCreate>({
    streamKey: stream?.streamKey || '',
    name: stream?.name || '',
    enabled: stream?.enabled ?? true,
    inputType: stream?.inputType || 'srt',
    outputTypes: stream?.outputTypes || ['hls'],
    template: stream?.template || '720p',
    autoRestart: stream?.autoRestart ?? true,
    srtPassphrase: stream?.srtPassphrase || '',
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(formData);
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <h2>{stream ? 'Modifier Stream' : 'Nouveau Stream'}</h2>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Nom du Stream *</label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              required
            />
          </div>
          <div className="form-group">
            <label>Stream Key *</label>
            <input
              type="text"
              value={formData.streamKey}
              onChange={(e) =>
                setFormData({ ...formData, streamKey: e.target.value })
              }
              required
              disabled={!!stream}
              className={stream ? 'disabled' : ''}
            />
          </div>
          <div className="form-group">
            <label>Type d'Input *</label>
            <select
              value={formData.inputType}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  inputType: e.target.value as 'rtmp' | 'srt',
                })
              }
            >
              <option value="srt">SRT</option>
              <option value="rtmp">RTMP</option>
            </select>
          </div>
          {formData.inputType === 'srt' && (
            <div className="form-group">
              <label>SRT Passphrase (optionnel)</label>
              <input
                type="text"
                value={formData.srtPassphrase || ''}
                onChange={(e) =>
                  setFormData({ ...formData, srtPassphrase: e.target.value })
                }
              />
            </div>
          )}
          <div className="form-group">
            <label>Template *</label>
            <select
              value={formData.template}
              onChange={(e) =>
                setFormData({ ...formData, template: e.target.value as any })
              }
            >
              <option value="passthrough">Passthrough (copy)</option>
              <option value="720p">720p @ 1800 kbps</option>
              <option value="480p">480p @ 800 kbps</option>
              <option value="abr">ABR (720p + 480p)</option>
            </select>
          </div>
          <div className="form-group">
            <label>Outputs *</label>
            <div className="checkbox-group">
              <label>
                <input
                  type="checkbox"
                  checked={formData.outputTypes?.includes('hls')}
                  onChange={(e) => {
                    const outputs = formData.outputTypes || [];
                    if (e.target.checked) {
                      setFormData({
                        ...formData,
                        outputTypes: [...outputs, 'hls'],
                      });
                    } else {
                      setFormData({
                        ...formData,
                        outputTypes: outputs.filter((o) => o !== 'hls'),
                      });
                    }
                  }}
                />
                HLS
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={formData.outputTypes?.includes('srt')}
                  onChange={(e) => {
                    const outputs = formData.outputTypes || [];
                    if (e.target.checked) {
                      setFormData({
                        ...formData,
                        outputTypes: [...outputs, 'srt'],
                      });
                    } else {
                      setFormData({
                        ...formData,
                        outputTypes: outputs.filter((o) => o !== 'srt'),
                      });
                    }
                  }}
                />
                SRT
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={formData.outputTypes?.includes('rtmp')}
                  onChange={(e) => {
                    const outputs = formData.outputTypes || [];
                    if (e.target.checked) {
                      setFormData({
                        ...formData,
                        outputTypes: [...outputs, 'rtmp'],
                      });
                    } else {
                      setFormData({
                        ...formData,
                        outputTypes: outputs.filter((o) => o !== 'rtmp'),
                      });
                    }
                  }}
                />
                RTMP
              </label>
            </div>
          </div>
          <div className="form-group">
            <label>
              <input
                type="checkbox"
                checked={formData.enabled}
                onChange={(e) =>
                  setFormData({ ...formData, enabled: e.target.checked })
                }
              />
              Activé
            </label>
          </div>
          <div className="form-group">
            <label>
              <input
                type="checkbox"
                checked={formData.autoRestart}
                onChange={(e) =>
                  setFormData({ ...formData, autoRestart: e.target.checked })
                }
              />
              Auto-restart
            </label>
          </div>
          <div className="modal-actions">
            <button type="button" onClick={onClose} className="btn-secondary">
              Annuler
            </button>
            <button type="submit" disabled={loading} className="btn-primary">
              {loading ? 'Enregistrement...' : 'Enregistrer'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

