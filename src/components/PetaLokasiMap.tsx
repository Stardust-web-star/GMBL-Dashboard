import React, { useEffect, useRef, useState, useMemo, useCallback } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "leaflet.markercluster/dist/MarkerCluster.css";
import "leaflet.markercluster/dist/MarkerCluster.Default.css";
import "leaflet.markercluster";

import {
  MapPin,
  Filter,
  Search,
  CheckCircle2,
  Clock,
  Zap,
  User,
  UserCheck,
  ExternalLink,
  Printer,
  FileText,
  Layers,
  X,
  Sparkles,
  Navigation,
  Crosshair,
  Bike,
  Car,
  Footprints,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  RotateCw,
  Locate,
  Route,
  Plus,
  Minus,
  Menu,
  SlidersHorizontal,
  List,
  Info,
  AlertTriangle,
  XCircle,
} from "lucide-react";
import { MeterRecord, PetugasName, PETUGAS_LIST, StatusGanti, KENDALA_OPTIONS } from "../types";
import { snapToLandInBaguala } from "../utils/csvParser";
import {
  fetchDirections,
  getGoogleMapsNavigationUrl,
  calculateHaversineDistanceKm,
  RouteResult,
} from "../utils/routing";

interface Props {
  meters: MeterRecord[];
  onUpdateMeterStatus: (
    id: string,
    newStatus: StatusGanti,
    petugas?: PetugasName,
    additionalData?: Partial<MeterRecord>
  ) => void;
  onSelectForDocument: (meter: MeterRecord) => void;
  onOpenMobileMenu?: () => void;
  isSyncing?: boolean;
  isActive?: boolean;
}

// Pre-defined static Leaflet DivIcons to prevent re-creating DOM strings for 6000+ items
const createCustomPinIcon = (startColor: string, endColor: string, innerContent: string, badgeBg: string, label: string) => {
  return L.divIcon({
    className: "custom-leaflet-teardrop-pin",
    html: `
      <div style="position: relative; width: 28px; height: 34px; cursor: pointer;">
        <svg viewBox="0 0 28 36" width="28" height="34" style="overflow: visible;">
          <defs>
            <linearGradient id="pin-grad-${label}-${startColor.replace('#', '')}" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stop-color="${startColor}" />
              <stop offset="100%" stop-color="${endColor}" />
            </linearGradient>
          </defs>
          <path d="M14 0C6.27 0 0 6.27 0 14c0 10.5 14 22 14 22s14-11.5 14-22C28 6.27 21.73 0 14 0z" fill="url(#pin-grad-${label}-${startColor.replace('#', '')})" stroke="#ffffff" stroke-width="2" stroke-linejoin="round"/>
          <circle cx="14" cy="13.5" r="5.5" fill="rgba(0,0,0,0.15)" />
          ${innerContent}
        </svg>
        <div style="
          position: absolute;
          top: -3px;
          right: -5px;
          padding: 1px 4px;
          border-radius: 8px;
          background: ${badgeBg};
          border: 1.5px solid #ffffff;
          font-size: 8px;
          font-weight: 900;
          color: #ffffff;
          letter-spacing: 0.2px;
          box-shadow: 0 2px 6px rgba(0,0,0,0.4);
          display: flex;
          align-items: center;
          justify-content: center;
        ">${label}</div>
      </div>
    `,
    iconSize: [28, 34],
    iconAnchor: [14, 34],
    popupAnchor: [0, -32],
  });
};

// Pulsating live user GPS marker (Google Maps style)
const createUserGpsIcon = () => {
  return L.divIcon({
    className: "user-gps-location-pin",
    html: `
      <div style="position: relative; width: 36px; height: 36px; display: flex; align-items: center; justify-content: center;">
        <div class="gps-radar-wave" style="position: absolute; width: 36px; height: 36px; border-radius: 50%; background: rgba(37, 99, 235, 0.45); pointer-events: none;"></div>
        <div style="
          position: relative;
          width: 18px;
          height: 18px;
          border-radius: 50%;
          background: #2563eb;
          border: 3px solid #ffffff;
          box-shadow: 0 2px 8px rgba(0,0,0,0.4);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 2;
        ">
          <div style="width: 6px; height: 6px; border-radius: 50%; background: #ffffff;"></div>
        </div>
      </div>
    `,
    iconSize: [36, 36],
    iconAnchor: [18, 18],
    popupAnchor: [0, -18],
  });
};

// Destination marker pin (Google Maps red pin with bounce)
const createDestinationPinIcon = () => {
  return L.divIcon({
    className: "destination-marker-pin",
    html: `
      <div class="destination-marker-bounce" style="position: relative; width: 32px; height: 42px; display: flex; align-items: center; justify-content: center;">
        <svg viewBox="0 0 28 38" width="32" height="42" style="filter: drop-shadow(0 4px 8px rgba(0,0,0,0.5));">
          <path d="M14 0C6.27 0 0 6.27 0 14c0 11.5 14 24 14 24s14-12.5 14-24C28 6.27 21.73 0 14 0z" fill="#ef4444" stroke="#ffffff" stroke-width="2"/>
          <circle cx="14" cy="14" r="5.5" fill="#ffffff"/>
          <circle cx="14" cy="14" r="3" fill="#dc2626"/>
        </svg>
      </div>
    `,
    iconSize: [32, 42],
    iconAnchor: [16, 42],
    popupAnchor: [0, -40],
  });
};

const ICON_SELESAI_PR = createCustomPinIcon("#10b981", "#059669", `<path d="M11 13.5l2 2 4-4" stroke="#ffffff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`, "linear-gradient(135deg, #0284c7, #0369a1)", "PR");
const ICON_SELESAI_PS = createCustomPinIcon("#10b981", "#059669", `<path d="M11 13.5l2 2 4-4" stroke="#ffffff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`, "linear-gradient(135deg, #8b5cf6, #6d28d9)", "PS");
const ICON_KENDALA_PR = createCustomPinIcon("#ef4444", "#dc2626", `<text x="14" y="17.5" text-anchor="middle" font-size="11" font-weight="900" fill="#ffffff">!</text>`, "linear-gradient(135deg, #0284c7, #0369a1)", "PR");
const ICON_KENDALA_PS = createCustomPinIcon("#ef4444", "#dc2626", `<text x="14" y="17.5" text-anchor="middle" font-size="11" font-weight="900" fill="#ffffff">!</text>`, "linear-gradient(135deg, #8b5cf6, #6d28d9)", "PS");
const ICON_BELUM_PR = createCustomPinIcon("#38bdf8", "#0284c7", `<path d="M14.5 7.5L9.5 14h3.5l-1.5 5.5 5.5-6.5h-3.5l1.5-5.5z" fill="#ffffff"/>`, "linear-gradient(135deg, #0284c7, #0369a1)", "PR");
const ICON_BELUM_PS = createCustomPinIcon("#fbbf24", "#d97706", `<text x="14" y="16.5" text-anchor="middle" font-size="10" font-weight="900" fill="#ffffff">!</text>`, "linear-gradient(135deg, #8b5cf6, #6d28d9)", "PS");

const getMeterIcon = (status: StatusGanti, isPrabayar: boolean) => {
  if (status === "SELESAI") {
    return isPrabayar ? ICON_SELESAI_PR : ICON_SELESAI_PS;
  }
  if (status === "KENDALA") {
    return isPrabayar ? ICON_KENDALA_PR : ICON_KENDALA_PS;
  }
  return isPrabayar ? ICON_BELUM_PR : ICON_BELUM_PS;
};

