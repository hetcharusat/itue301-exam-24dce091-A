# Bruno screenshot requests

The site runs at http://localhost:5173/. The API base URL is http://localhost:4000/api/v1.

Start from the project folder: `npm run dev`. Do not reseed the existing database just to take screenshots.

## 1. Customer login

POST http://localhost:4000/api/v1/auth/login
Content-Type: application/json

```json
{"email":"customer@swiftparcel.test","password":"YOUR_CUSTOMER_PASSWORD"}
```

For the current Atlas account, take the password from the private teacher handoff. Public example credentials apply only to a fresh local database. Copy `token` from the response. Use Auth > Bearer in Bruno for the following parcel requests.

## 2. Get an operational hub

GET http://localhost:4000/api/v1/hubs

Copy `_id` from a hub with `isOperational: true`.

## 3. Create parcel: screenshot HTTP 201

POST http://localhost:4000/api/v1/parcels
Authorization: Bearer YOUR_CUSTOMER_TOKEN
Content-Type: application/json

```json
{"originHubId":"PASTE_OPERATIONAL_HUB_ID","destinationCity":"Mumbai","weightKg":2,"serviceType":"express"}
```

Expected: HTTP 201 and charge 135. Capture URL, status and response body. This creates a real demonstration parcel.

## 4. Duplicate email: screenshot HTTP 409

POST http://localhost:4000/api/v1/auth/register
Content-Type: application/json

```json
{"name":"Exam Demo","email":"customer@swiftparcel.test","password":"SwiftParcelDemo!2026"}
```

Expected: HTTP 409 because that email is already registered. This does not change its existing password.

## 5. Cache MISS and HIT

GET http://localhost:4000/api/v1/hubs

Wait at least 60 seconds since the cache was populated, send once and screenshot response Headers with `X-Cache: MISS`. Send immediately again and capture `X-Cache: HIT`. Include the response time in both shots. Do not use browser requests to `/hubs` between the two captures.

## 6. Other captures

For the customer screenshot, open http://localhost:5173/my-parcels after login.
For lazy loading, sign in as agent, open DevTools > Network, select Slow 3G, disable cache, then open http://localhost:5173/agent and capture the AgentPanel chunk request.
The build and notification-log evidence is already included in the Word report. Add a Compass/Atlas screenshot of the created Parcel document in the last placeholder.

The assignment names Postman. These slots are labeled Bruno at the owner's request; confirm the examiner accepts the alternative API client.
