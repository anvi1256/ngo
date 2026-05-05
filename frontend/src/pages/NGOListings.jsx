import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ngoAPI } from '../services/api';
import NGOCard from '../components/NGOCard';
import { Spinner, EmptyState } from '../components/UI';
import { Search, SlidersHorizontal, ChevronLeft, ChevronRight } from 'lucide-react';

const CATEGORIES = ['Education', 'Healthcare', 'Environment', 'Women Empowerment', 'Child Welfare', 'Animal Welfare', 'Disaster Relief', 'Food & Hunger', 'Rural Development', 'Arts & Culture', 'Other'];
const SORT_OPTIONS = [
  { value: '-trustScore', label: 'Highest Trust' },
  { value: '-avgRating', label: 'Best Rated' },
  { value: '-createdAt', label: 'Newest' },
  { value: 'name', label: 'Name A–Z' },
];

export default function NGOListings() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [ngos, setNgos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [showFilters, setShowFilters] = useState(false);

  const search = searchParams.get('search') || '';
  const category = searchParams.get('category') || '';
  const verificationStatus = searchParams.get('verificationStatus') || '';
  const sortBy = searchParams.get('sortBy') || '-trustScore';
  const minTrustScore = searchParams.get('minTrustScore') || '0';
  const page = parseInt(searchParams.get('page')) || 1;

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const params = { page, limit: 9, sortBy };
        if (search) params.search = search;
        if (category) params.category = category;
        if (verificationStatus) params.verificationStatus = verificationStatus;
        if (minTrustScore !== '0') params.minTrustScore = minTrustScore;

        const { data } = await ngoAPI.getAll(params);
        setNgos(data.data || []);
        setPagination(data.pagination || {});
      } catch (e) {
        console.error(e);
        setNgos([]);
      } finally {
        setLoading(false);
      }
    })();
  }, [search, category, verificationStatus, sortBy, page]);

  const updateParam = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value); else next.delete(key);
    next.delete('page');
    setSearchParams(next);
  };

  const setPage = (p) => {
    const next = new URLSearchParams(searchParams);
    next.set('page', p);
    setSearchParams(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-black text-slate-900">Explore NGOs</h1>
          {pagination.total > 0 && (
            <p className="text-slate-500 text-sm mt-1">{pagination.total} organizations found</p>
          )}
        </div>
        <button
          className="pill flex items-center gap-2"
          onClick={() => setShowFilters(!showFilters)}
        >
          <SlidersHorizontal className="w-4 h-4" />
          Filters
        </button>
      </div>

      {/* Search + Filters Bar */}
      <div className="glass-card p-4 mb-6">
        {/* Search */}
        <div className="relative mb-4">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
          <input
            id="ngo-search"
            type="text"
            placeholder="Search NGOs..."
            defaultValue={search}
            onKeyDown={(e) => e.key === 'Enter' && updateParam('search', e.target.value)}
            onBlur={(e) => search !== e.target.value && updateParam('search', e.target.value)}
            className="input-field pl-10"
          />
        </div>

        {/* Filters row */}
        <div className={`flex flex-wrap gap-3 ${showFilters ? '' : 'hidden sm:flex'}`}>
          <select
            id="filter-category"
            value={category}
            onChange={(e) => updateParam('category', e.target.value)}
            className="input-field flex-1 min-w-[160px]"
          >
            <option value="">All Categories</option>
            {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>

          <select
            id="filter-status"
            value={verificationStatus}
            onChange={(e) => updateParam('verificationStatus', e.target.value)}
            className="input-field flex-1 min-w-[160px]"
          >
            <option value="">All Statuses</option>
            <option value="verified">Verified ✓</option>
            <option value="pending">Pending ⏳</option>
            <option value="rejected">Rejected ✕</option>
          </select>

          <select
            id="filter-sort"
            value={sortBy}
            onChange={(e) => updateParam('sortBy', e.target.value)}
            className="input-field flex-1 min-w-[160px]"
          >
            {SORT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>

          <div className="flex-1 min-w-[200px] flex flex-col justify-center gap-1">
            <label className="text-xs text-slate-500 font-medium">Min Trust Score: {minTrustScore}</label>
            <input
              type="range"
              min="0"
              max="100"
              step="5"
              value={minTrustScore}
              onChange={(e) => updateParam('minTrustScore', e.target.value)}
              className="w-full accent-teal-500"
            />
          </div>

          {(search || category || verificationStatus || minTrustScore !== '0') && (
            <button
              onClick={() => setSearchParams({})}
              className="btn-secondary text-sm"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Results Grid */}
      {loading ? (
        <div className="flex justify-center py-24">
          <Spinner size="lg" />
        </div>
      ) : ngos.length === 0 ? (
        <EmptyState
          icon="🔍"
          title="No NGOs found"
          subtitle="Try adjusting your filters or search query."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {ngos.map((ngo) => (
            <NGOCard key={ngo._id} ngo={ngo} />
          ))}
        </div>
      )}

      {/* Pagination */}
      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-center gap-3 mt-10">
          <button
            onClick={() => setPage(page - 1)}
            disabled={!pagination.hasPrevPage}
            className="btn-secondary py-2 px-3 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="text-slate-500 text-sm">
            Page {pagination.page} of {pagination.totalPages}
          </span>
          <button
            onClick={() => setPage(page + 1)}
            disabled={!pagination.hasNextPage}
            className="btn-secondary py-2 px-3 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}
