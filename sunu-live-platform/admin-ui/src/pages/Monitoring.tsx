import { useState } from 'react';
import './Monitoring.css';

export default function Monitoring() {
  const [iframeError, setIframeError] = useState(false);
  // Use relative path to go through Nginx proxy (which removes X-Frame-Options)
  // Point directly to a dashboard to avoid login attempts
  // If no dashboard exists, Grafana will show the home page with anonymous access
  const grafanaUrl = '/grafana/?orgId=1';
  const grafanaDirectUrl = window.location.origin + grafanaUrl;

  return (
    <div className="monitoring-page">
      <div className="monitoring-header">
        <h1>Monitoring</h1>
        <div className="monitoring-actions">
          <a
            href={grafanaDirectUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="grafana-link"
          >
            Ouvrir Grafana dans un nouvel onglet
          </a>
        </div>
      </div>
      {iframeError ? (
        <div className="grafana-error">
          <p>Impossible de charger Grafana dans l'iframe.</p>
          <p>
            <a href={grafanaDirectUrl} target="_blank" rel="noopener noreferrer">
              Cliquez ici pour ouvrir Grafana dans un nouvel onglet
            </a>
          </p>
        </div>
      ) : (
        <div className="grafana-container">
          <iframe
            src={grafanaUrl}
            title="Grafana Dashboard"
            className="grafana-iframe"
            allow="fullscreen"
            sandbox="allow-same-origin allow-scripts allow-popups allow-forms"
            onError={() => setIframeError(true)}
            onLoad={(e) => {
              // Check if iframe loaded successfully
              try {
                const iframe = e.target as HTMLIFrameElement;
                if (iframe.contentWindow?.location.href === 'about:blank') {
                  setIframeError(true);
                }
              } catch (err) {
                // Cross-origin error is expected, but means iframe is working
                setIframeError(false);
              }
            }}
          />
        </div>
      )}
    </div>
  );
}

