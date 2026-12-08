export default function ParcelLoading() {
  return <div className="parcel-loading" role="status"><span className="sr-only">Loading your parcels…</span>{[0, 1, 2].map(row => <div key={row} className="skeleton-row" aria-hidden="true"><span className="skeleton-icon"/><div><span className="skeleton-line wide"/><span className="skeleton-line short"/></div><span className="skeleton-tag"/></div>)}</div>;
}
