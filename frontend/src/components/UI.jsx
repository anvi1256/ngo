// Trust score ring SVG component
export function TrustScoreRing({ score = 0, size = 72, strokeWidth = 6 }) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress = Math.min(Math.max(score, 0), 100);
  const offset = circumference - (progress / 100) * circumference;

  const getColor = (s) => {
    if (s >= 75) return '#10B981'; // green
    if (s >= 50) return '#F59E0B'; // amber
    if (s >= 25) return '#F97316'; // orange
    return '#EF4444'; // red
  };

  const color = getColor(progress);

  return (
    <div className="trust-ring-container" title={`Trust Score: ${score}/100`}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <defs>
          <linearGradient id={`ring-grad-${score}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={color} stopOpacity="1" />
            <stop offset="100%" stopColor="#93C5FD" stopOpacity="0.8" />
          </linearGradient>
        </defs>
        {/* Track */}
        <circle
          cx={size / 2} cy={size / 2} r={radius}
          fill="none"
          stroke="rgba(37,99,235,0.08)"
          strokeWidth={strokeWidth}
        />
        {/* Progress */}
        <circle
          cx={size / 2} cy={size / 2} r={radius}
          fill="none"
          stroke={`url(#ring-grad-${score})`}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          style={{ transition: 'stroke-dashoffset 1s ease' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-bold text-sm" style={{ color }}>{score}</span>
        <span className="text-[8px] text-slate-500">/ 100</span>
      </div>
    </div>
  );
}

// Verification status badge
export function VerificationBadge({ status }) {
  if (status === 'verified') {
    return <span className="badge badge-verified">✓ Verified</span>;
  }
  if (status === 'rejected') {
    return <span className="badge badge-rejected">✕ Rejected</span>;
  }
  return <span className="badge badge-pending">⏳ Pending</span>;
}

// Flag indicator
export function FlagBadge({ isFlagged, reason }) {
  if (!isFlagged) return null;
  return (
    <span className="badge badge-flagged" title={reason}>
      ⚠ Flagged
    </span>
  );
}

// Star Rating display
export function StarRating({ rating = 0, count = 0, size = 'sm' }) {
  const textSize = size === 'sm' ? 'text-xs' : 'text-sm';
  return (
    <div className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((star) => (
        <svg
          key={star}
          className={`${size === 'sm' ? 'w-3 h-3' : 'w-4 h-4'}`}
          fill={star <= Math.round(rating) ? '#F59E0B' : 'rgba(245,158,11,0.2)'}
          viewBox="0 0 20 20"
        >
          <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
        </svg>
      ))}
      <span className={`${textSize} text-slate-500`}>{rating.toFixed(1)} ({count})</span>
    </div>
  );
}

// Loading spinner
export function Spinner({ size = 'md' }) {
  const sizeClass = size === 'sm' ? 'w-4 h-4' : size === 'lg' ? 'w-12 h-12' : 'w-8 h-8';
  return (
    <div className={`${sizeClass} border-2 border-blue-500 border-t-transparent rounded-full animate-spin`} />
  );
}

// Empty state
export function EmptyState({ icon = '🔍', title = 'Nothing found', subtitle = '' }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="text-5xl mb-4">{icon}</div>
      <h3 className="text-xl font-semibold text-slate-600 mb-2">{title}</h3>
      {subtitle && <p className="text-gray-500 max-w-xs">{subtitle}</p>}
    </div>
  );
}

// Fraud Score indicator
export function FraudScoreIndicator({ score = 0 }) {
  const getLevel = (s) => {
    if (s < 20) return { label: 'Low Risk', color: '#10B981' };
    if (s < 50) return { label: 'Medium Risk', color: '#F59E0B' };
    return { label: 'High Risk', color: '#EF4444' };
  };
  const { label, color } = getLevel(score);
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 h-1.5 rounded-full bg-blue-50">
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{ width: `${score}%`, background: color }}
        />
      </div>
      <span className="text-xs font-medium" style={{ color }}>{label}</span>
    </div>
  );
}

// Transparency Score Bar
export function TransparencyScoreBar({ score = 0 }) {
  const getLevel = (s) => {
    if (s >= 70) return { label: 'Highly Transparent', color: '#3B82F6' }; // blue-500
    if (s >= 40) return { label: 'Partially Transparent', color: '#8B5CF6' }; // violet-500
    return { label: 'Low Transparency', color: '#9CA3AF' }; // gray-400
  };
  const { label, color } = getLevel(Math.min(Math.max(score, 0), 100));
  return (
    <div className="flex flex-col gap-1 w-full shrink-0">
      <div className="flex justify-between items-end">
        <span className="text-xs text-slate-500 font-medium tracking-wide uppercase">Transparency</span>
        <span className="text-sm font-bold" style={{ color }}>{score}<span className="text-[10px] text-gray-500">/100</span></span>
      </div>
      <div className="h-2 rounded-full bg-slate-900/5 overflow-hidden border border-white/5">
        <div
          className="h-full rounded-full transition-all duration-1000 ease-out"
          style={{ width: `${score}%`, background: color }}
        />
      </div>
      <span className="text-[10px] text-right" style={{ color }}>{label}</span>
    </div>
  );
}

// Trust Badge Tag
export function TrustBadgeGroup({ badges = [] }) {
  if (!badges || badges.length === 0) return null;
  
  const styleMap = {
    teal: 'bg-blue-500/10 border-blue-500/20 text-blue-600',
    amber: 'bg-amber-500/10 border-amber-500/20 text-amber-600',
    blue: 'bg-blue-500/10 border-blue-500/20 text-blue-600',
    indigo: 'bg-indigo-500/10 border-indigo-500/20 text-indigo-600',
    green: 'bg-green-500/10 border-green-500/20 text-green-600',
    orange: 'bg-orange-500/10 border-orange-500/20 text-orange-600',
    red: 'bg-red-500/10 border-red-500/20 text-red-600 font-bold',
  };

  return (
    <div className="flex gap-2 flex-wrap">
      {badges.map((badge, idx) => {
        const bdg = typeof badge === 'string' ? { label: badge, color: 'blue', description: '' } : badge;
        return (
          <span
            key={idx}
            title={bdg.description}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border shadow-sm cursor-help transition-all hover:bg-slate-900/10 ${styleMap[bdg.color] || styleMap.blue}`}
          >
            {bdg.icon && <span>{bdg.icon}</span>}
            <span className="drop-shadow-sm">{bdg.label}</span>
          </span>
        );
      })}
    </div>
  );
}

// Govt Badge indicator
export function GovtBadge({ verified }) {
  if (!verified) return null;
  return (
    <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gradient-to-r from-indigo-500/10 to-blue-500/10 border border-indigo-500/20 text-indigo-300 text-xs font-semibold shadow-inner" title="Registered with official Govt database">
      <span className="text-sm">🏛️</span>
      <span className="tracking-wide">Govt. Verified</span>
    </div>
  );
}

