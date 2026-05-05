import { Link } from 'react-router-dom';
import { MapPin, Star, ArrowRight } from 'lucide-react';

export default function NGOCard({ ngo }) {
  return (
    <Link
      to={`/ngos/${ngo._id}`}
      id={`ngo-card-${ngo._id}`}
      className="group bg-white rounded-2xl p-6 border border-blue-50 hover:border-blue-200 hover:shadow-xl hover:shadow-blue-100 transition-all duration-300 block"
    >
      {/* Header */}
      <div className="flex justify-between items-start mb-5">
        <div className="w-14 h-14 bg-blue-50 rounded-2xl flex items-center justify-center overflow-hidden border border-blue-100 flex-shrink-0">
          {ngo.logo
            ? <img src={ngo.logo} className="w-full h-full object-cover" alt="logo" />
            : <span className="text-2xl font-black text-blue-600">{ngo.name?.[0] || 'N'}</span>}
        </div>

        {/* Trust Score Ring */}
        <div className="relative w-14 h-14 flex-shrink-0">
          <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
            <circle cx="50" cy="50" fill="transparent" r="40" stroke="rgba(219,234,254,1)" strokeWidth="8" />
            <circle
              cx="50" cy="50" fill="transparent" r="40"
              stroke="#2563EB"
              strokeDasharray="251.2"
              strokeDashoffset={251.2 - (251.2 * (ngo.trustScore || 0)) / 100}
              strokeLinecap="round"
              strokeWidth="8"
            />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center text-xs font-black text-blue-700">
            {ngo.trustScore || 0}
          </div>
        </div>
      </div>

      {/* Badges */}
      <div className="flex items-center gap-2 mb-2 flex-wrap">
        <span className="px-2.5 py-0.5 bg-blue-50 rounded-full text-[10px] font-bold uppercase tracking-wide text-blue-600 border border-blue-100">
          {ngo.category}
        </span>
        {ngo.verificationStatus === 'verified' && (
          <span className="px-2.5 py-0.5 bg-green-50 rounded-full text-[10px] font-bold text-green-600 border border-green-100">
            ✓ Verified
          </span>
        )}
        {ngo.isFlagged && (
          <span className="px-2.5 py-0.5 bg-red-50 rounded-full text-[10px] font-bold text-red-500 border border-red-100">
            ⚠ Flagged
          </span>
        )}
      </div>

      {/* Name */}
      <h3 className="text-lg font-bold text-slate-900 group-hover:text-blue-700 transition-colors line-clamp-1 mb-1">
        {ngo.name}
      </h3>

      {/* Description */}
      <p className="text-slate-500 text-sm leading-relaxed mb-5 line-clamp-2 min-h-[40px]">
        {ngo.description}
      </p>

      {/* Footer */}
      <div className="flex items-center justify-between text-sm border-t border-blue-50 pt-4">
        <div className="flex items-center gap-1">
          <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
          <span className="font-semibold text-slate-700">{ngo.avgRating || 0}</span>
          <span className="text-slate-400 text-xs">({ngo.ratingCount || 0})</span>
        </div>
        <div className="flex items-center gap-1 text-slate-400">
          <MapPin className="w-3.5 h-3.5" />
          <span className="text-xs">{ngo.address?.city || 'India'}</span>
        </div>
      </div>

      {ngo.donations?.totalAmount > 0 && (
        <div className="mt-3 text-xs font-bold text-blue-600 bg-blue-50 rounded-lg px-3 py-1.5 text-center border border-blue-100">
          ₹{ngo.donations.totalAmount.toLocaleString('en-IN')} raised
        </div>
      )}
    </Link>
  );
}
