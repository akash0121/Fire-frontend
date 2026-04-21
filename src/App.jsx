import { useState, useEffect, useRef, useCallback } from "react";
import LiveFeed from "./components/LiveFeed";
import AlertHistory from "./components/AlertHistory";
import ControlPanel from "./components/ControlPanel";
import SoundsManager from "./components/SoundsManager";
import StatusBar from "./components/StatusBar";
import AlertModal from "./components/AlertModal";
import "./App.css";

const WS_URL = import.meta.env.VITE_WS_URL;
const API_URL = import.meta.env.VITE_API_URL ;

export default function App() {
  const [status, setStatus] = useState(null);
  const [liveFrame, setLiveFrame] = useState(null);
  const [alerts, setAlerts] = useState([]);
  const [activeAlert, setActiveAlert] = useState(null);
  const [wsConnected, setWsConnected] = useState(false);
  const [activeTab, setActiveTab] = useState("feed");
  const wsRef = useRef(null);
  const reconnectTimer = useRef(null);

  // ── Fetch initial data ──────────────────────────────────────────────────
  const fetchInitial = useCallback(async () => {
    try {
      const [statusRes, alertsRes] = await Promise.all([
        fetch(`${API_URL}/api/status`),
        fetch(`${API_URL}/api/alerts?limit=20`),
      ]);
      setStatus(await statusRes.json());
      const data = await alertsRes.json();
      setAlerts(data.alerts || []);
    } catch (e) {
      console.error("Initial fetch failed:", e);
    }
  }, []);

  // ── WebSocket ───────────────────────────────────────────────────────────
  const connectWS = useCallback(() => {
    if (wsRef.current?.readyState === WebSocket.OPEN) return;

    const ws = new WebSocket(WS_URL);
    wsRef.current = ws;

    ws.onopen = () => {
      setWsConnected(true);
      clearTimeout(reconnectTimer.current);
    };

    ws.onmessage = (e) => {
      try {
        const msg = JSON.parse(e.data);

        if (msg.status) setStatus(msg.status);

        if (msg.type === "frame") {
          setLiveFrame(`data:image/jpeg;base64,${msg.frame}`);
        } else if (msg.type === "alert") {
          setActiveAlert(msg.data);
          setAlerts((prev) => [msg.data, ...prev.slice(0, 49)]);
        } else if (msg.type === "ping") {
          ws.send("ping");
        }
      } catch (_) {}
    };

    ws.onclose = () => {
      setWsConnected(false);
      setLiveFrame(null);
      reconnectTimer.current = setTimeout(connectWS, 3000);
    };

    ws.onerror = () => ws.close();
  }, []);

  useEffect(() => {
    fetchInitial();
    connectWS();
    return () => {
      clearTimeout(reconnectTimer.current);
      wsRef.current?.close();
    };
  }, [fetchInitial, connectWS]);

  // ── Control API ─────────────────────────────────────────────────────────
  const sendControl = useCallback(async (action, value) => {
    try {
      const res = await fetch(`${API_URL}/api/control`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, value: value?.toString() }),
      });
      const data = await res.json();
      if (data.ok) fetchInitial();
      return data;
    } catch (e) {
      console.error("Control error:", e);
    }
  }, [fetchInitial]);

  const dismissAlert = () => setActiveAlert(null);

  return (
    <div className="app">
      {/* Header */}
      <header className="header">
        <div className="header-left">
          <div className="logo">
            <span className="logo-icon">⬡</span>
            <span className="logo-text">PyroGuard</span>
            <span className="logo-version">v3.0</span>
          </div>
        </div>
        <StatusBar status={status} wsConnected={wsConnected} />
        <div className="header-right">
          <button
            className={`btn-header ${status?.running ? "btn-stop" : "btn-start"}`}
            onClick={() => sendControl(status?.running ? "stop" : "start")}
          >
            {status?.running ? "⬛ Stop" : "▶ Start"}
          </button>
        </div>
      </header>

      {/* Tabs */}
      <nav className="tabs">
        {[
          { id: "feed",     label: "Live Feed" },
          { id: "alerts",   label: `Alerts${alerts.length ? ` (${alerts.length})` : ""}` },
          { id: "controls", label: "Controls" },
          { id: "sounds",   label: "Sounds" },
        ].map((t) => (
          <button
            key={t.id}
            className={`tab ${activeTab === t.id ? "tab-active" : ""}`}
            onClick={() => setActiveTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </nav>

      {/* Main content */}
      <main className="main">
        {activeTab === "feed" && (
          <LiveFeed
            frame={liveFrame}
            status={status}
            wsConnected={wsConnected}
          />
        )}
        {activeTab === "alerts" && (
          <AlertHistory
            alerts={alerts}
            apiUrl={API_URL}
            onDelete={async (id) => {
              await fetch(`${API_URL}/api/alerts/${id}`, { method: "DELETE" });
              setAlerts((prev) => prev.filter((a) => a.id !== id));
            }}
          />
        )}
        {activeTab === "controls" && (
          <ControlPanel status={status} onControl={sendControl} />
        )}
        {activeTab === "sounds" && (
          <SoundsManager apiUrl={API_URL} />
        )}
      </main>

      {/* Fire alert modal */}
      {activeAlert && (
        <AlertModal alert={activeAlert} onDismiss={dismissAlert} />
      )}
    </div>
  );
}
