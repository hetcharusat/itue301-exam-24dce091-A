# SwiftParcel

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

The primary audience is first-time customers booking parcels and checking delivery status. The owner confirmed this on 08 December 2026. Delivery agents and administrators use separate operational workspaces.

## Product Purpose

Let a customer book a courier parcel and understand its current delivery stage without contacting an agent. Success means a new user can choose an origin hub, destination, weight and service, review the charge, save a booking and find its tracking ID and current status.

## Operating Context

This is an ITUE301 Set A practical project for roll number 24DCE091, batch 5CE2-A. Customers sign in or register. Agents advance delivery statuses and manage hub availability. Admin access uses a separate protected route. All parcel data comes from the Express API and MongoDB; demonstration accounts and parcels are synthetic.

## Capabilities and Constraints

- React/Vite frontend, Express backend, MongoDB/Mongoose database. Preserve the existing required collection names and schema validations.
- JWT authentication, bcrypt password hashing, protected client routes and backend role checks. Public registration creates only customer accounts.
- Booking fields: origin hub, destination city, weight 0.1-30 kg and standard/express service.
- Charge: round((50 + 20 * weightKg) * (express ? 1.5 : 1)). The server calculates the authoritative charge.
- Delivery stages: booked, in-transit, out-for-delivery, delivered; cancellation is allowed only while booked.
- Customer parcel filtering is local after fetching. Cancel updates only the returned record. AgentPanel remains lazy-loaded.
- The owner subsequently requested the route-board landing as the default at /; /welcome remains an alias. Login is now /login. A quote draft passes through sign-in into Review; no booking is saved until confirmation.
- Route editing on Review is an in-place draft with Save and Cancel. Native shared-surface transitions have a fallback and reduced-motion alternative.
- The API has no delivery-date estimates, live GPS coordinates, parcel photos or payment processing. Do not imply these exist.
- Keep empty, loading, error and success states; accessible names, visible focus and keyboard/touch controls remain necessary.
- The owner requested brief verification rather than repeated test runs.

## Brand Commitments

Keep SwiftParcel minimal and professional. The owner rejected generic AI styling and requested useful imagery, animation and reusable design artifacts. The latest direction is more visual, easy for an ordinary first-time user to understand, with less reliance on explanatory text. Use short action labels with icons rather than unexplained icon-only controls.

## Evidence on Hand

The original practical brief, implementation source, prior API measurements and integration test results are in the project. These predate later UI refinements and must not be presented as fresh verification. design/ contains AI-generated illustrative parcel artwork and asset provenance; it is not evidence of an actual SwiftParcel facility. No customer testimonials, shipping guarantees, GPS data or real operational performance claims are supplied.

## Open Decisions

Public hosting, GitHub publication and faculty submission are not complete. The exact faculty-requested screenshots and final report still need to reflect the final implementation. Do not store passwords or connection credentials in product context or public source.
