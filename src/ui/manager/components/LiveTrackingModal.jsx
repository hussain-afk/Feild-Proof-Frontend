import { useEffect, useMemo, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { AlertCircle, Loader2, MapPin, Navigation, Users } from "lucide-react";

import Modal from "../../Modal.jsx";
import { getLiveLocations } from "../../../api/verification.api.js";
import { socket } from "../../../services/socket.js";

const DEFAULT_CENTER = [24.8607, 67.0011];
const STALE_AFTER_MS = 90000;

const SITE_ICON = L.divIcon({
  className: "",
  html: '<div style="width:18px;height:18px;border-radius:50%;background:#0ea5e9;border:3px solid #ffffff;box-shadow:0 0 0 4px rgba(14,165,233,0.25);"></div>',
  iconSize: [18, 18],
  iconAnchor: [9, 9],
});

const getInitials = (name) =>
  String(name || "Worker")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word[0])
    .slice(0, 2)
    .join("")
    .toUpperCase()
    .replace(/[<>&"']/g, "") || "W";

const workerIcon = (name, stale) => {
  const color = stale ? "#f59e0b" : "#10b981";
  const ring = stale ? "rgba(245,158,11,0.25)" : "rgba(16,185,129,0.25)";

  return L.divIcon({
    className: "",
    html: `<div style="display:flex;align-items:center;justify-content:center;width:34px;height:34px;border-radius:50%;background:${color};border:3px solid #ffffff;box-shadow:0 0 0 4px ${ring};color:#ffffff;font-size:11px;font-weight:700;font-family:system-ui,-apple-system,sans-serif;letter-spacing:0.02em;">${getInitials(
      name
    )}</div>`,
    iconSize: [34, 34],
    iconAnchor: [17, 17],
  });
};

const formatAge = (updatedAt, nowMs) => {
  if (!updatedAt) return "waiting for GPS";

  const diff = Math.max(
    0,
    Math.round((nowMs - new Date(updatedAt).getTime()) / 1000)
  );

  if (!Number.isFinite(diff)) return "waiting for GPS";
  if (diff < 5) return "just now";
  if (diff < 60) return `${diff}s ago`;

  const minutes = Math.round(diff / 60);
  if (minutes < 60) return `${minutes}m ago`;

  return `${Math.round(minutes / 60)}h ago`;
};

const formatDistance = (meters) => {
  const value = Number(meters);

  if (meters == null || !Number.isFinite(value)) return "—";
  if (value >= 1000) return `${(value / 1000).toFixed(1)} km from site`;

  return `${Math.round(value)} m from site`;
};

function LiveTrackingModal({ isOpen, onClose, task }) {
  const taskId = task?._id ? String(task._id) : "";

  const [workers, setWorkers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  // 0 se start: pehle tick par real time set ho jata hai. Is se render
  // ke doran Date.now() call nahi hota (React purity rule).
  const [clock, setClock] = useState(0);
  const [markerTick, setMarkerTick] = useState(0);

  const mapElRef = useRef(null);
  const mapRef = useRef(null);
  const markersRef = useRef(new Map());
  const siteLayerRef = useRef(null);
  const fittedRef = useRef(false);

  const siteLat = Number(task?.siteLocation?.latitude);
  const siteLng = Number(task?.siteLocation?.longitude);
  const siteRadius = Number(task?.siteLocation?.radiusInMeters) || 100;
  const siteReady =
    Number.isFinite(siteLat) &&
    Number.isFinite(siteLng) &&
    !(siteLat === 0 && siteLng === 0);

  /* ---------------- clock ---------------- */

  useEffect(() => {
    if (!isOpen) return undefined;

    const labelTimer = window.setInterval(() => setClock(Date.now()), 1000);
    const markerTimer = window.setInterval(
      () => setMarkerTick(Date.now()),
      15000
    );

    return () => {
      window.clearInterval(labelTimer);
      window.clearInterval(markerTimer);
    };
  }, [isOpen]);

  /* ---------------- snapshot + socket ---------------- */

  useEffect(() => {
    if (!isOpen || !taskId) return undefined;

    let cancelled = false;

    // Modal har open par fresh snapshot chahta hai. Ye reset jaan bujh kar
    // effect body mein hai (fetch subscription shuru karne se pehle), is liye
    // set-state-in-effect rule yahan disable kiya gaya hai.
    /* eslint-disable react-hooks/set-state-in-effect */
    setLoading(true);
    setError("");
    setWorkers([]);
    /* eslint-enable react-hooks/set-state-in-effect */
    fittedRef.current = false;

    getLiveLocations(taskId)
      .then((data) => {
        if (cancelled) return;
        setWorkers(Array.isArray(data?.workers) ? data.workers : []);
      })
      .catch(() => {
        if (!cancelled) setError("Could not load live locations.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    const onLiveUpdate = (payload) => {
      if (!payload || String(payload.taskId) !== taskId) return;

      setWorkers((prev) => {
        const workerId = String(payload.workerId);
        const rest = prev.filter((item) => String(item.workerId) !== workerId);

        if (!payload.active) return rest;

        return [...rest, payload];
      });
    };

    socket.on("live:location", onLiveUpdate);

    if (!socket.connected) socket.connect();

    return () => {
      cancelled = true;
      socket.off("live:location", onLiveUpdate);
    };
  }, [isOpen, taskId]);

  /* ---------------- map init / teardown ---------------- */

  useEffect(() => {
    if (!isOpen) return undefined;
    if (!mapElRef.current || mapRef.current) return undefined;

    const map = L.map(mapElRef.current, {
      zoomControl: true,
      attributionControl: true,
    }).setView(DEFAULT_CENTER, 14);

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: "&copy; OpenStreetMap contributors",
    }).addTo(map);

    mapRef.current = map;

    // Cleanup ke waqt wahi map instance clear karein jo is effect ne banaya.
    const markers = markersRef.current;

    const resizeTimer = window.setTimeout(() => map.invalidateSize(), 350);

    return () => {
      window.clearTimeout(resizeTimer);
      map.remove();
      mapRef.current = null;
      markers.clear();
      siteLayerRef.current = null;
    };
  }, [isOpen]);

  /* ---------------- site pin + geofence ---------------- */

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !isOpen) return;

    if (siteLayerRef.current) {
      siteLayerRef.current.remove();
      siteLayerRef.current = null;
    }

    if (!siteReady) return;

    const group = L.layerGroup();

    L.marker([siteLat, siteLng], { icon: SITE_ICON })
      .addTo(group)
      .bindTooltip(task?.siteLocation?.name || "Site", {
        direction: "top",
        offset: [0, -10],
      });

    L.circle([siteLat, siteLng], {
      radius: siteRadius,
      color: "#0ea5e9",
      weight: 1.5,
      fillColor: "#0ea5e9",
      fillOpacity: 0.12,
    }).addTo(group);

    group.addTo(map);
    siteLayerRef.current = group;

    if (!fittedRef.current) {
      map.setView([siteLat, siteLng], 16);
    }
  }, [
    isOpen,
    siteReady,
    siteLat,
    siteLng,
    siteRadius,
    task?.siteLocation?.name,
  ]);

  /* ---------------- worker markers ---------------- */

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !isOpen) return;

    const seen = new Set();

    workers.forEach((worker) => {
      const lat = Number(worker?.latitude);
      const lng = Number(worker?.longitude);

      if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;

      const workerId = String(worker.workerId);
      seen.add(workerId);

      const updatedAt = worker.updatedAt
        ? new Date(worker.updatedAt).getTime()
        : 0;
      const stale = markerTick - updatedAt > STALE_AFTER_MS;
      const icon = workerIcon(worker?.worker?.name, stale);
      const position = [lat, lng];

      const existing = markersRef.current.get(workerId);

      if (existing) {
        existing.setLatLng(position);
        existing.setIcon(icon);
        return;
      }

      const marker = L.marker(position, { icon })
        .addTo(map)
        .bindTooltip(worker?.worker?.name || "Worker", {
          direction: "top",
          offset: [0, -14],
        });

      markersRef.current.set(workerId, marker);
    });

    markersRef.current.forEach((marker, workerId) => {
      if (seen.has(workerId)) return;
      marker.remove();
      markersRef.current.delete(workerId);
    });
  }, [workers, isOpen, markerTick]);

  /* ---------------- fit bounds on first data ---------------- */

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !isOpen || fittedRef.current) return;

    const points = workers
      .map((worker) => [Number(worker?.latitude), Number(worker?.longitude)])
      .filter(
        ([lat, lng]) => Number.isFinite(lat) && Number.isFinite(lng)
      );

    if (points.length === 0) return;

    const bounds = siteReady
      ? L.latLngBounds([[siteLat, siteLng], ...points])
      : L.latLngBounds(points);

    map.fitBounds(bounds.pad(0.35), { maxZoom: 17 });
    fittedRef.current = true;
  }, [workers, isOpen, siteReady, siteLat, siteLng]);

  const onSiteCount = useMemo(
    () =>
      workers.filter(
        (worker) =>
          worker?.latitude != null && worker?.longitude != null
      ).length,
    [workers]
  );

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Live site tracking"
      subtitle={task?.title || "Live worker locations"}
      maxWidth="w-full max-w-5xl"
    >
      <div className="space-y-4">
        {/* status row */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="relative flex h-2.5 w-2.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" />
            </span>

            <span className="text-xs font-medium text-emerald-300">Live</span>
            <span className="text-xs text-slate-600">·</span>

            <span className="inline-flex items-center gap-1.5 text-xs text-slate-400">
              <Users className="h-3.5 w-3.5 text-slate-500" />
              {workers.length} checked in
              {workers.length > 0 ? `, ${onSiteCount} on map` : ""}
            </span>
          </div>

          {task?.siteLocation?.name && (
            <span className="inline-flex max-w-[60%] items-center gap-1.5 truncate text-xs text-slate-400">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-sky-400" />
              <span className="truncate">{task.siteLocation.name}</span>
            </span>
          )}
        </div>

        {/* map */}
        <div className="relative overflow-hidden rounded-xl border border-slate-800 bg-[#070a12]">
          <div
            ref={mapElRef}
            className="z-0 h-[320px] w-full sm:h-[380px]"
            aria-label="Live worker map"
          />

          {loading && (
            <div className="absolute inset-0 z-[500] flex items-center justify-center bg-[#070a12]/70">
              <div className="flex items-center gap-2 rounded-lg border border-slate-700 bg-[#0b1220] px-3 py-2 text-xs text-slate-300">
                <Loader2 className="h-4 w-4 animate-spin text-sky-400" />
                Loading live locations…
              </div>
            </div>
          )}

          {!loading && error && (
            <div className="absolute inset-0 z-[500] flex items-center justify-center bg-[#070a12]/80 p-4">
              <div className="flex max-w-sm items-start gap-2 rounded-lg border border-rose-500/25 bg-rose-500/10 px-3 py-2.5 text-xs text-rose-300">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            </div>
          )}
        </div>

        {/* worker list */}
        <div>
          <p className="mb-2 text-[11px] font-medium uppercase tracking-wider text-slate-500">
            Workers on this site
          </p>

          {workers.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-800 bg-[#0a0f1a] px-4 py-6 text-center text-xs text-slate-500">
              {loading
                ? "Loading workers…"
                : "No worker is checked in right now."}
            </div>
          ) : (
            <ul className="max-h-56 space-y-2 overflow-y-auto pr-0.5">
              {workers.map((worker) => {
                const workerName = worker?.worker?.name || "Worker";
                const avatar = worker?.worker?.avatar;
                const hasCoords =
                  worker?.latitude != null && worker?.longitude != null;

                const mapsUrl = hasCoords
                  ? `https://maps.google.com/?q=${worker.latitude},${worker.longitude}`
                  : null;

                return (
                  <li
                    key={worker.workerId || workerName}
                    className="flex items-center gap-3 rounded-xl border border-slate-800 bg-[#0a0f1a] p-3"
                  >
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-700 bg-slate-800 text-[11px] font-semibold text-slate-300">
                      {avatar ? (
                        <img
                          src={avatar}
                          alt={workerName}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        getInitials(workerName)
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-slate-200">
                        {workerName}
                      </p>
                      <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-500">
                        <span>
                          Updated {formatAge(worker.updatedAt, clock)}
                        </span>
                        <span className="text-slate-700">·</span>
                        <span>{formatDistance(worker.distanceFromSiteMeters)}</span>
                        {!hasCoords && (
                          <span className="text-amber-400/80">
                            locating…
                          </span>
                        )}
                      </p>
                    </div>

                    {mapsUrl && (
                      <a
                        href={mapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        title="Open worker location in Google Maps"
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-700 bg-slate-800/80 text-slate-400 transition hover:bg-slate-700 hover:text-white"
                      >
                        <Navigation className="h-3.5 w-3.5" />
                      </a>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </Modal>
  );
}

export default LiveTrackingModal;