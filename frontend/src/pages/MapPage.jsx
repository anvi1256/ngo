import { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { ngoAPI } from '../services/api';
import { VerificationBadge } from '../components/UI';
import { Link } from 'react-router-dom';
import { Locate, Search } from 'lucide-react';
import toast from 'react-hot-toast';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});

const CATEGORIES = ['All', 'Education', 'Health', 'Environment', 'Women Empowerment', 'Child Welfare', 'Animal Welfare', 'Rural Development'];

// Helper component to fly map to user location
function FlyTo({ coords }) {
  const map = useMap();
  useEffect(() => { if (coords) map.flyTo(coords, 11, { duration: 1.5 }); }, [coords]);
  return null;
}

export default function MapPage() {
  const [ngos, setNgos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState('All');
  const [status, setStatus] = useState('');
  const [userCoords, setUserCoords] = useState(null);
  const [radius, setRadius] = useState(10);
  const [nearbyMode, setNearbyMode] = useState(false);
  const CENTER = [20.5937, 78.9629]; // India center

  useEffect(() => {
    fetchNGOs();
  }, [category, status]);

  const fetchNGOs = async () => {
    setLoading(true);
    try {
      const params = { limit: 100 };
      if (category !== 'All') params.category = category;
      if (status) params.verificationStatus = status;
      const { data } = await ngoAPI.getAll(params);
      setNgos((data.data || []).filter((n) => n.location?.coordinates?.[0] !== 0));
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const fetchNearby = async () => {
    if (!userCoords) return toast.error('Location not available');
    setLoading(true);
    setNearbyMode(true);
    try {
      const params = { lat: userCoords[0], lng: userCoords[1], radius, limit: 50 };
      if (category !== 'All') params.category = category;
      if (status) params.verificationStatus = status;
      const { data } = await ngoAPI.getNearby(params);
      setNgos((data.data || []).filter((n) => n.location?.coordinates?.[0] !== 0));
      toast.success(`Found ${data.data?.length || 0} NGOs within ${radius} km`);
    } catch (e) {
      toast.error('Failed to fetch nearby NGOs');
    } finally {
      setLoading(false);
    }
  };

  const getMyLocation = () => {
    if (!navigator.geolocation) return toast.error('Geolocation not supported');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserCoords([pos.coords.latitude, pos.coords.longitude]);
        toast.success('Location found!');
      },
      () => toast.error('Could not get your location')
    );
  };

  return (
    <div className="flex flex-col h-[calc(100vh-64px)]">
      {/* Controls Bar */}
      <div className="glass border-b border-white/5 px-4 py-3 flex flex-wrap items-center gap-3">
        <div className="flex gap-2 flex-wrap">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => { setCategory(cat); setNearbyMode(false); }}
              className={`pill text-xs ${category === cat ? 'active' : ''}`}
            >
              {cat}
            </button>
          ))}
        </div>
        <div className="ml-auto flex items-center gap-3 flex-wrap">
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="input-field py-1.5 text-xs w-36"
          >
            <option value="">All Statuses</option>
            <option value="verified">Verified</option>
            <option value="pending">Pending</option>
          </select>
          <div className="flex items-center gap-2">
            <input
              type="number"
              value={radius}
              onChange={(e) => setRadius(e.target.value)}
              className="input-field py-1.5 text-xs w-20"
              placeholder="km"
              min="1"
              max="100"
            />
            <span className="text-xs text-slate-500">km</span>
          </div>
          <button onClick={getMyLocation} className="btn-secondary py-1.5 text-xs">
            <Locate className="w-3.5 h-3.5" />
            My Location
          </button>
          <button onClick={fetchNearby} disabled={!userCoords} className="btn-primary py-1.5 text-xs disabled:opacity-40">
            <Search className="w-3.5 h-3.5" />
            Nearby
          </button>
        </div>
      </div>

      {/* Map */}
      <div className="flex-1 relative">
        {loading && (
          <div className="absolute inset-0 z-[999] flex items-center justify-center bg-slate-900/20">
            <div className="glass-card px-6 py-4 text-teal-400 font-medium text-sm">Loading NGOs…</div>
          </div>
        )}
        <MapContainer
          center={CENTER}
          zoom={5}
          style={{ height: '100%', width: '100%' }}
        >
          <TileLayer
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            attribution='© <a href="https://openstreetmap.org">OpenStreetMap</a>'
          />
          {userCoords && <FlyTo coords={userCoords} />}
          {ngos.map((ngo) => {
            const [lng, lat] = ngo.location.coordinates;
            return (
              <Marker key={ngo._id} position={[lat, lng]}>
                <Popup maxWidth={280}>
                  <div className="p-1">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-bold text-sm leading-tight">{ngo.name}</h3>
                      <span className="badge badge-category text-[10px] flex-shrink-0">{ngo.trustScore}</span>
                    </div>
                    <div className="flex items-center gap-1.5 mt-1.5 mb-2">
                      <VerificationBadge status={ngo.verificationStatus} />
                      <span className="text-[11px]">{ngo.category}</span>
                    </div>
                    <p className="text-[11px] opacity-70 mb-2 line-clamp-2">{ngo.description}</p>
                    <Link
                      to={`/ngos/${ngo._id}`}
                      className="text-teal-400 text-[11px] font-medium hover:underline"
                    >
                      View Details →
                    </Link>
                  </div>
                </Popup>
              </Marker>
            );
          })}
        </MapContainer>

        {/* Legend */}
        <div className="absolute bottom-4 left-4 z-[999] glass-card px-3 py-2 text-xs text-slate-500">
          {ngos.length} NGOs shown {nearbyMode ? `within ${radius}km` : 'across India'}
        </div>
      </div>
    </div>
  );
}
