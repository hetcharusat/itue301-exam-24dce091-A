const KEY = 'swiftparcel-booking-draft';
export function readBookingDraft() {
  try {
    const draft = JSON.parse(sessionStorage.getItem(KEY));
    if (!draft || !Number.isFinite(draft.savedAt) || Date.now() - draft.savedAt > 30 * 60 * 1000 || !/^[a-f\d]{24}$/i.test(draft.originHubId) ||
      typeof draft.destinationCity !== 'string' || !draft.destinationCity.trim() || draft.destinationCity.length > 100 ||
      !Number.isFinite(Number(draft.weightKg)) || Number(draft.weightKg) < .1 || Number(draft.weightKg) > 30 ||
      !['standard', 'express'].includes(draft.serviceType)) return null;
    return draft;
  } catch { return null; }
}
export function saveBookingDraft(draft) { sessionStorage.setItem(KEY, JSON.stringify({ ...draft, savedAt: Date.now() })); }
export function clearBookingDraft() { sessionStorage.removeItem(KEY); }
