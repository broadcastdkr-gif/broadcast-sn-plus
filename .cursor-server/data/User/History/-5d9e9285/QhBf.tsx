import { useEffect, useState } from 'react';
import apiClient from '../api/axios';
import './VPSMonitor.css';

interface VPSMetrics {
  timestamp: string;
  cpu: {
    usage: number;
    cores: number;
  };
  memory: {
    used: number;
    total: number;
    percentage: number;
  };
  disk: {
    used: number;
    total: number;
    percentage: number;
  };
  network: {
    rx: number;
    tx: number;
  };
  load: {
    load1: number;
    load5: number;
    load15: number;
  };
}

export default function VPSMonitor() {
  const [metrics, setMetrics] = useState<VPSMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchMetrics = async () => {
    try {
      const response = await apiClient.get('/system/vps');
      setMetrics(response.data);
      setError(null);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Erreur lors du chargement des métriques');
      console.error('Error fetching VPS metrics:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMetrics();
    // Rafraîchir les métriques toutes les 5 secondes
    const interval = setInterval(fetchMetrics, 5000);
    return () => clearInterval(interval);
  }, []);

  const formatBytes = (bytes: number): string => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
  };

  const formatBytesPerSec = (bytesPerSec: number): string => {
    if (bytesPerSec === 0) return '0 B/s';
    const k = 1024;
    const sizes = ['B/s', 'KB/s', 'MB/s', 'GB/s'];
    const i = Math.floor(Math.log(bytesPerSec) / Math.log(k));
    return Math.round((bytesPerSec / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
  };

  const getStatusColor = (percentage: number): string => {
    if (percentage < 50) return '#10b981'; // green
    if (percentage < 75) return '#f59e0b'; // yellow
    return '#ef4444'; // red
  };

  if (loading && !metrics) {
    return (
      <div className="vps-monitor-page">
        <h1>Monitor VPS</h1>
        <div className="loading">Chargement des métriques...</div>
      </div>
    );
  }

  if (error && !metrics) {
    return (
      <div className="vps-monitor-page">
        <h1>Monitor VPS</h1>
        <div className="error-message">
          <p>{error}</p>
          <button onClick={fetchMetrics} className="retry-btn">
            Réessayer
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="vps-monitor-page">
      <div className="vps-header">
        <h1>Monitor VPS</h1>
        <div className="last-update">
          Dernière mise à jour: {metrics ? new Date(metrics.timestamp).toLocaleTimeString('fr-FR') : 'N/A'}
        </div>
      </div>

      {metrics && (
        <div className="vps-metrics-grid">
          {/* CPU Card */}
          <div className="metric-card">
            <div className="metric-header">
              <h2>CPU</h2>
              <span className="metric-icon">⚡</span>
            </div>
            <div className="metric-content">
              <div className="metric-value" style={{ color: getStatusColor(metrics.cpu.usage) }}>
                {metrics.cpu.usage.toFixed(1)}%
              </div>
              <div className="metric-bar">
                <div
                  className="metric-bar-fill"
                  style={{
                    width: `${Math.min(metrics.cpu.usage, 100)}%`,
                    backgroundColor: getStatusColor(metrics.cpu.usage),
                  }}
                />
              </div>
            </div>
          </div>

          {/* Memory Card */}
          <div className="metric-card">
            <div className="metric-header">
              <h2>Mémoire</h2>
              <span className="metric-icon">💾</span>
            </div>
            <div className="metric-content">
              <div className="metric-value" style={{ color: getStatusColor(metrics.memory.percentage) }}>
                {metrics.memory.percentage.toFixed(1)}%
              </div>
              <div className="metric-details">
                {formatBytes(metrics.memory.used)} / {formatBytes(metrics.memory.total)}
              </div>
              <div className="metric-bar">
                <div
                  className="metric-bar-fill"
                  style={{
                    width: `${Math.min(metrics.memory.percentage, 100)}%`,
                    backgroundColor: getStatusColor(metrics.memory.percentage),
                  }}
                />
              </div>
            </div>
          </div>

          {/* Disk Card */}
          <div className="metric-card">
            <div className="metric-header">
              <h2>Disque</h2>
              <span className="metric-icon">💿</span>
            </div>
            <div className="metric-content">
              <div className="metric-value" style={{ color: getStatusColor(metrics.disk.percentage) }}>
                {metrics.disk.percentage.toFixed(1)}%
              </div>
              <div className="metric-details">
                {formatBytes(metrics.disk.used)} / {formatBytes(metrics.disk.total)}
              </div>
              <div className="metric-bar">
                <div
                  className="metric-bar-fill"
                  style={{
                    width: `${Math.min(metrics.disk.percentage, 100)}%`,
                    backgroundColor: getStatusColor(metrics.disk.percentage),
                  }}
                />
              </div>
            </div>
          </div>

          {/* Network Card */}
          <div className="metric-card">
            <div className="metric-header">
              <h2>Réseau</h2>
              <span className="metric-icon">🌐</span>
            </div>
            <div className="metric-content">
              <div className="network-stats">
                <div className="network-stat">
                  <div className="network-label">↓ Réception</div>
                  <div className="network-value">{formatBytesPerSec(metrics.network.rx)}</div>
                </div>
                <div className="network-stat">
                  <div className="network-label">↑ Émission</div>
                  <div className="network-value">{formatBytesPerSec(metrics.network.tx)}</div>
                </div>
              </div>
            </div>
          </div>

          {/* Load Average Card */}
          <div className="metric-card">
            <div className="metric-header">
              <h2>Charge Système</h2>
              <span className="metric-icon">📊</span>
            </div>
            <div className="metric-content">
              <div className="load-stats">
                <div className="load-stat">
                  <div className="load-label">1 min</div>
                  <div className="load-value">{metrics.load.load1.toFixed(2)}</div>
                </div>
                <div className="load-stat">
                  <div className="load-label">5 min</div>
                  <div className="load-value">{metrics.load.load5.toFixed(2)}</div>
                </div>
                <div className="load-stat">
                  <div className="load-label">15 min</div>
                  <div className="load-value">{metrics.load.load15.toFixed(2)}</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

