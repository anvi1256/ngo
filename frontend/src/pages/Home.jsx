import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ngoAPI } from '../services/api';
import { Spinner, EmptyState } from '../components/UI';
import { Search, MapPin, TrendingUp, Shield, Users, Star, ArrowRight, CheckCircle } from 'lucide-react';

const CATEGORIES = ['All NGOs', 'Education', 'Health', 'Environment', 'Women', 'Children'];

const STATS = [
  { value: '2,400+', label: 'NGOs Verified', icon: Shield },
  { value: '50K+', label: 'Donations Made', icon: TrendingUp },
  { value: '98%', label: 'Trust Rate', icon: CheckCircle },
];

export default function Home() {
  const [featured, setFeatured] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState('All NGOs');
  const [search, setSearch] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    (async () => {
      try {
        const params = { verificationStatus: 'verified', limit: 6, sortBy: '-trustScore' };
        if (activeCategory !== 'All NGOs') params.category = activeCategory;
        const { data } = await ngoAPI.getAll(params);
        setFeatured(data.data || []);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    })();
  }, [activeCategory]);

  const handleSearch = (e) => {
    e.preventDefault();
    navigate(`/ngos?search=${encodeURIComponent(search)}`);
  };

  return (
    <main className="pt-20 bg-[#F0F7FF] text-slate-900 min-h-screen">

      {/* ===== HERO ===== */}
      <section className="relative px-6 py-24 lg:py-36 overflow-hidden">
        {/* Decorative blobs */}
        <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-blue-200/30 blur-[140px] rounded-full translate-x-1/3 -translate-y-1/3 pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-blue-300/20 blur-[100px] rounded-full -translate-x-1/3 translate-y-1/3 pointer-events-none" />

        <div className="max-w-screen-xl mx-auto relative z-10">
          <div className="flex flex-col items-center text-center max-w-4xl mx-auto space-y-8">
            {/* Badge */}
            <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-blue-50 border border-blue-200 rounded-full text-blue-700 text-sm font-semibold animate-fadeInUp">
              <span className="w-2 h-2 bg-blue-500 rounded-full animate-pulse" />
              India's #1 NGO Verification Platform
            </div>

            <h1 className="text-5xl lg:text-7xl font-extrabold tracking-tight leading-tight animate-fadeInUp delay-100">
              Discover & Trust{' '}
              <span className="gradient-text">NGOs Near You</span>
            </h1>

            <p className="text-xl text-slate-600 max-w-2xl leading-relaxed animate-fadeInUp delay-200">
              The ultimate verification platform ensuring transparency and impact for every donation you make. Browse verified non-profits with total clarity.
            </p>

            {/* Search Bar */}
            <form onSubmit={handleSearch} className="w-full max-w-3xl mt-4 bg-white rounded-2xl shadow-xl shadow-blue-100 border border-blue-100 flex flex-col md:flex-row gap-0 items-stretch overflow-hidden animate-fadeInUp delay-300">
              <div className="flex flex-1 items-center gap-3 px-5 py-4">
                <Search className="w-5 h-5 text-blue-400 flex-shrink-0" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="bg-transparent border-none outline-none text-slate-900 placeholder:text-slate-400 w-full font-medium text-sm"
                  placeholder="Search NGO name, location, keyword…"
                  type="text"
                />
              </div>
              <div className="h-px md:h-auto md:w-px bg-blue-100" />
              <div className="flex flex-1 items-center gap-3 px-5 py-4">
                <MapPin className="w-5 h-5 text-blue-400 flex-shrink-0" />
                <select
                  className="bg-transparent border-none outline-none text-slate-700 w-full font-medium text-sm appearance-none cursor-pointer"
                  value={activeCategory}
                  onChange={(e) => setActiveCategory(e.target.value)}
                >
                  {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <button type="submit" className="btn-primary m-2 rounded-xl px-8 text-sm font-bold tracking-wide">
                Search
              </button>
            </form>

            {/* Quick links */}
            <div className="flex items-center gap-6 text-sm text-slate-500 animate-fadeInUp delay-300">
              <span>Popular:</span>
              {['Education', 'Health', 'Environment'].map(cat => (
                <button key={cat} onClick={() => navigate(`/ngos?category=${cat}`)} className="text-blue-600 hover:text-blue-800 font-medium hover:underline transition-all">
                  {cat}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ===== STATS BAR ===== */}
      <section className="px-6 py-14 bg-white border-y border-blue-50">
        <div className="max-w-screen-xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-8">
          {STATS.map(({ value, label, icon: Icon }) => (
            <div key={label} className="flex flex-col items-center text-center gap-2 group">
              <div className="w-12 h-12 rounded-2xl bg-blue-50 border border-blue-100 flex items-center justify-center mb-1 group-hover:bg-blue-100 transition-all">
                <Icon className="w-5 h-5 text-blue-600" />
              </div>
              <div className="text-4xl font-black text-slate-900 tracking-tight">{value}</div>
              <div className="text-blue-600 font-semibold text-sm uppercase tracking-widest">{label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* ===== CATEGORY FILTER ===== */}
      <section className="px-6 py-10">
        <div className="max-w-screen-xl mx-auto flex flex-wrap justify-center gap-3">
          {CATEGORIES.map(cat => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={`px-6 py-2.5 rounded-full text-sm font-semibold transition-all border ${
                activeCategory === cat
                  ? 'bg-blue-600 text-white border-blue-600 shadow-lg shadow-blue-200'
                  : 'bg-white text-slate-600 border-blue-100 hover:border-blue-300 hover:text-blue-700'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </section>

      {/* ===== FEATURED NGOs ===== */}
      <section className="px-6 py-16">
        <div className="max-w-screen-xl mx-auto">
          <div className="flex justify-between items-end mb-10">
            <div className="space-y-1">
              <p className="text-sm font-bold text-blue-600 uppercase tracking-widest">Top Verified</p>
              <h2 className="text-4xl font-black tracking-tight">Featured NGOs</h2>
              <p className="text-slate-500">Top verified organizations making real impact.</p>
            </div>
            <Link to="/ngos" className="hidden sm:flex items-center gap-2 text-blue-600 font-bold hover:text-blue-800 transition-all group">
              View All <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>

          {loading ? (
            <div className="flex justify-center py-16"><Spinner size="lg" /></div>
          ) : featured.length === 0 ? (
            <EmptyState title="No NGOs found" subtitle="Try a different category." />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {featured.map((ngo) => (
                <div
                  key={ngo._id}
                  className="group bg-white rounded-2xl p-6 border border-blue-50 hover:border-blue-200 hover:shadow-xl hover:shadow-blue-100 transition-all duration-300"
                >
                  <div className="flex justify-between items-start mb-5">
                    <div className="w-14 h-14 bg-blue-50 rounded-2xl flex items-center justify-center overflow-hidden border border-blue-100">
                      {ngo.logo
                        ? <img src={ngo.logo} className="w-full h-full object-cover" alt="logo" />
                        : <span className="text-2xl font-black text-blue-600">{ngo.name[0]}</span>}
                    </div>
                    {/* Trust Score Ring */}
                    <div className="relative w-14 h-14">
                      <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                        <circle cx="50" cy="50" fill="transparent" r="40" stroke="rgba(219,234,254,1)" strokeWidth="8" />
                        <circle
                          cx="50" cy="50" fill="transparent" r="40"
                          stroke="#2563EB"
                          strokeDasharray="251.2"
                          strokeDashoffset={251.2 - (251.2 * (ngo.trustScore || 0)) / 100}
                          strokeLinecap="round" strokeWidth="8"
                        />
                      </svg>
                      <div className="absolute inset-0 flex items-center justify-center text-xs font-black text-blue-700">{ngo.trustScore || 0}</div>
                    </div>
                  </div>

                  <div className="mb-3">
                    <div className="flex items-center gap-2 mb-2 flex-wrap">
                      <span className="px-2.5 py-0.5 bg-blue-50 rounded-full text-[10px] font-bold uppercase tracking-wide text-blue-600 border border-blue-100">
                        {ngo.category}
                      </span>
                      {ngo.verificationStatus === 'verified' && (
                        <span className="px-2.5 py-0.5 bg-green-50 rounded-full text-[10px] font-bold text-green-600 border border-green-100">✓ Verified</span>
                      )}
                    </div>
                    <h3 className="text-lg font-bold text-slate-900 group-hover:text-blue-700 transition-colors line-clamp-1">{ngo.name}</h3>
                  </div>

                  <p className="text-slate-500 text-sm leading-relaxed mb-5 line-clamp-2">{ngo.description}</p>

                  <div className="flex items-center justify-between mb-5 text-sm">
                    <div className="flex items-center gap-1">
                      <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                      <span className="font-bold text-slate-800">{ngo.avgRating || 0}</span>
                      <span className="text-slate-400">({ngo.ratingCount || 0})</span>
                    </div>
                    <div className="flex items-center gap-1 text-slate-400">
                      <MapPin className="w-3.5 h-3.5" />
                      <span>{ngo.address?.city || 'India'}</span>
                    </div>
                  </div>

                  <Link
                    to={`/ngos/${ngo._id}`}
                    className="btn-primary w-full text-xs font-bold tracking-wide"
                  >
                    Learn More <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              ))}
            </div>
          )}

          <div className="mt-8 text-center sm:hidden">
            <Link to="/ngos" className="btn-secondary text-sm">View All NGOs</Link>
          </div>
        </div>
      </section>

      {/* ===== CTA SECTION ===== */}
      <section className="px-6 py-20 bg-white">
        <div className="max-w-screen-xl mx-auto">
          <div className="rounded-3xl bg-gradient-to-br from-blue-600 to-blue-500 p-12 lg:p-20 text-center text-white relative overflow-hidden">
            <div className="absolute top-0 right-0 w-96 h-96 bg-white/5 rounded-full translate-x-1/3 -translate-y-1/3" />
            <div className="absolute bottom-0 left-0 w-64 h-64 bg-white/5 rounded-full -translate-x-1/3 translate-y-1/3" />
            <div className="relative z-10">
              <p className="text-blue-200 text-sm font-bold uppercase tracking-widest mb-3">Start Today</p>
              <h2 className="text-4xl lg:text-5xl font-black tracking-tight mb-5">Ready to make a verified impact?</h2>
              <p className="text-blue-100 text-lg mb-10 max-w-2xl mx-auto leading-relaxed">
                Join thousands of donors who trust our verification engine to ensure their contributions reach those truly in need.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Link to="/register" className="px-10 py-4 bg-white text-blue-700 font-black rounded-2xl hover:bg-blue-50 transition-all shadow-xl active:scale-95">
                  Register NGO
                </Link>
                <Link to="/ngos" className="px-10 py-4 bg-blue-700 text-white font-black rounded-2xl border border-blue-400 hover:bg-blue-800 transition-all active:scale-95">
                  Start Donating
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
