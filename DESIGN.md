# SwiftParcel interface

Owner direction: minimal and professional; remove the generic AI styling in the first version. This is a courier task interface for booking parcels and checking delivery states.

Dial: ENERGY 1 / RHYTHM 2 / MOTION 2. The owner explicitly requested imagery, animation and reusable design assets after the simplification pass.

Restrained ink and white palette, with rust on primary actions. One system sans family carries the interface. Tracking identifiers use platform monospace because they are identifiers users compare and copy. Operational screens avoid promotional heroes, illustrated maps, metric tiles, heading eyebrows and ornamental progress bars. The requested /welcome landing page uses the user's chosen full-width route board and a working quote form.

A compact shipment ledger presents destination, actual status, tracking ID, origin, weight, service and charge. ParcelCard remains reusable and becomes a flat row. Status pills communicate actual state; the express label is required by the brief. Dividers separate records. Whitespace separates tasks. Shadows are reserved for an interrupting confirmation dialog.

The customer-first refinement uses functional icons with short labels. Booking has three real steps: Route, Parcel and Review. Completed steps can be revisited without losing input. Weight shortcuts and service prices provide direct choices. The parcel list has selectable All/Active/Delivered filters, visible Track buttons and an icon-based delivery-stage view. No icon-only mystery navigation or fabricated map is introduced.

Navigation retains customer and agent destinations and adds the requested admin access. On narrow screens, destination and status stay together and metadata wraps below. Controls retain visible labels, focus indicators and 44px interaction targets.

Booking remains a direct form and charge summary. Sign-in pairs the focused form with an editorial parcel still life. The image is AI-generated illustrative artwork, not a photograph of a real SwiftParcel facility. It appears on sign-in and in a compact booking crop, never between operational records. Use responsive WebP sources, explicit dimensions and no lazy loading for the sign-in image. The original PNG and generation notes live in design/.

Copy names actions and data without delivery-time or security promises. Existing empty, loading and error behavior remains. A text wordmark is paired with a small geometric parcel icon from the existing icon family. Its purpose is courier recognition at small sizes, not ornament on every surface.

## Motion thesis

- Focal moment: after a confirmed booking, a single check stroke draws and a receipt perforation opens once. This acknowledges the server's successful save, not an optimistic booking.
- Continuity: tracking details expand directly below a selected parcel, retaining the surrounding list context. No route-page entrances or list staggers delay the task.
- Feedback: radio selection, button presses, inline notices and disclosure chevrons transition in 150-240ms. A short saving indicator runs only while a request is pending. No ambient motion, parallax or autoplay loop.
- Budget: CSS and the existing React runtime only; no animation dependency or large canvas. The focal sequence lasts under 700ms and runs once per confirmation.
- Reduced motion: remove stroke drawing, spatial movement and expansion transitions; keep the final check, labels, notices and selected-state colors immediately visible.

The latest booking refinement uses native View Transitions for shared step-panel and route-surface bounds, with a short Web Animations fallback and immediate reduced-motion updates. Edit route expands within Review and works on a draft; Save applies it, Cancel preserves the original route. The active booking-step marker moves between the actual stages. This is a route diagram, never a GPS or geographic map.

## Design deliverables

The reusable token sheet and component examples are in frontend/public/design-system.html. They show real design values and labeled sample states, not invented business metrics. Asset provenance is documented in design/ASSETS.md. frontend/public/assets/design-tokens.css is the shared source for colors, spacing, typography and easing.
