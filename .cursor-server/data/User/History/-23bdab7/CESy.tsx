import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { streamsApi } from '../api/streams';
import './Logs.css';

export default function Logs() {
  const [selectedStreamId, setSelectedStreamId] = useState<number | null>(null);
  const { data: streams } = useQuery({
    queryKey: ['streams'],
    queryFn: streamsApi.getAll,
  });

  const { data: logs } = useQuery({
    queryKey: ['logs', selectedStreamId],
    queryFn: () => streamsApi.getLogs(selectedStreamId!, 200),
    enabled: !!selectedStreamId,
  });

  return (
    <div className="logs-page">
      <h1>Logs</h1>
      <div className="logs-container">
        <div className="streams-sidebar">
          <h3>Sélectionner un stream</h3>
          {streams?.map((stream) => (
            <button
              key={stream.id}
              onClick={() => setSelectedStreamId(stream.id)}
              className={`stream-log-btn ${
                selectedStreamId === stream.id ? 'active' : ''
              }`}
            >
              {stream.name}
            </button>
          ))}
        </div>
        <div className="logs-content">
          {selectedStreamId ? (
            <div className="logs-list">
              {logs?.map((log: any) => (
                <div key={log.id} className={`log-entry log-${log.level}`}>
                  <span className="log-time">
                    {new Date(log.timestamp).toLocaleString()}
                  </span>
                  <span className="log-level">{log.level}</span>
                  <span className="log-message">{log.message}</span>
                </div>
              ))}
              {(!logs || logs.length === 0) && (
                <div className="empty-logs">Aucun log disponible</div>
              )}
            </div>
          ) : (
            <div className="empty-state">Sélectionnez un stream pour voir les logs</div>
          )}
        </div>
      </div>
    </div>
  );
}

