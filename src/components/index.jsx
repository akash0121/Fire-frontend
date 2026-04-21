// ═══════════════════════════════════════════════════════════════════
// components/StatusBar.jsx
// ═══════════════════════════════════════════════════════════════════
export function StatusBar({ status, wsConnected }) {
  const conf = status ? (status.last_confidence * 100).toFixed(1) : "0.0";
  const isFire = status?.is_fire;

  return (
    <div className="statusbar">
      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
        <div className={`ws-dot ${wsConnected ? "connected" : "disconnected"}`} />
        <span style={{ fontFamily: "var(--mono)", fontSize: 10, color: wsConnected ? "var(--green)" : "var(--text3)", textTransform: "uppercase", letterSpacing: 1 }}>
          {wsConnected ? "Live" : "Offline"}
        </span>
      </div>

      <div className="stat">
        <span className="stat-label">State</span>
        <span className={`stat-value ${status?.running ? (isFire ? "fire" : "ok") : ""}`}
          style={!status?.running ? { color: "var(--text3)" } : undefined}>
          {status?.running ? (isFire ? "FIRE" : "CLEAR") : "STOPPED"}
        </span>
      </div>

      <div className="stat">
        <span className="stat-label">CNN</span>
        <span className={`stat-value ${isFire ? "fire" : "ok"}`}>{conf}%</span>
      </div>

      <div className="stat">
        <span className="stat-label">Alerts</span>
        <span className="stat-value" style={{ color: status?.total_alerts ? "var(--accent)" : "var(--text3)" }}>
          {status?.total_alerts ?? 0}
        </span>
      </div>

      <div className="stat">
        <span className="stat-label">FPS</span>
        <span className="stat-value" style={{ color: "var(--text2)" }}>{status?.fps ?? 0}</span>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════
// components/LiveFeed.jsx
// ═══════════════════════════════════════════════════════════════════
export function LiveFeed({ frame, status, wsConnected }) {
  const isFire = status?.is_fire;
  const conf   = status?.last_confidence ?? 0;
  const thresh = status?.confidence_thresh ?? 0.75;

  const barColor = isFire
    ? "var(--accent)"
    : conf > thresh * 0.8
    ? "var(--yellow)"
    : "var(--green)";

  return (
    <div className="feed-grid">
      {/* Video feed */}
      <div>
        <div className={`feed-video ${isFire ? "feed-fire-border" : ""}`}>
          {frame ? (
            <img src={frame} alt="live feed" />
          ) : (
            <div className="feed-overlay">
              {wsConnected
                ? status?.running
                  ? "Waiting for frames…"
                  : "Detector not running — press Start"
                : "Connecting to server…"}
            </div>
          )}
          <div className="confidence-bar-wrap">
            <div
              className="confidence-bar"
              style={{ width: `${(conf * 100).toFixed(1)}%`, background: barColor }}
            />
          </div>
        </div>

        {/* Confidence row */}
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 8 }}>
          <span style={{ fontFamily: "var(--mono)", fontSize: 10, color: "var(--text3)", textTransform: "uppercase", letterSpacing: 1 }}>
            CNN Confidence
          </span>
          <div style={{ flex: 1, height: 3, background: "var(--bg3)", borderRadius: 2 }}>
            <div style={{ height: "100%", width: `${(conf * 100).toFixed(1)}%`, background: barColor, borderRadius: 2, transition: "width 0.2s" }} />
          </div>
          <span style={{ fontFamily: "var(--mono)", fontSize: 12, fontWeight: 700, color: barColor, minWidth: 42, textAlign: "right" }}>
            {(conf * 100).toFixed(1)}%
          </span>
          <div style={{ width: 2, height: 16, background: "var(--yellow)", borderRadius: 1, marginLeft: -30 + thresh * 100 * 0.3, opacity: 0.7 }} />
        </div>

        <div style={{ marginTop: 6, fontFamily: "var(--mono)", fontSize: 10, color: "var(--text3)" }}>
          Threshold: {(thresh * 100).toFixed(0)}% · Consecutive: {status?.consecutive ?? 0}/{status?.confirm_frames ?? 5}
        </div>
      </div>

      {/* Side metrics */}
      <div className="side-stats">
        <div className="metric">
          <div className="metric-label">Detection</div>
          <div className={`metric-value ${isFire ? "fire" : "ok"}`}>
            {isFire ? "FIRE" : "CLEAR"}
          </div>
        </div>

        <div className="metric">
          <div className="metric-label">Session Alerts</div>
          <div className="metric-value" style={{ color: status?.total_alerts ? "var(--accent)" : "var(--text2)" }}>
            {status?.total_alerts ?? 0}
          </div>
        </div>

        <div className="metric">
          <div className="metric-label">Frame Rate</div>
          <div className="metric-value" style={{ color: "var(--blue)" }}>
            {status?.fps ?? 0} <span style={{ fontSize: 12, fontWeight: 400, color: "var(--text3)" }}>fps</span>
          </div>
        </div>

        <div className="metric">
          <div className="metric-label">CNN Model</div>
          <div className="metric-value" style={{ fontSize: 14, color: status?.cnn_ready ? "var(--green)" : "var(--yellow)" }}>
            {status?.cnn_ready ? "Ready" : "Not loaded"}
          </div>
          {!status?.cnn_ready && (
            <div style={{ marginTop: 4, fontSize: 10, color: "var(--text3)", fontFamily: "var(--mono)" }}>
              Run train_model.py first
            </div>
          )}
        </div>

        <div className="metric">
          <div className="metric-label">Audio</div>
          <div className="metric-value" style={{ fontSize: 14, color: status?.muted ? "var(--yellow)" : "var(--green)" }}>
            {status?.muted ? "Muted" : "Active"}
          </div>
        </div>

        {status?.last_alert_ts && (
          <div className="metric">
            <div className="metric-label">Last Alert</div>
            <div style={{ fontFamily: "var(--mono)", fontSize: 11, color: "var(--text2)", marginTop: 4 }}>
              {new Date(status.last_alert_ts).toLocaleTimeString()}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════
// components/AlertModal.jsx
// ═══════════════════════════════════════════════════════════════════
const FIRE_ICONS = ["🔥", "🚒", "😱", "🆘", "⚠️"];

export function AlertModal({ alert, onDismiss }) {
  const icon = FIRE_ICONS[Math.floor(Math.random() * FIRE_ICONS.length)];

  return (
    <div className="modal-backdrop" onClick={onDismiss}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-fire-icon">{icon}</div>
        <div className="modal-title">FIRE DETECTED</div>
        <div className="modal-conf">
          CNN Confidence: {(alert.confidence * 100).toFixed(1)}%
        </div>
        <div className="modal-meme">"{alert.meme}"</div>
        <div className="modal-sound">Playing: {alert.sound}</div>
        <div className="modal-ts">
          {new Date(alert.ts).toLocaleString()}
        </div>
        <button className="btn-dismiss" onClick={onDismiss}>
          Acknowledge & Silence
        </button>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════
// components/AlertHistory.jsx
// ═══════════════════════════════════════════════════════════════════
export function AlertHistory({ alerts, apiUrl, onDelete }) {
  if (!alerts.length) {
    return (
      <div className="empty">
        <div className="empty-icon">🔍</div>
        <div>No alerts recorded yet</div>
        <div style={{ marginTop: 6, fontSize: 10 }}>Alerts will appear here when fire is detected</div>
      </div>
    );
  }

  return (
    <div className="alerts-list">
      {alerts.map((a) => (
        <div key={a.id} className="alert-row">
          <span className="alert-ts">{new Date(a.ts).toLocaleString()}</span>
          <span className="alert-conf">{(a.confidence * 100).toFixed(1)}%</span>
          <span className="alert-meme">{a.meme}</span>
          <span className="alert-sound">{a.sound}</span>
          <div style={{ display: "flex", gap: 6 }}>
            {a.snapshot && (
              <img
                src={`${apiUrl}/api/snapshots/${a.snapshot}`}
                alt="snapshot"
                className="alert-thumb"
                onClick={() => window.open(`${apiUrl}/api/snapshots/${a.snapshot}`)}
              />
            )}
            <button className="btn-icon" onClick={() => onDelete(a.id)} title="Delete">✕</button>
          </div>
        </div>
      ))}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════
// components/ControlPanel.jsx
// ═══════════════════════════════════════════════════════════════════
import { useState } from "react";

export function ControlPanel({ status, onControl }) {
  const [volume, setVolume] = useState(status?.volume ?? 100);
  const [thresh, setThresh] = useState(
    status ? Math.round(status.confidence_thresh * 100) : 75
  );

  return (
    <div className="controls-grid">
      {/* Detection */}
      <div className="card">
        <div className="card-title">Detection</div>

        <div className="control-item">
          <div className="control-label">Status</div>
          <div className="seg-buttons" style={{ marginTop: 8 }}>
            <button
              className={`seg-btn active green ${status?.running ? "active" : ""}`}
              style={!status?.running ? { background: "transparent", color: "var(--text3)" } : undefined}
              onClick={() => onControl("start")}
            >
              Start
            </button>
            <button
              className={`seg-btn ${!status?.running ? "active" : ""}`}
              style={status?.running ? { background: "transparent", color: "var(--text3)" } : { background: "var(--accent)", borderColor: "var(--accent)", color: "#fff" }}
              onClick={() => onControl("stop")}
            >
              Stop
            </button>
          </div>
        </div>

        <div className="control-item">
          <div className="control-label">
            Sensitivity
            <span className="control-value" style={{ float: "right", textTransform: "uppercase" }}>
              {status?.sensitivity ?? "medium"}
            </span>
          </div>
          <div className="seg-buttons" style={{ marginTop: 8 }}>
            {["low", "medium", "high"].map((s) => (
              <button
                key={s}
                className={`seg-btn ${status?.sensitivity === s ? "active" : ""}`}
                onClick={() => onControl("sensitivity", s)}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        <div className="control-item">
          <div className="control-label">
            Confidence Threshold
            <span className="control-value">{thresh}%</span>
          </div>
          <input
            type="range" min={30} max={99} value={thresh}
            className="slider"
            onChange={(e) => setThresh(+e.target.value)}
            onMouseUp={(e) => onControl("threshold", (+e.target.value / 100).toFixed(2))}
            onTouchEnd={(e) => onControl("threshold", (+e.target.value / 100).toFixed(2))}
          />
          <div style={{ display: "flex", justifyContent: "space-between", fontFamily: "var(--mono)", fontSize: 9, color: "var(--text3)", marginTop: 4 }}>
            <span>30% (sensitive)</span><span>99% (strict)</span>
          </div>
        </div>
      </div>

      {/* Audio */}
      <div className="card">
        <div className="card-title">Audio</div>

        <div className="control-item">
          <div className="control-label">Mute</div>
          <div className="seg-buttons" style={{ marginTop: 8 }}>
            <button
              className={`seg-btn ${!status?.muted ? "active green" : ""}`}
              onClick={() => onControl("unmute")}
            >
              On
            </button>
            <button
              className={`seg-btn ${status?.muted ? "active" : ""}`}
              onClick={() => onControl("mute")}
            >
              Muted
            </button>
          </div>
        </div>

        <div className="control-item">
          <div className="control-label">
            Volume
            <span className="control-value">{volume}%</span>
          </div>
          <input
            type="range" min={0} max={100} value={volume}
            className="slider"
            onChange={(e) => setVolume(+e.target.value)}
            onMouseUp={(e) => onControl("volume", e.target.value)}
          />
        </div>
      </div>

      {/* System info */}
      <div className="card">
        <div className="card-title">System Info</div>
        {[
          ["CNN Model",   status?.cnn_ready ? "Loaded" : "Not loaded"],
          ["Threshold",   `${status ? (status.confidence_thresh * 100).toFixed(0) : 75}%`],
          ["Confirm Frames", status?.confirm_frames ?? 5],
          ["WS Clients",  status?.ws_clients ?? 0],
          ["Total Alerts", status?.total_alerts ?? 0],
        ].map(([k, v]) => (
          <div key={k} style={{ display: "flex", justifyContent: "space-between", padding: "6px 0", borderBottom: "1px solid var(--border)", fontFamily: "var(--mono)", fontSize: 12 }}>
            <span style={{ color: "var(--text3)" }}>{k}</span>
            <span style={{ color: "var(--text2)" }}>{v}</span>
          </div>
        ))}

        <button
          className="seg-btn"
          style={{ marginTop: 16, width: "100%", color: "var(--accent)", borderColor: "var(--accent)" }}
          onClick={() => { if (confirm("Clear all alert history?")) onControl("clear_alerts"); }}
        >
          Clear Alert History
        </button>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════
// components/SoundsManager.jsx
// ═══════════════════════════════════════════════════════════════════
export function SoundsManager({ apiUrl }) {
  const [sounds, setSounds] = useState([]);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef(null);

  const load = async () => {
    const res = await fetch(`${apiUrl}/api/sounds`);
    setSounds(await res.json());
  };

  useEffect(() => { load(); }, []);

  const upload = async (files) => {
    setUploading(true);
    for (const file of files) {
      const fd = new FormData();
      fd.append("file", file);
      await fetch(`${apiUrl}/api/sounds/upload`, { method: "POST", body: fd });
    }
    setUploading(false);
    load();
  };

  const del = async (name) => {
    await fetch(`${apiUrl}/api/sounds/${encodeURIComponent(name)}`, { method: "DELETE" });
    load();
  };

  return (
    <div className="sounds-wrap">
      <div
        className={`upload-zone ${dragging ? "drag" : ""}`}
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => { e.preventDefault(); setDragging(false); upload([...e.dataTransfer.files]); }}
        onClick={() => fileRef.current?.click()}
      >
        {uploading ? "Uploading…" : "Drop MP3 / WAV / OGG files here, or click to upload"}
      </div>
      <input ref={fileRef} type="file" multiple accept=".mp3,.wav,.ogg,.flac" style={{ display: "none" }}
        onChange={(e) => upload([...e.target.files])} />

      {sounds.length === 0 ? (
        <div className="empty">
          <div className="empty-icon">🔇</div>
          <div>No sounds loaded — upload meme MP3/WAV files above</div>
        </div>
      ) : (
        sounds.map((s) => (
          <div key={s.name} className="sound-row">
            <div>
              <div className="sound-name">{s.name}</div>
              <div className="sound-size">{(s.size / 1024).toFixed(1)} KB</div>
            </div>
            <button className="btn-icon" onClick={() => del(s.name)}>✕ Remove</button>
          </div>
        ))
      )}
    </div>
  );
}
