// Wires the visitor log to Google with the shared dashboard service account (secrets read at runtime).
import { VISITOR_LOG_SHEET_ID } from 'astro:env/server';
import { appendVisit, logVisitWith, type VisitEvent } from './visitLog';
import { googleTokenGetter } from './google';

function configuredAppend(): ((e: VisitEvent) => Promise<void>) | null {
  const getToken = googleTokenGetter();
  if (!getToken || !VISITOR_LOG_SHEET_ID) return null;
  return (e) => appendVisit(e, { sheetId: VISITOR_LOG_SHEET_ID!, fetch, getToken });
}

export const logVisit = (e: VisitEvent): Promise<void> => logVisitWith(e, configuredAppend());
