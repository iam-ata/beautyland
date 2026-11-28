import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  AuditLogEntry,
  NotFoundLogEntry,
  RevisionEntityKind,
  RevisionSnapshot,
  TrashEntityType,
  TrashItem,
  WebhookDeliveryLog,
} from '@/types';
import { getNowShamsiLabel } from '@/utils/formatters';

const MAX_NOT_FOUND_LOGS = 200;
const MAX_WEBHOOK_LOGS = 150;
const MAX_AUDIT_LOGS = 300;
const MAX_REVISIONS_PER_TARGET = 10;
const MAX_REVISIONS_TOTAL = 60;

interface OpsActivityState {
  trashItems: TrashItem[];
  notFoundLogs: NotFoundLogEntry[];
  webhookLogs: WebhookDeliveryLog[];
  auditLogs: AuditLogEntry[];
  revisions: RevisionSnapshot[];

  moveToTrash: (item: {
    entityType: TrashEntityType;
    originalId: string;
    title: string;
    subtitle?: string;
    deletedBy?: string;
    snapshot: unknown;
  }) => TrashItem;
  removeTrashEntry: (trashId: string) => void;
  emptyTrash: () => void;

  recordNotFoundHit: (path: string, referrer?: string) => void;
  clearNotFoundPath: (path: string) => void;
  clearAllNotFoundLogs: () => void;

  appendWebhookLog: (log: WebhookDeliveryLog) => void;
  clearWebhookLogs: () => void;

  recordAudit: (entry: Omit<AuditLogEntry, 'id' | 'createdAt'>) => void;
  clearAuditLogs: () => void;

  saveRevision: (
    rev: Omit<RevisionSnapshot, 'id' | 'savedAt'>
  ) => RevisionSnapshot | null;
  clearRevisionsForTarget: (entityKind: RevisionEntityKind, entityId: string) => void;
}

export const useOpsActivityStore = create<OpsActivityState>()(
  persist(
    (set, get) => ({
      trashItems: [],
      notFoundLogs: [],
      webhookLogs: [],
      auditLogs: [],
      revisions: [],

      moveToTrash: (item) => {
        const entry: TrashItem = {
          id: `tr-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          entityType: item.entityType,
          originalId: item.originalId,
          title: item.title,
          subtitle: item.subtitle,
          deletedAt: getNowShamsiLabel(),
          deletedBy: item.deletedBy || 'مدیر سیستم',
          snapshot: item.snapshot,
        };
        set((state) => ({
          trashItems: [entry, ...state.trashItems],
        }));
        return entry;
      },

      removeTrashEntry: (trashId) =>
        set((state) => ({
          trashItems: state.trashItems.filter((t) => t.id !== trashId),
        })),

      emptyTrash: () => set({ trashItems: [] }),

      recordNotFoundHit: (rawPath, referrer) => {
        const cleanPath = rawPath.split('?')[0].trim() || '/';
        if (cleanPath.startsWith('/admin')) return;
        const now = getNowShamsiLabel();
        set((state) => {
          const existing = state.notFoundLogs.find((n) => n.path === cleanPath);
          if (existing) {
            return {
              notFoundLogs: state.notFoundLogs
                .map((n) =>
                  n.path === cleanPath
                    ? {
                        ...n,
                        hits: n.hits + 1,
                        lastHitAt: now,
                        lastReferrer: referrer ?? n.lastReferrer,
                      }
                    : n
                )
                .sort((a, b) => b.hits - a.hits),
            };
          }
          const created: NotFoundLogEntry = {
            path: cleanPath,
            hits: 1,
            firstHitAt: now,
            lastHitAt: now,
            lastReferrer: referrer,
          };
          return {
            notFoundLogs: [created, ...state.notFoundLogs].slice(0, MAX_NOT_FOUND_LOGS),
          };
        });
      },

      clearNotFoundPath: (path) =>
        set((state) => ({
          notFoundLogs: state.notFoundLogs.filter((n) => n.path !== path),
        })),

      clearAllNotFoundLogs: () => set({ notFoundLogs: [] }),

      appendWebhookLog: (log) =>
        set((state) => ({
          webhookLogs: [log, ...state.webhookLogs].slice(0, MAX_WEBHOOK_LOGS),
        })),

      clearWebhookLogs: () => set({ webhookLogs: [] }),

      recordAudit: (entry) =>
        set((state) => ({
          auditLogs: [
            {
              ...entry,
              id: `aud-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
              createdAt: getNowShamsiLabel(),
            },
            ...state.auditLogs,
          ].slice(0, MAX_AUDIT_LOGS),
        })),

      clearAuditLogs: () => set({ auditLogs: [] }),

      saveRevision: (rev) => {
        const current = get().revisions;
        const serializedIncoming = JSON.stringify(rev.snapshot);
        const latestSameTarget = current.find(
          (r) => r.entityKind === rev.entityKind && r.entityId === rev.entityId
        );
        if (latestSameTarget && JSON.stringify(latestSameTarget.snapshot) === serializedIncoming) {
          return null;
        }
        const entry: RevisionSnapshot = {
          ...rev,
          id: `rev-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          savedAt: getNowShamsiLabel(),
        };
        const withNew = [entry, ...current];
        const targetCountSeen: Record<string, number> = {};
        const perTargetCapped = withNew.filter((item) => {
          const key = `${item.entityKind}:${item.entityId}`;
          targetCountSeen[key] = (targetCountSeen[key] || 0) + 1;
          return targetCountSeen[key] <= MAX_REVISIONS_PER_TARGET;
        });
        set({
          revisions: perTargetCapped.slice(0, MAX_REVISIONS_TOTAL),
        });
        return entry;
      },

      clearRevisionsForTarget: (entityKind, entityId) =>
        set((state) => ({
          revisions: state.revisions.filter(
            (r) => !(r.entityKind === entityKind && r.entityId === entityId)
          ),
        })),
    }),
    {
      name: 'beauty-land-activity-v1',
    }
  )
);
