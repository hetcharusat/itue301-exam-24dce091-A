export default function BrandPhoto({ compact = false }) {
  return <figure className={`brand-photo ${compact ? 'brand-photo-compact' : ''}`}>
    <img src="/assets/parcel-still-life.webp" srcSet="/assets/parcel-still-life-640.webp 640w, /assets/parcel-still-life.webp 1122w" sizes={compact ? '(min-width: 960px) 320px, 100vw' : '(min-width: 960px) 48vw, 100vw'} width="1122" height="1402" fetchpriority={compact ? 'auto' : 'high'} loading={compact ? 'lazy' : 'eager'} alt="Illustrative still life of parcels sealed with rust-coloured tape beside a courier bag."/>
    <figcaption>SwiftParcel <span>Illustrative artwork</span></figcaption>
  </figure>;
}
