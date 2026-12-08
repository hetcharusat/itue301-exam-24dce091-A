# SwiftParcel assets

The owner requested images, animations and reusable design artifacts. The images are AI-generated illustrative artwork, not documentary photographs of a SwiftParcel facility. No customer, shipping address, endorsement or real operational metric is represented.

## Parcel still life

- Original: `design/source/parcel-still-life.png`.
- Runtime: `frontend/public/assets/parcel-still-life.webp` and `parcel-still-life-640.webp`.
- Created with the built-in ImageGen tool on 08 December 2026.
- Brief: photographic still life of kraft parcels with rust tape and a grey courier bag on a graphite packing bench. Natural side light, tactile cardboard, no people, logos or readable addresses.
- WebP files are resized/encoded derivatives of that original. The larger file is used for desktop sign-in; the compact source serves narrow layouts.
- `BrandPhoto` owns image dimensions, responsive sources and alt text. The compact crop supports booking without interrupting the form.

## Interface assets

- `frontend/public/assets/favicon.svg`: geometric parcel icon, authored as editable SVG.
- `frontend/public/assets/design-tokens.css`: shared colors, spacing, radii, font stacks and timings.
- `frontend/public/design-system.html`: browser-viewable design sheet with status and motion examples. Its examples are explicitly labeled and make no API calls.
- `frontend/src/components/BookingReceipt.jsx`: reusable success receipt driven by the actual saved parcel.
- `frontend/src/enhancements.css`: image presentation, tracking disclosure and motion implementation.

## Motion

The checkmark is drawn once after server confirmation. The receipt stub reveals once. Tracking detail uses a short grid expansion, and its control rotates a chevron to show the open state. A saving indicator is bounded and is present only while a request is pending. Reduced-motion rules remove spatial/drawing effects while keeping the final state visible. No new animation package is installed.

## Customer-first UX components

Impeccable init confirms customers are the primary audience and code-first is the chosen workflow. PRODUCT.md stores product truth; .impeccable/config.json stores that workflow choice; .impeccable/surfaces/customer-workspace.md scopes the customer experience.

BookingSteps is a real Route/Parcel/Review step indicator, not decoration. DeliveryStages maps the actual parcel status to icons and concise labels. ParcelLoading reserves a recognizable parcel-row layout while API data is fetched. visual-ux.css handles these controls, service selection, weight shortcuts and responsive action grouping. The design pack includes these component sources and the guided customer pages.

The owner chose the route-board landing composition in the Impeccable decision page. LandingPage implements its actual quote form at /welcome. RouteComposer is shared by the initial route step and in-place Review editing; useBookingMorph uses native View Transitions when available and a bounded Web Animations fallback. A 30-minute session draft connects the landing quote to booking through sign-in. The source sketch and direction contract are development references, not public operational data.