export const PetaLokasiMap: React.FC<Props> = ({
  meters,
  onUpdateMeterStatus,
  onSelectForDocument,
  onOpenMobileMenu,
  isSyncing,
  isActive = true,
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const clusterGroupRef = useRef<any>(null);
  const markerInstancesRef = useRef<Map<string, { marker: L.Marker; status: string; jenis: string }>>(new Map());

  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState<string>("ALL");
  const [filterJenis, setFilterJenis] = useState<string>("ALL");
  const [filterGanti, setFilterGanti] = useState<string>("ALL");
  const [filterPetugas, setFilterPetugas] = useState<string>("ALL");
  const [selectedMeter, setSelectedMeter] = useState<MeterRecord | null>(null);

  // Debounce search input so keystrokes remain silky smooth without lag
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchTerm(searchTerm);
    }, 220);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  const [mapTileType, setMapTileType] = useState<"satellite" | "streets">("satellite");
  const [isLegendOpen, setIsLegendOpen] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth >= 1024 : false
  );
  const [visibleCount, setVisibleCount] = useState<number>(80);
  const [mobileListOpen, setMobileListOpen] = useState<boolean>(false);
  const [mobileFilterModalOpen, setMobileFilterModalOpen] = useState<boolean>(false);

  // Summary counts for quick chips
  const counts = useMemo(() => {
    let prabayar = 0;
    let paskabayar = 0;
    let selesai = 0;
    let kendala = 0;
    let belum = 0;
    for (let i = 0; i < meters.length; i++) {
      const m = meters[i];
      if (m.jenis === "PRA BAYAR") prabayar++;
      else paskabayar++;
      if (m.status === "SELESAI") selesai++;
      else if (m.status === "KENDALA") kendala++;
      else belum++;
    }
    return { prabayar, paskabayar, selesai, kendala, belum };
  }, [meters]);

  // Pre-calculate and cache valid snapped coordinates once when `meters` changes,
  // preventing millions of string parsing and zone checks during search/filter operations
  const coordsCache = useMemo(() => {
    const map = new Map<string, { lat: number; lng: number }>();
    for (let i = 0; i < meters.length; i++) {
      const m = meters[i];
      const snapped = snapToLandInBaguala(
        m.latitude,
        m.longitude,
        m.pnj,
        m.namaPelanggan,
        i,
        m.idPelanggan || m.id
      );
      map.set(m.id, snapped);
    }
    return map;
  }, [meters]);

  // Mobile horizontal filter chips scroll management
  const chipsScrollRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState<boolean>(false);
  const [canScrollRight, setCanScrollRight] = useState<boolean>(true);

  const updateScrollButtons = useCallback(() => {
    const el = chipsScrollRef.current;
    if (!el) return;
    const { scrollLeft, scrollWidth, clientWidth } = el;
    setCanScrollLeft(scrollLeft > 6);
    setCanScrollRight(scrollLeft + clientWidth < scrollWidth - 6);
  }, []);

  useEffect(() => {
    updateScrollButtons();
    const handleResize = () => updateScrollButtons();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [updateScrollButtons, meters.length]);

  const handleScrollChips = (direction: "left" | "right") => {
    const el = chipsScrollRef.current;
    if (!el) return;
    const scrollAmount = 160;
    el.scrollBy({
      left: direction === "left" ? -scrollAmount : scrollAmount,
      behavior: "smooth",
    });
    setTimeout(updateScrollButtons, 300);
  };

  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const hasInitialFittedRef = useRef(false);
  const prevFilterKeyRef = useRef<string>("");

  // Live GPS Location States
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number; accuracy?: number } | null>(null);
  const [gpsStatus, setGpsStatus] = useState<"idle" | "requesting" | "active" | "error">("idle");
  const [gpsErrorNotice, setGpsErrorNotice] = useState<string | null>(null);
  const userMarkerRef = useRef<L.Marker | null>(null);
  const accuracyCircleRef = useRef<L.Circle | null>(null);
  const hasCenteredOnUserRef = useRef(false);
  const watchIdRef = useRef<number | null>(null);

  // Direction / Routing States (Google Maps style)
  const [activeRoute, setActiveRoute] = useState<RouteResult | null>(null);
  const [isCalculatingRoute, setIsCalculatingRoute] = useState(false);
  const [travelMode, setTravelMode] = useState<"motorcycle" | "driving" | "walking">("motorcycle");
  const [showSteps, setShowSteps] = useState(false);
  const [routedMeter, setRoutedMeter] = useState<MeterRecord | null>(null);
  const routeOutlineRef = useRef<L.Polyline | null>(null);
  const routeCoreRef = useRef<L.Polyline | null>(null);
  const destinationMarkerRef = useRef<L.Marker | null>(null);

  const filterKey = `${debouncedSearchTerm}-${filterStatus}-${filterJenis}-${filterGanti}-${filterPetugas}`;

  // Reset visible count when filters change
  useEffect(() => {
    setVisibleCount(80);
  }, [debouncedSearchTerm, filterStatus, filterJenis, filterGanti, filterPetugas]);

  // Memoize filtered meters using debouncedSearchTerm
  const filteredMeters = useMemo(() => {
    const s = debouncedSearchTerm.trim().toLowerCase();
    return meters.filter((m) => {
      const matchesSearch =
        !s ||
        m.idPelanggan.toLowerCase().includes(s) ||
        m.namaPelanggan.toLowerCase().includes(s) ||
        m.noMeterLama.toLowerCase().includes(s) ||
        m.pnj.toLowerCase().includes(s);

      const matchesStatus =
        filterStatus === "ALL" || m.status === filterStatus;
      const matchesJenis = filterJenis === "ALL" || m.jenis === filterJenis;
      const matchesGanti =
        filterGanti === "ALL" || m.gantiMeter === filterGanti;
      const matchesPetugas =
        filterPetugas === "ALL" || m.petugas === filterPetugas;

      return matchesSearch && matchesStatus && matchesJenis && matchesGanti && matchesPetugas;
    });
  }, [meters, debouncedSearchTerm, filterStatus, filterJenis, filterGanti, filterPetugas]);

  // Visible items for sidebar list to prevent 6000+ DOM cards overload
  const visibleSidebarMeters = useMemo(() => {
    return filteredMeters.slice(0, visibleCount);
  }, [filteredMeters, visibleCount]);

  // Modal for selecting Petugas and Kendala when marking status
  const [meterToComplete, setMeterToComplete] = useState<MeterRecord | null>(null);
  const [selectedPetugasForCompletion, setSelectedPetugasForCompletion] = useState<PetugasName>("ABDUL");
  const [selectedKendala, setSelectedKendala] = useState<string>("NONE");
  const [customStandBongkar, setCustomStandBongkar] = useState<string>("");
  const [customNoMeterBaru, setCustomNoMeterBaru] = useState<string>("");

  const handleInitiateMarkSelesai = (meter: MeterRecord) => {
    setMeterToComplete(meter);
    setSelectedPetugasForCompletion(meter.petugas || "ABDUL");
    setSelectedKendala(meter.status === "KENDALA" && meter.kendala ? meter.kendala : "NONE");
    setCustomStandBongkar(meter.standBongkar || "0 kWh");
    setCustomNoMeterBaru(meter.noMeterBaru || "");
  };

  const handleConfirmMarkSelesai = () => {
    if (!meterToComplete) return;
    const additional: Partial<MeterRecord> = {};
    if (customStandBongkar.trim()) additional.standBongkar = customStandBongkar.trim();
    if (customNoMeterBaru.trim()) additional.noMeterBaru = customNoMeterBaru.trim();

    const isKendala = selectedKendala !== "NONE";
    const targetStatus: StatusGanti = isKendala ? "KENDALA" : "SELESAI";
    additional.kendala = isKendala ? selectedKendala : "";

    onUpdateMeterStatus(
      meterToComplete.id,
      targetStatus,
      selectedPetugasForCompletion,
      additional
    );

    if (selectedMeter && selectedMeter.id === meterToComplete.id) {
      setSelectedMeter({
        ...selectedMeter,
        status: targetStatus,
        petugas: selectedPetugasForCompletion,
        ...additional,
      });
    }

    setMeterToComplete(null);
  };

  const handleMarkBelum = (meter: MeterRecord) => {
    onUpdateMeterStatus(meter.id, "BELUM");
    if (selectedMeter && selectedMeter.id === meter.id) {
      setSelectedMeter({
        ...selectedMeter,
        status: "BELUM",
      });
    }
  };

  // Start GPS Geolocation Tracking
  const startGpsTracking = useCallback((flyToUser = false) => {
    if (!navigator.geolocation) {
      setGpsStatus("error");
      setGpsErrorNotice("Browser tidak mendukung GPS Geolocation.");
      return;
    }

    setGpsStatus("requesting");
    setGpsErrorNotice(null);

    const handleSuccess = (pos: GeolocationPosition) => {
      const { latitude, longitude, accuracy } = pos.coords;
      const coords = { lat: latitude, lng: longitude, accuracy };
      setUserLocation(coords);
      setGpsStatus("active");
      setGpsErrorNotice(null);

      if (mapInstanceRef.current) {
        const map = mapInstanceRef.current;

        // User GPS dot marker
        if (!userMarkerRef.current) {
          const userIcon = createUserGpsIcon();
          const marker = L.marker([latitude, longitude], {
            icon: userIcon,
            zIndexOffset: 2500,
          }).addTo(map);

          marker.bindPopup(`
            <div style="font-family: sans-serif; padding: 4px 6px;">
              <strong style="color: #1d4ed8; font-size: 12px; display: block; margin-bottom: 2px;">📍 Lokasi Anda (GPS Aktif)</strong>
              <div style="font-size: 11px; color: #475569; line-height: 1.4;">
                Koordinat: ${latitude.toFixed(5)}, ${longitude.toFixed(5)}<br/>
                Akurasi: ±${Math.round(accuracy || 10)} meter
              </div>
            </div>
          `);
          userMarkerRef.current = marker;
        } else {
          userMarkerRef.current.setLatLng([latitude, longitude]);
        }

        // Translucent accuracy circle
        if (!accuracyCircleRef.current) {
          const circle = L.circle([latitude, longitude], {
            radius: Math.min(accuracy || 25, 150),
            color: "#2563eb",
            fillColor: "#3b82f6",
            fillOpacity: 0.12,
            weight: 1,
          }).addTo(map);
          accuracyCircleRef.current = circle;
        } else {
          accuracyCircleRef.current.setLatLng([latitude, longitude]);
          accuracyCircleRef.current.setRadius(Math.min(accuracy || 25, 150));
        }

        // Fly to user ONLY on explicit button click
        if (flyToUser) {
          map.flyTo([latitude, longitude], 15, { duration: 1 });
          hasCenteredOnUserRef.current = true;
        }
      }
    };

    const handleError = (err: GeolocationPositionError) => {
      console.warn("GPS tracking notice:", err.message);
      setGpsStatus("error");
      setGpsErrorNotice(
        err.code === 1
          ? "Izin GPS belum aktif di browser. Anda dapat mengaktifkan simulasi lokasi Passo Baguala."
          : "Sinyal GPS belum terdeteksi. Anda dapat mengaktifkan simulasi lokasi Passo Baguala."
      );
    };

    navigator.geolocation.getCurrentPosition(handleSuccess, handleError, {
      enableHighAccuracy: true,
      timeout: 10000,
      maximumAge: 10000,
    });

    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
    }

    watchIdRef.current = navigator.geolocation.watchPosition(handleSuccess, () => {}, {
      enableHighAccuracy: true,
      timeout: 20000,
      maximumAge: 10000,
    });
  }, []);

  // Fallback to simulated location in Passo, Baguala
  const setSimulatedBagualaLocation = useCallback(() => {
    const simLat = -3.6280;
    const simLng = 128.2570;
    const coords = { lat: simLat, lng: simLng, accuracy: 15 };
    setUserLocation(coords);
    setGpsStatus("active");
    setGpsErrorNotice(null);

    if (mapInstanceRef.current) {
      const map = mapInstanceRef.current;
      if (!userMarkerRef.current) {
        const userIcon = createUserGpsIcon();
        const marker = L.marker([simLat, simLng], {
          icon: userIcon,
          zIndexOffset: 2500,
        }).addTo(map);

        marker.bindPopup(`
          <div style="font-family: sans-serif; padding: 4px 6px;">
            <strong style="color: #1d4ed8; font-size: 12px; display: block; margin-bottom: 2px;">📍 Lokasi Petugas (ULP Baguala)</strong>
            <div style="font-size: 11px; color: #475569; line-height: 1.4;">
              Passo, Kec. Baguala, Kota Ambon<br/>
              Simulasi Posisi Siap Navigasi
            </div>
          </div>
        `);
        userMarkerRef.current = marker;
      } else {
        userMarkerRef.current.setLatLng([simLat, simLng]);
      }

      if (!accuracyCircleRef.current) {
        const circle = L.circle([simLat, simLng], {
          radius: 35,
          color: "#2563eb",
          fillColor: "#3b82f6",
          fillOpacity: 0.12,
          weight: 1,
        }).addTo(map);
        accuracyCircleRef.current = circle;
      } else {
        accuracyCircleRef.current.setLatLng([simLat, simLng]);
      }

      map.flyTo([simLat, simLng], 15, { duration: 1 });
    }
  }, []);

  // Clear current active direction / route on the map
  const clearActiveRoute = useCallback(() => {
    if (mapInstanceRef.current) {
      if (routeOutlineRef.current) {
        mapInstanceRef.current.removeLayer(routeOutlineRef.current);
        routeOutlineRef.current = null;
      }
      if (routeCoreRef.current) {
        mapInstanceRef.current.removeLayer(routeCoreRef.current);
        routeCoreRef.current = null;
      }
      if (destinationMarkerRef.current) {
        mapInstanceRef.current.removeLayer(destinationMarkerRef.current);
        destinationMarkerRef.current = null;
      }
    }
    setActiveRoute(null);
    setRoutedMeter(null);
    setShowSteps(false);
  }, []);

  // Start route calculation from user position to meter location
  const handleStartDirection = async (
    meter: MeterRecord,
    mode: "motorcycle" | "driving" | "walking" = travelMode
  ) => {
    const coords = coordsCache.get(meter.id) || snapToLandInBaguala(meter.latitude, meter.longitude, meter.pnj, meter.namaPelanggan, 0, meter.idPelanggan || meter.id);
    const destLat = coords.lat;
    const destLng = coords.lng;

    let startLat = userLocation?.lat;
    let startLng = userLocation?.lng;

    // If user location is not yet set, automatically activate Baguala center simulation
    if (!startLat || !startLng) {
      startLat = -3.6280;
      startLng = 128.2570;
      setSimulatedBagualaLocation();
    }

    setIsCalculatingRoute(true);
    setSelectedMeter(meter);
    setRoutedMeter(meter);
    setTravelMode(mode);

    try {
      const result = await fetchDirections(startLat, startLng, destLat, destLng, mode);
      setActiveRoute(result);

      if (mapInstanceRef.current) {
        const map = mapInstanceRef.current;

        // Clear existing polylines
        if (routeOutlineRef.current) map.removeLayer(routeOutlineRef.current);
        if (routeCoreRef.current) map.removeLayer(routeCoreRef.current);
        if (destinationMarkerRef.current) map.removeLayer(destinationMarkerRef.current);

        // Dark glowing casing (shadow) line
        const outline = L.polyline(result.coordinates, {
          color: "#1e3a8a",
          weight: 8,
          opacity: 0.85,
          lineCap: "round",
          lineJoin: "round",
        }).addTo(map);
        routeOutlineRef.current = outline;

        // Core bright blue line
        const core = L.polyline(result.coordinates, {
          color: "#2563eb",
          weight: 5,
          opacity: 0.95,
          lineCap: "round",
          lineJoin: "round",
        }).addTo(map);
        routeCoreRef.current = core;

        // Red destination marker with bounce
        const destIcon = createDestinationPinIcon();
        const destMarker = L.marker([destLat, destLng], {
          icon: destIcon,
          zIndexOffset: 2000,
        }).addTo(map);

        destMarker.bindPopup(`
          <div style="font-family: sans-serif; padding: 4px 6px;">
            <strong style="color: #dc2626; font-size: 12px; display: block; margin-bottom: 2px;">🏁 Tujuan: ${meter.namaPelanggan}</strong>
            <div style="font-size: 11px; color: #475569;">
              ID Pel: ${meter.idPelanggan}<br/>
              Estimasi: ${result.distanceKm} km (${result.durationMinutes} menit)
            </div>
          </div>
        `);
        destinationMarkerRef.current = destMarker;

        // Fit map bounds to view both user location, the complete route line, and target meter
        const bounds = L.latLngBounds(result.coordinates);
        map.fitBounds(bounds, {
          padding: [80, 80],
          maxZoom: 16,
        });
      }
    } catch (err) {
      console.error("Routing error:", err);
    } finally {
      setIsCalculatingRoute(false);
    }
  };

  // Invalidate map size when tab becomes active (switching from another tab)
  useEffect(() => {
    if (isActive && mapInstanceRef.current) {
      const timer = setTimeout(() => {
        mapInstanceRef.current?.invalidateSize();
      }, 60);
      return () => clearTimeout(timer);
    }
  }, [isActive]);

  // Initialize Map
  useEffect(() => {
    if (!mapContainerRef.current) return;

    if (!mapInstanceRef.current) {
      // Base center on Baguala / Suli / Ambon area with hardware-accelerated Canvas renderer
      const map = L.map(mapContainerRef.current, {
        center: [-3.6210, 128.3150],
        zoom: 13,
        zoomControl: false,
        preferCanvas: true,
        wheelPxPerZoomLevel: 120,
        zoomAnimation: true,
        fadeAnimation: true,
        markerZoomAnimation: true,
      });

      // Tile layer with memory buffer for fast pan/zoom
      const satelliteUrl = "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}";
      const streetsUrl = "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png";

      const tileLayer = L.tileLayer(mapTileType === "satellite" ? satelliteUrl : streetsUrl, {
        attribution:
          mapTileType === "satellite"
            ? "&copy; Esri World Imagery | GMBL PLN Baguala"
            : '&copy; OpenStreetMap | GMBL PLN',
        maxZoom: 19,
        maxNativeZoom: mapTileType === "satellite" ? 17 : 19,
        keepBuffer: 4,
        updateWhenZooming: false,
        updateInterval: 100,
      }).addTo(map);

      tileLayerRef.current = tileLayer;

      // Initialize Leaflet MarkerCluster Group with ultra-smooth settings and clean CSS glow
      const clusterGroup = (L as any).markerClusterGroup({
        chunkedLoading: true,
        chunkInterval: 100,
        chunkDelay: 10,
        spiderfyOnMaxZoom: true,
        showCoverageOnHover: false,
        zoomToBoundsOnClick: true,
        maxClusterRadius: 60,
        disableClusteringAtZoom: 17,
        animate: true,
        animateAddingMarkers: false,
        removeOutsideVisibleBounds: true,
        iconCreateFunction: (cluster: any) => {
          const childCount = cluster.getChildCount();
          let bgGradient = "linear-gradient(135deg, #0284c7, #0369a1)";
          let shadowRing = "0 0 0 3px rgba(2, 132, 199, 0.25), 0 3px 8px rgba(0,0,0,0.35)";
          let size = 36;

          if (childCount > 50) {
            bgGradient = "linear-gradient(135deg, #d97706, #b45309)";
            shadowRing = "0 0 0 3.5px rgba(217, 119, 6, 0.3), 0 4px 10px rgba(0,0,0,0.4)";
            size = 44;
          } else if (childCount > 15) {
            bgGradient = "linear-gradient(135deg, #2563eb, #1d4ed8)";
            shadowRing = "0 0 0 3px rgba(37, 99, 235, 0.3), 0 3.5px 9px rgba(0,0,0,0.35)";
            size = 40;
          }

          return L.divIcon({
            html: `
              <div style="
                width: ${size}px;
                height: ${size}px;
                background: ${bgGradient};
                color: white;
                font-weight: 800;
                font-size: ${childCount > 99 ? '11px' : '12px'};
                border-radius: 50%;
                border: 2px solid rgba(255,255,255,0.92);
                box-shadow: ${shadowRing};
                display: flex;
                align-items: center;
                justify-content: center;
                letter-spacing: -0.3px;
              ">
                <span>${childCount}</span>
              </div>
            `,
            className: "custom-marker-cluster-icon",
            iconSize: L.point(size, size),
          });
        },
      });

      map.addLayer(clusterGroup);
      clusterGroupRef.current = clusterGroup;
      mapInstanceRef.current = map;

      // Automatically initialize real-time GPS connection upon opening map without abrupt jumping
      startGpsTracking(false);
    }

    return () => {
      if (watchIdRef.current !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
      userMarkerRef.current = null;
      accuracyCircleRef.current = null;
      routeOutlineRef.current = null;
      routeCoreRef.current = null;
      destinationMarkerRef.current = null;
      markerInstancesRef.current.clear();
    };
  }, [startGpsTracking]);

  // Update Tile Layer when mapTileType changes
  useEffect(() => {
    if (!mapInstanceRef.current) return;

    if (tileLayerRef.current) {
      mapInstanceRef.current.removeLayer(tileLayerRef.current);
    }

    const satelliteUrl = "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}";
    const streetsUrl = "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png";

    const newTileLayer = L.tileLayer(mapTileType === "satellite" ? satelliteUrl : streetsUrl, {
      attribution:
        mapTileType === "satellite"
          ? "&copy; Esri World Imagery | GMBL PLN Baguala"
          : '&copy; OpenStreetMap | GMBL PLN',
      maxZoom: 19,
      maxNativeZoom: mapTileType === "satellite" ? 17 : 19,
      keepBuffer: 4,
      updateWhenZooming: false,
      updateInterval: 100,
    }).addTo(mapInstanceRef.current);

    tileLayerRef.current = newTileLayer;
  }, [mapTileType]);

  // Update Markers & Fit Bounds on Filtered Meters Change with Marker Instance Reuse & Cached Coordinates
  useEffect(() => {
    if (!mapInstanceRef.current || !clusterGroupRef.current) return;

    const frameId = requestAnimationFrame(() => {
      if (!clusterGroupRef.current) return;

      const clusterGroup = clusterGroupRef.current;
      clusterGroup.clearLayers();

      const bounds: L.LatLngTuple[] = [];
      const markersList: L.Marker[] = [];
      const markerCache = markerInstancesRef.current;

      for (let i = 0; i < filteredMeters.length; i++) {
        const m = filteredMeters[i];
        const coords = coordsCache.get(m.id);
        if (!coords) continue;

        const { lat, lng } = coords;
        bounds.push([lat, lng]);

        const isPrabayar = m.jenis === "PRA BAYAR";

        // Reuse existing L.Marker instance if available to avoid thousands of object allocations
        const cached = markerCache.get(m.id);
        if (cached) {
          if (cached.status !== m.status || cached.jenis !== m.jenis) {
            cached.marker.setIcon(getMeterIcon(m.status, isPrabayar));
            cached.status = m.status;
            cached.jenis = m.jenis;
            cached.marker.off("click").on("click", () => {
              setSelectedMeter(m);
              if (mapInstanceRef.current) {
                mapInstanceRef.current.panTo([lat, lng], { animate: true });
              }
            });
          }
          markersList.push(cached.marker);
        } else {
          const marker = L.marker([lat, lng], {
            icon: getMeterIcon(m.status, isPrabayar),
          });
          marker.on("click", () => {
            setSelectedMeter(m);
            if (mapInstanceRef.current) {
              mapInstanceRef.current.panTo([lat, lng], { animate: true });
            }
          });
          markerCache.set(m.id, {
            marker,
            status: m.status,
            jenis: m.jenis,
          });
          markersList.push(marker);
        }
      }

      // Bulk add all markers in one single chunked pass
      clusterGroup.addLayers(markersList);

      // Auto-fit Bounds ONLY on initial load OR when user changes filter inputs explicitly
      const filterChanged = prevFilterKeyRef.current !== filterKey;
      if (bounds.length > 0 && mapInstanceRef.current && (!hasInitialFittedRef.current || filterChanged)) {
        const latLngBounds = L.latLngBounds(bounds);
        mapInstanceRef.current.fitBounds(latLngBounds, {
          padding: [40, 40],
          maxZoom: 16,
        });
        hasInitialFittedRef.current = true;
        prevFilterKeyRef.current = filterKey;
      }

      if (mapInstanceRef.current) {
        mapInstanceRef.current.invalidateSize();
      }
    });

    return () => cancelAnimationFrame(frameId);
  }, [filteredMeters, filterKey, coordsCache]);

  const handleFlyToMeter = (m: MeterRecord) => {
    setSelectedMeter(m);
    const coords = coordsCache.get(m.id) || snapToLandInBaguala(m.latitude, m.longitude, m.pnj, m.namaPelanggan, 0, m.idPelanggan || m.id);
    
    if (mapInstanceRef.current) {
      const curZoom = mapInstanceRef.current.getZoom();
      const targetZoom = Math.max(curZoom, 15);
      mapInstanceRef.current.flyTo([coords.lat, coords.lng], targetZoom, {
        duration: 0.8,
      });
    }
  };

  return (
    <div className="relative flex h-full min-h-[calc(100vh-64px)] w-full flex-col overflow-hidden bg-slate-100 dark:bg-slate-900 lg:flex-row">
      {/* Side Filter Controls & Meter List (Desktop Only) */}
      <div className="hidden lg:flex z-20 w-96 flex-col border-r border-slate-200 dark:border-slate-800/80 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl p-4 shadow-xl shrink-0 overflow-y-auto text-slate-800 dark:text-slate-200">
        <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-slate-800/80">
          <div className="flex items-center space-x-2">
            <MapPin className="h-4 w-4 text-sky-600 dark:text-sky-400" />
            <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">Filter Tagging Lokasi</h2>
          </div>
          <span className="rounded-full bg-sky-100 dark:bg-sky-950/60 px-2.5 py-0.5 text-xs font-bold text-sky-700 dark:text-sky-300 border border-sky-300 dark:border-sky-500/30">
            {filteredMeters.length} Points
          </span>
        </div>

        {/* Quick Filter Bar for JENIS (Prabayar vs Paskabayar) */}
        <div className="mt-3 flex space-x-1 rounded-xl bg-slate-100 dark:bg-slate-800/80 p-1 border border-slate-200 dark:border-slate-700/60">
          <button
            onClick={() => setFilterJenis("ALL")}
            className={`flex-1 rounded-lg py-1.5 text-xs font-bold transition-all cursor-pointer ${
              filterJenis === "ALL"
                ? "bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs"
                : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
            }`}
          >
            Semua ({meters.length})
          </button>
          <button
            onClick={() => setFilterJenis("PRA BAYAR")}
            className={`flex-1 rounded-lg py-1.5 text-xs font-bold transition-all cursor-pointer ${
              filterJenis === "PRA BAYAR"
                ? "bg-sky-600 text-white shadow-xs"
                : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
            }`}
          >
            Prabayar
          </button>
          <button
            onClick={() => setFilterJenis("PASKA BAYAR")}
            className={`flex-1 rounded-lg py-1.5 text-xs font-bold transition-all cursor-pointer ${
              filterJenis === "PASKA BAYAR"
                ? "bg-indigo-600 text-white shadow-xs"
                : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
            }`}
          >
            Paskabayar
          </button>
        </div>

        {/* Search Input */}
        <div className="relative my-3">
          <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Cari ID Pel, Nama, Lokasi, No Meter..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full text-xs p-2.5 pl-10 border border-slate-200 dark:border-slate-700/70 rounded-xl bg-slate-50 dark:bg-slate-800/80 text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-sky-500 focus:border-sky-500 focus:bg-white dark:focus:bg-slate-800 transition-all"
          />
        </div>

        {/* Detailed Filters Grid */}
        <div className="grid grid-cols-2 gap-2 text-xs">
          <div>
            <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide">STATUS DIGANTI</label>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="mt-1 w-full text-xs p-2 border border-slate-200 dark:border-slate-700/70 rounded-xl bg-slate-50 dark:bg-slate-800/80 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-sky-500 focus:border-sky-500 transition-all"
            >
              <option value="ALL" className="bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200">Semua Status</option>
              <option value="SELESAI" className="bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200">✓ SELESAI (HIJAU)</option>
              <option value="KENDALA" className="bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200">⚠️ KENDALA (MERAH)</option>
              <option value="BELUM" className="bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200">! BELUM</option>
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide">PETUGAS LAPANGAN</label>
            <select
              value={filterPetugas}
              onChange={(e) => setFilterPetugas(e.target.value)}
              className="mt-1 w-full text-xs p-2 border border-slate-200 dark:border-slate-700/70 rounded-xl bg-slate-50 dark:bg-slate-800/80 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-sky-500 focus:border-sky-500 transition-all"
            >
              <option value="ALL" className="bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200">Semua Petugas</option>
              {PETUGAS_LIST.map((p) => (
                <option key={p} value={p} className="bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200">
                  {p}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* List of Filtered Items */}
        <div className="mt-4 flex-1 overflow-y-auto pr-1 space-y-2 scrollbar-thin">
          {filteredMeters.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-400">
              Tidak ada data meter yang cocok dengan filter.
            </div>
          ) : (
            <>
              {visibleSidebarMeters.map((m) => {
                const isSelected = selectedMeter?.id === m.id;
                const isDone = m.status === "SELESAI";
                return (
                  <div
                    key={m.id}
                    onClick={() => handleFlyToMeter(m)}
                    className={`cursor-pointer rounded-xl border p-3 transition-all ${
                      isSelected
                        ? "border-sky-500 bg-sky-50/80 dark:bg-sky-950/30 shadow-xs"
                        : "border-slate-200 dark:border-slate-800/80 bg-slate-50/60 dark:bg-slate-800/50 hover:border-slate-300 dark:hover:border-slate-700/80 hover:bg-white dark:hover:bg-slate-800/80"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate max-w-[170px]">{m.namaPelanggan}</span>
                      <div className="flex items-center space-x-1.5">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleStartDirection(m);
                          }}
                          className="flex items-center space-x-1 rounded-lg bg-sky-100 dark:bg-sky-950/60 px-2 py-0.5 text-[10px] font-bold text-sky-700 dark:text-sky-300 hover:bg-sky-600 hover:text-white transition-all border border-sky-300 dark:border-sky-500/30"
                          title="Buat Rute Navigasi ke kWh Meter ini"
                        >
                          <Navigation className="h-2.5 w-2.5" />
                          <span>Rute</span>
                        </button>
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                            isDone
                              ? "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-500/30"
                              : "bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border-amber-300 dark:border-amber-500/30"
                          }`}
                        >
                          {m.status}
                        </span>
                      </div>
                    </div>
                    <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 flex items-center justify-between">
                      <span>ID Pel: <strong className="text-sky-600 dark:text-sky-300 font-mono font-bold">{m.idPelanggan}</strong></span>
                      <span className="font-semibold text-sky-600 dark:text-sky-400">{m.tarif} / {m.daya} VA</span>
                    </div>
                    <div className="mt-1 flex items-center justify-between text-[10px] text-slate-500 dark:text-slate-400">
                      <span>Jenis: <strong className="text-slate-700 dark:text-slate-200">{m.jenis}</strong></span>
                      <span className="text-slate-400 truncate max-w-[120px]">{m.pnj}</span>
                    </div>
                    <div className="mt-1 text-[10px] font-mono text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-950/60 px-1.5 py-0.5 rounded border border-slate-200 dark:border-slate-800/80 flex items-center justify-between">
                      <span>Lat: {coordsCache.get(m.id)?.lat.toFixed(6) ?? m.latitude}</span>
                      <span>Lng: {coordsCache.get(m.id)?.lng.toFixed(6) ?? m.longitude}</span>
                    </div>
                  </div>
                );
              })}

              {visibleCount < filteredMeters.length && (
                <button
                  onClick={() => setVisibleCount((prev) => prev + 100)}
                  className="w-full py-2.5 text-xs font-bold text-sky-600 dark:text-sky-300 bg-sky-50 dark:bg-sky-950/40 hover:bg-sky-100 dark:hover:bg-sky-900/50 rounded-xl transition-all border border-sky-300 dark:border-sky-500/30 mt-2 cursor-pointer"
                >
                  Tampilkan Lebih Banyak ({visibleCount} dari {filteredMeters.length} data)
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {/* Main Interactive Map View */}
      <div className="relative flex-1 h-full w-full">
        <div ref={mapContainerRef} className="h-full w-full bg-slate-100 dark:bg-slate-900" />

        {/* Mobile Google Maps Header & Search Bar (< lg) - Hidden during active navigation to maximize map view */}
        {!activeRoute && (
          <div className="lg:hidden absolute top-3 inset-x-3 z-[1000] flex flex-col gap-2 pointer-events-none">
          {/* Floating Search Pill */}
          <div className="pointer-events-auto flex items-center gap-2 rounded-full bg-white/95 dark:bg-slate-900/95 shadow-xl border border-slate-200 dark:border-slate-700/80 px-3.5 py-2.5 backdrop-blur-xl text-slate-800 dark:text-white">
            {/* Hamburger Menu Button */}
            {onOpenMobileMenu && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  e.preventDefault();
                  onOpenMobileMenu();
                }}
                onPointerDown={(e) => e.stopPropagation()}
                onTouchStart={(e) => e.stopPropagation()}
                className="flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center -ml-1 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 active:bg-slate-200 dark:active:bg-slate-700 rounded-full transition-all shrink-0 active:scale-90 cursor-pointer"
                aria-label="Buka Menu Navigasi"
                title="Buka Menu Navigasi"
              >
                <Menu className="h-5 w-5" />
              </button>
            )}

            {/* Search Input */}
            <div className="relative flex-1 flex items-center min-w-0">
              <Search className="h-4 w-4 text-sky-600 dark:text-sky-400 shrink-0 mr-2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Telusuri ID Pel, Nama, Lokasi..."
                className="w-full bg-transparent text-xs sm:text-sm font-medium text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none"
              />
              {searchTerm && (
                <button
                  onClick={() => setSearchTerm("")}
                  className="text-slate-400 hover:text-slate-700 dark:hover:text-white p-1"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {/* Sync status indicator */}
            {isSyncing && (
              <span className="flex h-2.5 w-2.5 relative shrink-0" title="Sinkronisasi Cloud Aktif">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-400"></span>
              </span>
            )}

            {/* Filter Detailed Button */}
            <button
              type="button"
              onClick={() => setMobileFilterModalOpen(true)}
              className={`p-1.5 rounded-full transition-all shrink-0 active:scale-95 cursor-pointer ${
                filterStatus !== "ALL" || filterPetugas !== "ALL"
                  ? "bg-sky-600 text-white shadow-xs"
                  : "text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
              }`}
              title="Filter Lengkap"
            >
              <SlidersHorizontal className="h-4 w-4" />
            </button>
          </div>

          {/* Floating Category Pills with Modern Sleek Left/Right Scroll Controls */}
          <div className="pointer-events-auto relative flex items-center w-full">
            {/* Modern Left Scroll Button with subtle gradient mask */}
            {canScrollLeft && (
              <div className="absolute left-0 z-20 flex items-center h-full pl-0.5 pr-3 bg-gradient-to-r from-white/90 dark:from-slate-950/80 via-white/50 dark:via-slate-950/40 to-transparent rounded-l-full">
                <button
                  type="button"
                  onClick={() => handleScrollChips("left")}
                  className="flex h-7 w-7 items-center justify-center rounded-full bg-white dark:bg-slate-900/95 text-slate-600 dark:text-slate-300 shadow-md border border-slate-200 dark:border-slate-700/90 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-90 transition-all cursor-pointer"
                  aria-label="Geser ke kiri"
                  title="Geser ke kiri"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
              </div>
            )}

            {/* Scrollable Chips Track (No native scrollbar) */}
            <div
              ref={chipsScrollRef}
              onScroll={updateScrollButtons}
              className="flex items-center gap-1.5 overflow-x-auto no-scrollbar scroll-smooth w-full px-1 py-1"
              style={{
                scrollbarWidth: "none",
                msOverflowStyle: "none",
                WebkitOverflowScrolling: "touch",
              }}
            >
              <button
                onClick={() => setFilterJenis("ALL")}
                className={`shrink-0 rounded-full px-3 py-1.5 text-[11px] font-bold shadow-md backdrop-blur-md transition-all flex items-center gap-1 active:scale-95 cursor-pointer ${
                  filterJenis === "ALL"
                    ? "bg-slate-800 dark:bg-slate-700 text-white shadow-xs border border-slate-700 dark:border-slate-600"
                    : "bg-white/95 dark:bg-slate-900/90 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700/80 hover:bg-slate-100 dark:hover:bg-slate-800"
                }`}
              >
                <span>Semua</span>
                <span className="text-[10px] opacity-85">({meters.length})</span>
              </button>

              <button
                onClick={() => setFilterJenis("PRA BAYAR")}
                className={`shrink-0 rounded-full px-3 py-1.5 text-[11px] font-bold shadow-md backdrop-blur-md transition-all flex items-center gap-1 active:scale-95 cursor-pointer ${
                  filterJenis === "PRA BAYAR"
                    ? "bg-sky-600 text-white shadow-xs border border-sky-400/40"
                    : "bg-white/95 dark:bg-slate-900/90 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700/80 hover:bg-slate-100 dark:hover:bg-slate-800"
                }`}
              >
                <span>⚡ Prabayar</span>
                <span className="text-[10px] opacity-85">({counts.prabayar})</span>
              </button>

              <button
                onClick={() => setFilterJenis("PASKA BAYAR")}
                className={`shrink-0 rounded-full px-3 py-1.5 text-[11px] font-bold shadow-md backdrop-blur-md transition-all flex items-center gap-1 active:scale-95 cursor-pointer ${
                  filterJenis === "PASKA BAYAR"
                    ? "bg-indigo-600 text-white shadow-xs border border-indigo-400/40"
                    : "bg-white/95 dark:bg-slate-900/90 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700/80 hover:bg-slate-100 dark:hover:bg-slate-800"
                }`}
              >
                <span>🔌 Paskabayar</span>
                <span className="text-[10px] opacity-85">({counts.paskabayar})</span>
              </button>

              <button
                onClick={() => setFilterStatus(filterStatus === "BELUM" ? "ALL" : "BELUM")}
                className={`shrink-0 rounded-full px-3 py-1.5 text-[11px] font-bold shadow-md backdrop-blur-md transition-all flex items-center gap-1 active:scale-95 cursor-pointer ${
                  filterStatus === "BELUM"
                    ? "bg-amber-600 text-white shadow-xs border border-amber-400/40"
                    : "bg-white/95 dark:bg-slate-900/90 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700/80 hover:bg-slate-100 dark:hover:bg-slate-800"
                }`}
              >
                <span>⏳ Belum ({counts.belum})</span>
              </button>

              <button
                onClick={() => setFilterStatus(filterStatus === "SELESAI" ? "ALL" : "SELESAI")}
                className={`shrink-0 rounded-full px-3 py-1.5 text-[11px] font-bold shadow-md backdrop-blur-md transition-all flex items-center gap-1 active:scale-95 cursor-pointer ${
                  filterStatus === "SELESAI"
                    ? "bg-emerald-600 text-white shadow-xs border border-emerald-400/40"
                    : "bg-white/95 dark:bg-slate-900/90 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700/80 hover:bg-slate-100 dark:hover:bg-slate-800"
                }`}
              >
                <span>✅ Selesai ({counts.selesai})</span>
              </button>

              <button
                onClick={() => setFilterStatus(filterStatus === "KENDALA" ? "ALL" : "KENDALA")}
                className={`shrink-0 rounded-full px-3 py-1.5 text-[11px] font-bold shadow-md backdrop-blur-md transition-all flex items-center gap-1 active:scale-95 cursor-pointer ${
                  filterStatus === "KENDALA"
                    ? "bg-rose-600 text-white shadow-xs border border-rose-400/40"
                    : "bg-white/95 dark:bg-slate-900/90 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700/80 hover:bg-slate-100 dark:hover:bg-slate-800"
                }`}
              >
                <span>⚠️ Kendala ({counts.kendala})</span>
              </button>

              <button
                onClick={() => setMobileListOpen(true)}
                className="shrink-0 rounded-full px-3 py-1.5 text-[11px] font-bold shadow-md bg-gradient-to-r from-sky-600 to-blue-600 text-white flex items-center gap-1 backdrop-blur-md border border-sky-400/30 active:scale-95 cursor-pointer"
              >
                <List className="h-3.5 w-3.5" />
                <span>Daftar Meter ({filteredMeters.length})</span>
              </button>
            </div>

            {/* Modern Right Scroll Button with subtle gradient mask */}
            {canScrollRight && (
              <div className="absolute right-0 z-20 flex items-center h-full pr-0.5 pl-3 bg-gradient-to-l from-white/90 dark:from-slate-950/80 via-white/50 dark:via-slate-950/40 to-transparent rounded-r-full">
                <button
                  type="button"
                  onClick={() => handleScrollChips("right")}
                  className="flex h-7 w-7 items-center justify-center rounded-full bg-white dark:bg-slate-900/95 text-slate-600 dark:text-slate-300 shadow-md border border-slate-200 dark:border-slate-700/90 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-90 transition-all cursor-pointer"
                  aria-label="Geser ke kanan"
                  title="Geser ke kanan"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>
        </div>
        )}

        {/* Mobile Google Maps style Floating Layer Switcher & Legend Toggle (Cleanly spaced below the chips) */}
        <div className="lg:hidden absolute top-32 right-3.5 z-[950] flex flex-col gap-2">
          <button
            onClick={() => setMapTileType(mapTileType === "satellite" ? "streets" : "satellite")}
            className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white/95 dark:bg-slate-900/90 text-slate-700 dark:text-white shadow-xl border border-slate-200 dark:border-slate-700/70 backdrop-blur-md active:scale-95 transition-all cursor-pointer"
            title={mapTileType === "satellite" ? "Beralih ke Peta Jalan" : "Beralih ke Satelit"}
            aria-label="Ubah Tipe Peta"
          >
            <Layers className="h-5 w-5 text-sky-600 dark:text-sky-400" />
          </button>

          <button
            onClick={() => setIsLegendOpen(!isLegendOpen)}
            className={`flex h-10 w-10 items-center justify-center rounded-2xl shadow-xl border backdrop-blur-md active:scale-95 transition-all cursor-pointer ${
              isLegendOpen
                ? "bg-sky-600 text-white border-sky-400/50 shadow-xs"
                : "bg-white/95 dark:bg-slate-900/90 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700/70 hover:text-slate-900 dark:hover:text-white"
            }`}
            title="Buka / Tutup Legenda Peta"
            aria-label="Legenda Peta"
          >
            <Info className="h-5 w-5" />
          </button>
        </div>

        {/* Map Type Control Bar (Desktop Only) */}
        <div className="hidden lg:flex absolute top-4 left-4 z-[1000] items-center space-x-1.5 rounded-2xl border border-slate-200 dark:border-slate-800/80 bg-white/95 dark:bg-slate-900/90 p-1.5 shadow-xl backdrop-blur-md">
          <button
            onClick={() => setMapTileType("satellite")}
            className={`flex items-center space-x-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition-all cursor-pointer ${
              mapTileType === "satellite"
                ? "bg-sky-600 text-white shadow-xs border border-sky-400/30"
                : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            <span>🛰️ Mode Satelit</span>
          </button>
          <button
            onClick={() => setMapTileType("streets")}
            className={`flex items-center space-x-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition-all cursor-pointer ${
              mapTileType === "streets"
                ? "bg-sky-600 text-white shadow-xs border border-sky-400/30"
                : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            <span>🗺️ Peta Jalan</span>
          </button>
        </div>

        {/* Floating Active Route / Navigation Bar (Google Maps & My Maps style - Compact & Proportional) */}
        {activeRoute && routedMeter && (
          <div className="absolute top-3 left-3 right-3 sm:left-1/2 sm:-translate-x-1/2 z-[1050] w-auto sm:w-full max-w-sm sm:max-w-md rounded-2xl border border-slate-200 dark:border-slate-700/80 bg-white/95 dark:bg-slate-900/95 p-3 sm:p-3.5 shadow-2xl backdrop-blur-xl text-slate-800 dark:text-white animate-in slide-in-from-top-3 duration-200">
            {/* Header & Travel Mode Selection */}
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800/80 pb-2">
              <div className="flex items-center space-x-1 bg-slate-100 dark:bg-slate-800/90 p-0.5 rounded-xl border border-slate-200 dark:border-slate-700/60">
                <button
                  type="button"
                  onClick={() => handleStartDirection(routedMeter, "motorcycle")}
                  className={`flex items-center space-x-1 rounded-lg px-2 py-1 text-[11px] font-bold transition-all cursor-pointer ${
                    travelMode === "motorcycle"
                      ? "bg-blue-600 text-white shadow-xs"
                      : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                  }`}
                  title="Sepeda Motor"
                >
                  <Bike className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Motor</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleStartDirection(routedMeter, "driving")}
                  className={`flex items-center space-x-1 rounded-lg px-2 py-1 text-[11px] font-bold transition-all cursor-pointer ${
                    travelMode === "driving"
                      ? "bg-blue-600 text-white shadow-xs"
                      : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                  }`}
                  title="Mobil"
                >
                  <Car className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Mobil</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleStartDirection(routedMeter, "walking")}
                  className={`flex items-center space-x-1 rounded-lg px-2 py-1 text-[11px] font-bold transition-all cursor-pointer ${
                    travelMode === "walking"
                      ? "bg-blue-600 text-white shadow-xs"
                      : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                  }`}
                  title="Jalan Kaki"
                >
                  <Footprints className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Jalan</span>
                </button>
              </div>

              <div className="flex items-center space-x-1.5">
                <button
                  type="button"
                  onClick={() => {
                    if (mapInstanceRef.current && activeRoute) {
                      const bounds = L.latLngBounds(activeRoute.coordinates);
                      mapInstanceRef.current.fitBounds(bounds, { padding: [80, 80] });
                    }
                  }}
                  className="rounded-lg bg-slate-100 dark:bg-slate-800/90 p-1.5 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
                  title="Pusatkan Rute"
                >
                  <Locate className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={clearActiveRoute}
                  className="rounded-lg bg-slate-100 dark:bg-slate-800/90 p-1.5 text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors cursor-pointer"
                  title="Tutup Navigasi"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Route Metrics (Google Maps Style Duration & Distance) */}
            <div className="mt-2 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-baseline space-x-1.5">
                  <span className="text-lg sm:text-xl font-black text-emerald-600 dark:text-emerald-400 tracking-tight">
                    {activeRoute.durationMinutes} mnt
                  </span>
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    ({activeRoute.distanceKm} km)
                  </span>
                </div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400 flex items-center space-x-1 mt-0.5 truncate">
                  <Route className="h-3 w-3 text-blue-600 dark:text-blue-400 shrink-0" />
                  <span className="truncate font-medium">
                    {activeRoute.summary || "Rute Tercepat"}
                  </span>
                </div>
              </div>

              <a
                href={(() => {
                  const rCoords = coordsCache.get(routedMeter.id) || snapToLandInBaguala(routedMeter.latitude, routedMeter.longitude, routedMeter.pnj, routedMeter.namaPelanggan, 0, routedMeter.idPelanggan || routedMeter.id);
                  return getGoogleMapsNavigationUrl(
                    userLocation?.lat || -3.6280,
                    userLocation?.lng || 128.2570,
                    rCoords.lat,
                    rCoords.lng,
                    travelMode
                  );
                })()}
                target="_blank"
                rel="noopener noreferrer"
                className="shrink-0 flex items-center space-x-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-3 py-1.5 text-xs font-bold text-white shadow-md shadow-blue-500/20 hover:from-blue-500 hover:to-indigo-500 transition-all ring-1 ring-blue-400/40 active:scale-95"
              >
                <Navigation className="h-3.5 w-3.5" />
                <span>Buka Google Maps</span>
              </a>
            </div>

            {/* Destination target preview (Compact 1-line strip) */}
            <div className="mt-2 pt-2 border-t border-slate-200 dark:border-slate-800/80 flex items-center justify-between gap-2 text-[11px]">
              <div className="flex items-center gap-1.5 min-w-0 truncate">
                <span className="h-2 w-2 rounded-full bg-blue-500 shrink-0" />
                <span className="font-bold text-slate-800 dark:text-slate-200 truncate">{routedMeter.namaPelanggan}</span>
                <span className="text-slate-500 dark:text-slate-400 font-mono text-[10px] shrink-0 truncate">
                  ID: {routedMeter.idPelanggan} {routedMeter.pnj ? `| ${routedMeter.pnj}` : ""}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setShowSteps(!showSteps)}
                className="shrink-0 flex items-center space-x-1 text-[10px] font-bold text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 py-1 px-2 rounded-lg bg-blue-50 dark:bg-blue-500/10 hover:bg-blue-100 dark:hover:bg-blue-500/20 transition-all border border-blue-200 dark:border-blue-500/20 active:scale-95 cursor-pointer"
              >
                <span>Langkah ({activeRoute.steps.length})</span>
                {showSteps ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
              </button>
            </div>

            {/* Turn-by-Turn Instruction List (Collapsible) */}
            {showSteps && activeRoute.steps.length > 0 && (
              <div className="mt-2 max-h-40 overflow-y-auto space-y-1.5 rounded-xl bg-slate-50 dark:bg-slate-950/80 p-2 border border-slate-200 dark:border-slate-800 scrollbar-thin text-xs animate-in fade-in duration-150">
                {activeRoute.steps.map((step, idx) => (
                  <div key={idx} className="flex items-start space-x-2 py-1 border-b border-slate-200 dark:border-slate-900 last:border-0 text-slate-700 dark:text-slate-300">
                    <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-blue-100 dark:bg-blue-900/60 text-[9px] font-bold text-blue-700 dark:text-blue-300 border border-blue-300 dark:border-blue-700/50">
                      {idx + 1}
                    </span>
                    <div className="flex-1 min-w-0">
                      <p className="text-[11px] leading-tight font-medium text-slate-800 dark:text-slate-200">{step.instruction}</p>
                      <span className="text-[9px] text-slate-500 dark:text-slate-400">
                        {step.distanceMeters > 0 ? `${step.distanceMeters} m` : ""}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* GPS Permission / Simulation Notice Banner */}
        {gpsErrorNotice && (
          <div className="absolute top-16 left-4 right-4 sm:left-auto sm:right-4 z-[1000] max-w-sm rounded-2xl border border-amber-300 dark:border-amber-500/40 bg-amber-50/95 dark:bg-amber-950/95 p-3.5 shadow-2xl backdrop-blur-md text-slate-800 dark:text-white text-xs animate-in fade-in slide-in-from-top-2 duration-200">
            <div className="flex items-start justify-between">
              <div className="flex items-start space-x-2">
                <span className="text-amber-500 dark:text-amber-400 text-sm">📍</span>
                <div>
                  <strong className="font-bold text-amber-900 dark:text-amber-200 block text-xs">GPS Lokasi Terdeteksi:</strong>
                  <span className="text-amber-800 dark:text-amber-100/80 text-[11px] leading-relaxed block mt-0.5">
                    {gpsErrorNotice}
                  </span>
                </div>
              </div>
              <button onClick={() => setGpsErrorNotice(null)} className="text-amber-600 dark:text-amber-400 hover:text-slate-900 dark:hover:text-white ml-2 text-xs font-bold cursor-pointer">✕</button>
            </div>
            <div className="mt-2.5 flex space-x-2">
              <button
                onClick={setSimulatedBagualaLocation}
                className="flex-1 rounded-xl bg-amber-200/60 dark:bg-amber-500/20 px-3 py-1.5 text-[11px] font-bold text-amber-900 dark:text-amber-300 hover:bg-amber-200 dark:hover:bg-amber-500/30 border border-amber-300 dark:border-amber-500/40 transition-all text-center cursor-pointer"
              >
                📍 Pakai Titik ULP Baguala (Passo)
              </button>
              <button
                onClick={() => startGpsTracking(true)}
                className="rounded-xl bg-blue-600 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-blue-700 transition-all cursor-pointer"
              >
                Coba GPS Asli
              </button>
            </div>
          </div>
        )}

        {/* Floating Map Navigation & GPS Controls (Stacked vertically without overlapping) */}
        <div
          className={`absolute right-3.5 sm:right-6 z-[1000] flex flex-col items-end space-y-2 transition-all duration-200 ${
            selectedMeter ? "bottom-[195px] sm:bottom-6" : "bottom-6"
          }`}
        >
          {/* Locate / GPS User Position Button */}
          <button
            onClick={() => {
              if (userLocation && mapInstanceRef.current) {
                mapInstanceRef.current.flyTo([userLocation.lat, userLocation.lng], 16, { duration: 0.8 });
              } else {
                startGpsTracking(true);
              }
            }}
            className="relative flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-2xl border border-slate-200 dark:border-slate-700/70 bg-white/95 dark:bg-slate-900/90 text-slate-700 dark:text-white shadow-xl backdrop-blur-md hover:bg-blue-600 hover:text-white hover:border-blue-500 transition-all group active:scale-95 cursor-pointer"
            title="Pusatkan ke Titik Lokasi Saya (GPS)"
            aria-label="Pusatkan Lokasi Saya"
          >
            <Crosshair className={`h-5 w-5 ${gpsStatus === 'active' ? 'text-blue-600 dark:text-blue-400 group-hover:text-white' : 'text-slate-500 dark:text-slate-400'}`} />
            {gpsStatus === 'active' && (
              <span className="absolute top-1.5 right-1.5 flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
              </span>
            )}
          </button>

          {/* Integrated Zoom In & Zoom Out Controls (Hidden on mobile when card is open to avoid clutter) */}
          <div className={`${selectedMeter ? "hidden sm:flex" : "flex"} flex-col rounded-2xl border border-slate-200 dark:border-slate-700/70 bg-white/95 dark:bg-slate-900/90 shadow-xl backdrop-blur-md overflow-hidden`}>
            <button
              onClick={() => {
                if (mapInstanceRef.current) {
                  mapInstanceRef.current.zoomIn();
                }
              }}
              className="flex h-9 w-10 sm:h-10 sm:w-11 items-center justify-center text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors border-b border-slate-200 dark:border-slate-800 active:scale-95 cursor-pointer"
              title="Perbesar Peta (+)"
              aria-label="Zoom In"
            >
              <Plus className="h-4 w-4" />
            </button>
            <button
              onClick={() => {
                if (mapInstanceRef.current) {
                  mapInstanceRef.current.zoomOut();
                }
              }}
              className="flex h-9 w-10 sm:h-10 sm:w-11 items-center justify-center text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors active:scale-95 cursor-pointer"
              title="Perkecil Peta (-)"
              aria-label="Zoom Out"
            >
              <Minus className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* High-Tech Legend Overlay on Map (Desktop Only) */}
        <div className="hidden lg:block absolute top-4 right-4 z-[1000] w-72 rounded-2xl border border-slate-200 dark:border-slate-800/90 bg-white/95 dark:bg-slate-900/90 p-3.5 shadow-xl backdrop-blur-md text-slate-800 dark:text-white transition-all">
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800/80 pb-2 mb-2.5">
            <div className="flex items-center space-x-2">
              <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-blue-100 dark:bg-blue-500/20 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-500/30">
                <Layers className="h-3.5 w-3.5" />
              </div>
              <h4 className="font-extrabold text-xs text-slate-900 dark:text-slate-100 tracking-wide uppercase">Legenda Peta</h4>
            </div>
            <button
              onClick={() => setIsLegendOpen(!isLegendOpen)}
              className="rounded-lg bg-slate-100 dark:bg-slate-800 p-1 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
              title={isLegendOpen ? "Sembunyikan Legenda" : "Tampilkan Legenda"}
            >
              <span className="text-xs font-bold px-1">{isLegendOpen ? "▲" : "▼"}</span>
            </button>
          </div>

          {isLegendOpen && (
            <div className="space-y-2 text-xs animate-in fade-in duration-200">
              {/* Item 1: Selesai */}
              <div className="flex items-center justify-between rounded-xl bg-slate-50 dark:bg-slate-800/60 p-2 border border-slate-200 dark:border-slate-700/50">
                <div className="flex items-center space-x-2.5">
                  <div className="relative flex h-6 w-6 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-400 to-emerald-600 shadow-xs">
                    <CheckCircle2 className="h-3.5 w-3.5 text-white" />
                  </div>
                  <div>
                    <div className="font-bold text-slate-900 dark:text-slate-100 text-[11px]">Meter SELESAI</div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400">Penggantian Tuntas</div>
                  </div>
                </div>
                <span className="rounded bg-emerald-100 dark:bg-emerald-500/20 px-1.5 py-0.5 text-[9px] font-extrabold text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/30">
                  HIJAU
                </span>
              </div>

              {/* Item Kendala */}
              <div className="flex items-center justify-between rounded-xl bg-slate-50 dark:bg-slate-800/60 p-2 border border-slate-200 dark:border-slate-700/50">
                <div className="flex items-center space-x-2.5">
                  <div className="relative flex h-6 w-6 items-center justify-center rounded-lg bg-gradient-to-br from-rose-500 to-rose-700 shadow-xs text-white font-black text-xs">
                    !
                  </div>
                  <div>
                    <div className="font-bold text-slate-900 dark:text-slate-100 text-[11px]">Meter KENDALA</div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400">Menolak / Kosong / Dll</div>
                  </div>
                </div>
                <span className="rounded bg-rose-100 dark:bg-rose-500/20 px-1.5 py-0.5 text-[9px] font-extrabold text-rose-700 dark:text-rose-400 border border-rose-200 dark:border-rose-500/30">
                  MERAH
                </span>
              </div>

              {/* Item 2: Prabayar Belum */}
              <div className="flex items-center justify-between rounded-xl bg-slate-50 dark:bg-slate-800/60 p-2 border border-slate-200 dark:border-slate-700/50">
                <div className="flex items-center space-x-2.5">
                  <div className="relative flex h-6 w-6 items-center justify-center rounded-lg bg-gradient-to-br from-sky-400 to-blue-600 shadow-xs">
                    <Zap className="h-3.5 w-3.5 text-white" />
                  </div>
                  <div>
                    <div className="font-bold text-slate-900 dark:text-slate-100 text-[11px]">Prabayar (BELUM)</div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400">Token / Pra Bayar</div>
                  </div>
                </div>
                <span className="rounded bg-sky-100 dark:bg-sky-500/20 px-1.5 py-0.5 text-[9px] font-extrabold text-sky-700 dark:text-sky-400 border border-sky-200 dark:border-sky-500/30">
                  BIRU (PR)
                </span>
              </div>

              {/* Item 3: Paskabayar Belum */}
              <div className="flex items-center justify-between rounded-xl bg-slate-50 dark:bg-slate-800/60 p-2 border border-slate-200 dark:border-slate-700/50">
                <div className="flex items-center space-x-2.5">
                  <div className="relative flex h-6 w-6 items-center justify-center rounded-lg bg-gradient-to-br from-amber-400 to-amber-600 shadow-xs">
                    <Clock className="h-3.5 w-3.5 text-white" />
                  </div>
                  <div>
                    <div className="font-bold text-slate-900 dark:text-slate-100 text-[11px]">Paskabayar (BELUM)</div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400">Pasca / Meter Tua</div>
                  </div>
                </div>
                <span className="rounded bg-amber-100 dark:bg-amber-500/20 px-1.5 py-0.5 text-[9px] font-extrabold text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-500/30">
                  KUNING (PS)
                </span>
              </div>

              {/* Item 4: Cluster */}
              <div className="flex items-center justify-between rounded-xl bg-slate-50 dark:bg-slate-800/60 p-2 border border-slate-200 dark:border-slate-700/50">
                <div className="flex items-center space-x-2.5">
                  <div className="flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br from-sky-500 to-blue-600 text-[10px] font-extrabold text-white border border-white/80 shadow-xs">
                    25
                  </div>
                  <div>
                    <div className="font-bold text-slate-900 dark:text-slate-100 text-[11px]">Cluster Titik Lokasi</div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400">Kelompok Meter Area</div>
                  </div>
                </div>
                <span className="rounded bg-sky-100 dark:bg-sky-500/20 px-1.5 py-0.5 text-[9px] font-extrabold text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-500/30">
                  CLUSTER
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Mobile Floating Legend Card (Positioned to the left of layer controls without covering them) */}
        {isLegendOpen && (
          <div className="lg:hidden absolute top-32 right-16 z-[960] w-64 rounded-2xl border border-slate-200 dark:border-slate-800/90 bg-white/95 dark:bg-slate-900/95 p-3 shadow-2xl backdrop-blur-xl text-slate-800 dark:text-white animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800/80 pb-1.5 mb-2">
              <span className="font-bold text-xs text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                <Layers className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
                Legenda Peta
              </span>
              <button
                onClick={() => setIsLegendOpen(false)}
                className="rounded-full p-1 text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="space-y-1.5 text-[11px]">
              <div className="flex items-center justify-between rounded-lg bg-slate-50 dark:bg-slate-800/60 p-1.5 border border-slate-200 dark:border-transparent">
                <span className="flex items-center gap-1.5 font-medium text-slate-800 dark:text-slate-200">
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-500"></span>
                  Meter Selesai
                </span>
                <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400">HIJAU</span>
              </div>
              <div className="flex items-center justify-between rounded-lg bg-slate-50 dark:bg-slate-800/60 p-1.5 border border-slate-200 dark:border-transparent">
                <span className="flex items-center gap-1.5 font-medium text-slate-800 dark:text-slate-200">
                  <span className="h-2.5 w-2.5 rounded-full bg-sky-500"></span>
                  Prabayar Belum
                </span>
                <span className="text-[10px] font-bold text-sky-600 dark:text-sky-400">BIRU (PR)</span>
              </div>
              <div className="flex items-center justify-between rounded-lg bg-slate-50 dark:bg-slate-800/60 p-1.5 border border-slate-200 dark:border-transparent">
                <span className="flex items-center gap-1.5 font-medium text-slate-800 dark:text-slate-200">
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-500"></span>
                  Paskabayar Belum
                </span>
                <span className="text-[10px] font-bold text-amber-600 dark:text-amber-400">KUNING (PS)</span>
              </div>
            </div>
          </div>
        )}

        {/* Selected Meter Quick Actions Overlay (Compact & Proportional for Mobile & Desktop) */}
        {selectedMeter && (
          <div className="absolute bottom-3 sm:bottom-5 left-3 right-3 sm:left-1/2 sm:-translate-x-1/2 z-[1000] w-auto sm:w-full max-w-lg rounded-2xl border border-slate-200 dark:border-slate-700/90 bg-white/95 dark:bg-slate-900/95 p-3 sm:p-4 shadow-2xl backdrop-blur-xl text-slate-800 dark:text-slate-100 animate-in fade-in slide-in-from-bottom-3 duration-200">
            {/* Mobile Sheet Drag Indicator */}
            <div className="sm:hidden -mt-0.5 mb-1.5 flex justify-center">
              <div className="w-8 h-1 bg-slate-300 dark:bg-slate-700 rounded-full" />
            </div>

            {/* Header: Badges & Close Button */}
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-1.5 min-w-0">
                <span className="rounded-md bg-sky-100 dark:bg-sky-950/70 border border-sky-300 dark:border-sky-500/30 px-2 py-0.5 text-[10px] font-bold text-sky-700 dark:text-sky-300 tracking-wide shrink-0">
                  {selectedMeter.jenis}
                </span>
                <span className="rounded-md bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700/70 px-2 py-0.5 text-[10px] font-bold text-slate-700 dark:text-slate-300 tracking-wide uppercase shrink-0">
                  {selectedMeter.gantiMeter || "METER TUA"}
                </span>
                <span
                  className={`rounded-md px-2 py-0.5 text-[10px] font-bold border shrink-0 ${
                    selectedMeter.status === "SELESAI"
                      ? "bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 border-emerald-300 dark:border-emerald-500/30"
                      : selectedMeter.status === "KENDALA"
                      ? "bg-rose-100 dark:bg-rose-950/70 text-rose-800 dark:text-rose-300 border-rose-300 dark:border-rose-500/30"
                      : "bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-500/30"
                  }`}
                >
                  {selectedMeter.status === "SELESAI"
                    ? "SELESAI"
                    : selectedMeter.status === "KENDALA"
                    ? `KENDALA${selectedMeter.kendala ? `: ${selectedMeter.kendala}` : ""}`
                    : "BELUM"}
                </span>
              </div>

              <button
                type="button"
                onClick={() => setSelectedMeter(null)}
                className="text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 p-1 rounded-lg transition-colors cursor-pointer"
                title="Tutup Detail"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Customer Name & Identification */}
            <div className="mt-1.5">
              <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white tracking-tight truncate leading-tight">
                {selectedMeter.namaPelanggan}
              </h3>
              <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400 font-medium truncate">
                ID Pel: <span className="text-sky-600 dark:text-sky-300 font-bold font-mono">{selectedMeter.idPelanggan}</span>{" "}
                <span className="text-slate-300 dark:text-slate-600">|</span> No Meter:{" "}
                <span className="text-slate-700 dark:text-slate-200 font-semibold">{selectedMeter.noMeterLama || selectedMeter.jenis}</span>
              </p>
            </div>

            {/* Compact Details Grid */}
            <div className="mt-2 grid grid-cols-2 sm:grid-cols-4 gap-1.5 rounded-xl border border-slate-200 dark:border-slate-800/80 bg-slate-50 dark:bg-slate-800/60 p-2 text-[11px] text-slate-700 dark:text-slate-300">
              <div className="min-w-0">
                <span className="text-[9px] uppercase font-bold text-slate-500 dark:text-slate-400 block leading-tight">Tarif / Daya</span>
                <span className="text-slate-900 dark:text-white font-bold truncate block">{selectedMeter.tarif} / {selectedMeter.daya} VA</span>
              </div>
              <div className="min-w-0">
                <span className="text-[9px] uppercase font-bold text-slate-500 dark:text-slate-400 block leading-tight">Petugas</span>
                <span className="text-slate-900 dark:text-white font-bold truncate block">
                  {selectedMeter.status === "SELESAI" ? (selectedMeter.petugas || "-") : "-"}
                </span>
              </div>
              <div className="min-w-0">
                <span className="text-[9px] uppercase font-bold text-slate-500 dark:text-slate-400 block leading-tight">Stand Bongkar</span>
                <span className="text-slate-900 dark:text-white font-bold truncate block">{selectedMeter.standBongkar || "0 kWh"}</span>
              </div>
              <div className="min-w-0">
                <span className="text-[9px] uppercase font-bold text-slate-500 dark:text-slate-400 block leading-tight">Lokasi / PNJ</span>
                <span className="text-slate-900 dark:text-white font-bold uppercase truncate block">{selectedMeter.pnj || "-"}</span>
              </div>
            </div>

            {/* Actions Grid */}
            {(() => {
              const selCoords = coordsCache.get(selectedMeter.id) || snapToLandInBaguala(selectedMeter.latitude, selectedMeter.longitude, selectedMeter.pnj, selectedMeter.namaPelanggan, 0, selectedMeter.idPelanggan || selectedMeter.id);
              const mLat = selCoords.lat;
              const mLng = selCoords.lng;
              const distKm = (userLocation && !isNaN(mLat) && !isNaN(mLng))
                ? calculateHaversineDistanceKm(userLocation.lat, userLocation.lng, mLat, mLng)
                : null;

              return (
                <div className="mt-2.5 grid grid-cols-2 sm:grid-cols-4 gap-1.5 border-t border-slate-200 dark:border-slate-800/80 pt-2">
                  <button
                    type="button"
                    onClick={() => handleStartDirection(selectedMeter)}
                    disabled={isCalculatingRoute}
                    className="flex items-center justify-center space-x-1 rounded-xl bg-gradient-to-r from-sky-600 to-blue-600 px-2 py-2 text-xs font-bold text-white shadow-xs hover:from-sky-500 hover:to-blue-500 border border-sky-400/30 transition-all disabled:opacity-50 active:scale-95 cursor-pointer"
                  >
                    <Navigation className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">
                      {isCalculatingRoute
                        ? "Menghitung..."
                        : `Rute ${distKm !== null ? `(${distKm.toFixed(1)} km)` : ""}`}
                    </span>
                  </button>

                  <a
                    href={getGoogleMapsNavigationUrl(
                      userLocation?.lat || -3.6280,
                      userLocation?.lng || 128.2570,
                      mLat,
                      mLng,
                      travelMode
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-center space-x-1 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-100 dark:bg-slate-800 px-2 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700/80 hover:text-slate-900 dark:hover:text-white transition-all shadow-xs active:scale-95 cursor-pointer"
                    title="Buka Navigasi Langsung di Google Maps"
                  >
                    <ExternalLink className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400 shrink-0" />
                    <span className="truncate">Google Maps</span>
                  </a>

                  <button
                    type="button"
                    onClick={() => {
                      if (selectedMeter.status === "SELESAI") {
                        handleMarkBelum(selectedMeter);
                      } else {
                        handleInitiateMarkSelesai(selectedMeter);
                      }
                    }}
                    className={`flex items-center justify-center space-x-1 rounded-xl px-2 py-2 text-xs font-bold transition-all shadow-xs active:scale-95 cursor-pointer ${
                      selectedMeter.status === "SELESAI"
                        ? "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 hover:text-slate-900 dark:hover:text-white border border-slate-300 dark:border-slate-700"
                        : "bg-emerald-600 text-white hover:bg-emerald-500 border border-emerald-400/30 shadow-emerald-950/50"
                    }`}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">
                      {selectedMeter.status === "SELESAI" ? "Tandai BELUM" : "Tandai SELESAI"}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onSelectForDocument(selectedMeter)}
                    className="flex items-center justify-center space-x-1 rounded-xl bg-blue-600 px-2 py-2 text-xs font-bold text-white shadow-xs hover:bg-blue-500 border border-blue-400/30 transition-all active:scale-95 cursor-pointer"
                  >
                    <FileText className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">Cetak PK</span>
                  </button>
                </div>
              );
            })()}
          </div>
        )}

        {/* Petugas Selection Modal Dialog when marking as SELESAI */}
        {meterToComplete && (
          <div className="fixed inset-0 z-[2000] flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs animate-in fade-in duration-200">
            <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 shadow-2xl border border-slate-200 dark:border-slate-700 overflow-hidden text-slate-800 dark:text-slate-100 animate-in zoom-in-95 duration-200">
              {/* Header */}
              <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-5 py-4 text-slate-900 dark:text-white">
                <div className="flex items-center space-x-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 ring-1 ring-emerald-500/40">
                    <UserCheck className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-extrabold tracking-tight text-slate-900 dark:text-white">Pilih Petugas Ganti Meter</h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">Tentukan petugas pelaksana untuk menandai SELESAI</p>
                  </div>
                </div>
                <button
                  onClick={() => setMeterToComplete(null)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Customer Info Card */}
              <div className="p-5 space-y-4">
                <div className="rounded-xl border border-sky-200 dark:border-sky-500/30 bg-sky-50/70 dark:bg-sky-950/40 p-3.5 text-xs text-slate-700 dark:text-slate-200">
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold text-slate-900 dark:text-white text-sm">{meterToComplete.namaPelanggan}</span>
                    <span className="rounded bg-sky-100 dark:bg-sky-500/20 border border-sky-300 dark:border-sky-400/30 px-2 py-0.5 text-[10px] font-bold text-sky-700 dark:text-sky-300">
                      {meterToComplete.jenis}
                    </span>
                  </div>
                  <div className="mt-1.5 grid grid-cols-2 gap-2 text-[11px] text-slate-600 dark:text-slate-300">
                    <div>
                      ID Pel: <strong className="text-sky-600 dark:text-sky-300 font-mono font-bold">{meterToComplete.idPelanggan}</strong>
                    </div>
                    <div>
                      Tarif/Daya: <strong className="text-slate-900 dark:text-white">{meterToComplete.tarif} / {meterToComplete.daya} VA</strong>
                    </div>
                    <div>
                      Meter Lama: <span className="font-mono text-slate-800 dark:text-slate-200">{meterToComplete.noMeterLama || "-"}</span>
                    </div>
                    <div className="truncate">
                      Lokasi/PNJ: <span className="text-slate-800 dark:text-slate-200 font-medium">{meterToComplete.pnj || "-"}</span>
                    </div>
                  </div>
                </div>

                {/* Petugas Selection */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                      <User className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />
                      Petugas Pelaksana Ganti Meter <span className="text-rose-500 dark:text-rose-400">*</span>
                    </label>
                    <span className="text-[10px] text-slate-500 dark:text-slate-400 font-medium">Klik nama atau pilih dropdown</span>
                  </div>

                  {/* Quick Pick Pills / Grid */}
                  <div className="grid grid-cols-4 sm:grid-cols-4 gap-1.5 max-h-36 overflow-y-auto p-1 bg-slate-50 dark:bg-slate-950/60 rounded-xl border border-slate-200 dark:border-slate-800">
                    {PETUGAS_LIST.map((pet) => {
                      const isSelected = selectedPetugasForCompletion === pet;
                      return (
                        <button
                          key={pet}
                          type="button"
                          onClick={() => setSelectedPetugasForCompletion(pet)}
                          className={`px-2 py-1.5 rounded-lg text-xs font-bold transition-all text-center flex items-center justify-center cursor-pointer ${
                            isSelected
                              ? "bg-sky-600 text-white shadow-xs ring-2 ring-sky-400/50 scale-[1.02]"
                              : "bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700/80 hover:bg-slate-100 dark:hover:bg-slate-700 hover:text-slate-900 dark:hover:text-white"
                          }`}
                        >
                          {pet}
                        </button>
                      );
                    })}
                  </div>

                  {/* Dropdown Select Alternative */}
                  <div className="mt-2 flex items-center gap-2">
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">Pilihan Terpilih:</span>
                    <select
                      value={selectedPetugasForCompletion}
                      onChange={(e) => setSelectedPetugasForCompletion(e.target.value as PetugasName)}
                      className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-bold text-slate-900 dark:text-white focus:border-sky-500 focus:outline-none focus:ring-1 focus:ring-sky-500"
                    >
                      {PETUGAS_LIST.map((p) => (
                        <option key={p} value={p}>
                          Petugas: {p}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Menu Kendala */}
                <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                      <AlertTriangle className={`h-3.5 w-3.5 ${selectedKendala !== "NONE" ? "text-rose-500" : "text-amber-500"}`} />
                      Kendala (Pilih jika penggantian terkendala)
                    </label>
                    <span className="text-[10px] text-slate-500 dark:text-slate-400 font-medium">Opsional</span>
                  </div>

                  <select
                    value={selectedKendala}
                    onChange={(e) => setSelectedKendala(e.target.value)}
                    className={`w-full rounded-xl border px-3 py-2 text-xs font-bold transition-all ${
                      selectedKendala !== "NONE"
                        ? "border-rose-400 dark:border-rose-500/60 bg-rose-50 dark:bg-rose-950/60 text-rose-800 dark:text-rose-200 ring-2 ring-rose-400/30"
                        : "border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200"
                    }`}
                  >
                    <option value="NONE">— Tanpa Kendala (Ganti Meter Selesai) —</option>
                    {KENDALA_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Optional inputs */}
                <div className="grid grid-cols-2 gap-3 pt-1">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      No. Meter Baru <span className="text-slate-400 dark:text-slate-500 font-normal">(Opsional)</span>
                    </label>
                    <input
                      type="text"
                      value={customNoMeterBaru}
                      onChange={(e) => setCustomNoMeterBaru(e.target.value)}
                      placeholder="Contoh: 37119200481"
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-mono text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:border-sky-500 focus:outline-none focus:ring-1 focus:ring-sky-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Stand Bongkar <span className="text-slate-400 dark:text-slate-500 font-normal">(Opsional)</span>
                    </label>
                    <input
                      type="text"
                      value={customStandBongkar}
                      onChange={(e) => setCustomStandBongkar(e.target.value)}
                      placeholder="Contoh: 04891 kWh"
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-mono text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:border-sky-500 focus:outline-none focus:ring-1 focus:ring-sky-500"
                    />
                  </div>
                </div>
              </div>

              {/* Footer Actions */}
              <div className="flex items-center justify-end space-x-2.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/80 px-5 py-3.5">
                <button
                  type="button"
                  onClick={() => setMeterToComplete(null)}
                  className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleConfirmMarkSelesai}
                  className={`flex items-center space-x-2 rounded-xl px-4 py-2.5 text-xs font-bold text-white shadow-md transition-all cursor-pointer ${
                    selectedKendala !== "NONE"
                      ? "bg-rose-600 hover:bg-rose-500 shadow-rose-950/50 border border-rose-400/30"
                      : "bg-emerald-600 hover:bg-emerald-500 shadow-emerald-950/50 border border-emerald-400/30"
                  }`}
                >
                  {selectedKendala !== "NONE" ? (
                    <>
                      <AlertTriangle className="h-4 w-4" />
                      <span>Simpan & Tandai KENDALA ({selectedPetugasForCompletion})</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="h-4 w-4" />
                      <span>Simpan & Tandai SELESAI ({selectedPetugasForCompletion})</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Mobile Google Maps Bottom Sheet Drawer for Meter List */}
        {mobileListOpen && (
          <div className="lg:hidden fixed inset-x-0 bottom-0 top-16 z-[1200] flex flex-col bg-white dark:bg-slate-900 rounded-t-3xl shadow-2xl border-t border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 animate-in slide-in-from-bottom duration-200">
            {/* Grab Handle */}
            <div className="pt-3 pb-1 flex justify-center cursor-pointer" onClick={() => setMobileListOpen(false)}>
              <div className="w-12 h-1.5 bg-slate-300 dark:bg-slate-700 rounded-full" />
            </div>

            {/* Header */}
            <div className="px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <List className="h-4 w-4 text-sky-600 dark:text-sky-400" />
                  Daftar Meter ({filteredMeters.length})
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">Ketuk meter untuk memusatkan peta ke lokasinya</p>
              </div>
              <button
                onClick={() => setMobileListOpen(false)}
                className="p-1.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* List */}
            <div className="flex-1 overflow-y-auto p-3 space-y-2">
              {filteredMeters.length === 0 ? (
                <div className="py-12 text-center text-xs text-slate-500 dark:text-slate-400">
                  Tidak ada data meter yang cocok dengan filter.
                </div>
              ) : (
                <>
                  {visibleSidebarMeters.map((m) => {
                    const isSelected = selectedMeter?.id === m.id;
                    const isDone = m.status === "SELESAI";
                    return (
                      <div
                        key={m.id}
                        onClick={() => {
                          handleFlyToMeter(m);
                          setMobileListOpen(false);
                        }}
                        className={`cursor-pointer rounded-2xl border p-3 transition-all active:scale-98 ${
                          isSelected
                            ? "border-sky-500 bg-sky-50 dark:bg-sky-950/40 shadow-xs"
                            : "border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 hover:border-slate-300 dark:hover:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-slate-900 dark:text-white truncate max-w-[180px]">{m.namaPelanggan}</span>
                          <span
                            className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${
                              isDone
                                ? "bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 border-emerald-300 dark:border-emerald-500/30"
                                : "bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-500/30"
                            }`}
                          >
                            {m.status}
                          </span>
                        </div>
                        <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 flex items-center justify-between">
                          <span>ID Pel: <strong className="text-sky-600 dark:text-sky-300 font-mono">{m.idPelanggan}</strong></span>
                          <span className="font-semibold text-sky-600 dark:text-sky-400">{m.tarif} / {m.daya} VA</span>
                        </div>
                        <div className="mt-1 text-[10px] text-slate-500 dark:text-slate-400 flex items-center justify-between">
                          <span>Jenis: <strong className="text-slate-700 dark:text-slate-300">{m.jenis}</strong></span>
                          <span className="truncate max-w-[140px] text-slate-500 dark:text-slate-400">{m.pnj}</span>
                        </div>
                      </div>
                    );
                  })}
                  {visibleCount < filteredMeters.length && (
                    <button
                      onClick={() => setVisibleCount((prev) => prev + 100)}
                      className="w-full py-2.5 text-xs font-bold text-sky-600 dark:text-sky-400 bg-slate-100 dark:bg-slate-800 rounded-xl mt-2 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 cursor-pointer"
                    >
                      Tampilkan Lebih Banyak ({visibleCount} dari {filteredMeters.length})
                    </button>
                  )}
                </>
              )}
            </div>
          </div>
        )}

        {/* Mobile Filter Sheet Modal */}
        {mobileFilterModalOpen && (
          <div className="lg:hidden fixed inset-0 z-[1300] flex items-end sm:items-center justify-center bg-slate-950/75 p-0 sm:p-4 backdrop-blur-xs animate-in fade-in duration-200">
            <div className="w-full sm:max-w-md bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-3xl p-5 shadow-2xl border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 animate-in slide-in-from-bottom sm:zoom-in-95 duration-200">
              <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
                <div className="flex items-center space-x-2">
                  <SlidersHorizontal className="h-4 w-4 text-sky-600 dark:text-sky-400" />
                  <h3 className="font-bold text-sm text-slate-900 dark:text-white">Filter Data Meter</h3>
                </div>
                <button
                  onClick={() => setMobileFilterModalOpen(false)}
                  className="p-1 rounded-full text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="mt-4 space-y-3.5 text-xs">
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase mb-1.5">Status Penggantian</label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {["ALL", "SELESAI", "BELUM"].map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setFilterStatus(st)}
                        className={`py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                          filterStatus === st
                            ? "bg-sky-600 text-white border-sky-500 shadow-xs"
                            : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-700 hover:text-slate-900 dark:hover:text-white"
                        }`}
                      >
                        {st === "ALL" ? "Semua" : st === "SELESAI" ? "✓ Selesai" : "! Belum"}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase mb-1.5">Petugas Lapangan</label>
                  <select
                    value={filterPetugas}
                    onChange={(e) => setFilterPetugas(e.target.value)}
                    className="w-full p-2.5 text-xs border border-slate-300 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                  >
                    <option value="ALL">Semua Petugas</option>
                    {PETUGAS_LIST.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase mb-1.5">Jenis Layanan</label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {[
                      { val: "ALL", label: "Semua" },
                      { val: "PRA BAYAR", label: "⚡ Prabayar" },
                      { val: "PASKA BAYAR", label: "🔌 Paskabayar" },
                    ].map((item) => (
                      <button
                        key={item.val}
                        type="button"
                        onClick={() => setFilterJenis(item.val)}
                        className={`py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                          filterJenis === item.val
                            ? "bg-sky-600 text-white border-sky-500 shadow-xs"
                            : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-700 hover:text-slate-900 dark:hover:text-white"
                        }`}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="mt-6 flex space-x-2">
                <button
                  type="button"
                  onClick={() => {
                    setFilterStatus("ALL");
                    setFilterPetugas("ALL");
                    setFilterJenis("ALL");
                    setSearchTerm("");
                  }}
                  className="flex-1 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
                >
                  Reset
                </button>
                <button
                  type="button"
                  onClick={() => setMobileFilterModalOpen(false)}
                  className="flex-1 py-2.5 rounded-xl bg-sky-600 text-xs font-bold text-white hover:bg-sky-500 shadow-md shadow-sky-600/30 transition-all cursor-pointer"
                >
                  Terapkan ({filteredMeters.length})
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
