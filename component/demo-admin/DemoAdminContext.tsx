"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import type { Destination } from "@/lib/api/destinations";
import {
  createInitialDemoActivities,
  createInitialDemoDestinations,
  createInitialDemoLoginSessions,
  createInitialDemoUsers,
  type DemoActivityEvent,
  type DemoLoginSessionRecord,
  type DemoUserRecord,
} from "@/lib/demoAdminData";

export type DemoDestinationInput = Omit<
  Destination,
  "id" | "createdAt" | "updatedAt" | "versionToken"
>;

export interface DemoCategoryCount {
  category: string;
  count: number;
}

interface DemoAdminContextValue {
  destinations: Destination[];
  categories: DemoCategoryCount[];
  users: DemoUserRecord[];
  loginSessions: DemoLoginSessionRecord[];
  recentActivities: DemoActivityEvent[];
  resetNonce: number;
  resetNotice: string | null;
  dismissResetNotice: () => void;
  addDestination: (input: DemoDestinationInput) => Destination;
  updateDestination: (
    id: number,
    input: Partial<DemoDestinationInput>
  ) => Destination | null;
  deleteDestination: (id: number) => boolean;
  resetDemo: () => void;
}

const DemoAdminContext = createContext<DemoAdminContextValue | null>(null);

function nowTimeLabel(): string {
  return new Intl.DateTimeFormat("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Kolkata",
  }).format(new Date()) + " IST";
}

export function DemoAdminProvider({ children }: { children: ReactNode }) {
  const [destinations, setDestinations] = useState<Destination[]>(() =>
    createInitialDemoDestinations()
  );
  const [users, setUsers] = useState<DemoUserRecord[]>(() =>
    createInitialDemoUsers()
  );
  const [loginSessions, setLoginSessions] = useState<DemoLoginSessionRecord[]>(
    () => createInitialDemoLoginSessions(createInitialDemoUsers())
  );
  const [recentActivities, setRecentActivities] = useState<DemoActivityEvent[]>(
    () => createInitialDemoActivities()
  );
  const [resetNonce, setResetNonce] = useState(0);
  const [resetNotice, setResetNotice] = useState<string | null>(null);

  const pushActivity = useCallback(
    (
      title: string,
      detail: string,
      category: DemoActivityEvent["category"]
    ) => {
      const event: DemoActivityEvent = {
        id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        title,
        detail,
        category,
        timestampLabel: nowTimeLabel(),
      };
      setRecentActivities((prev) => [event, ...prev].slice(0, 12));
    },
    []
  );

  const categories = useMemo<DemoCategoryCount[]>(() => {
    const counts = new Map<string, number>();
    for (const dest of destinations) {
      const label = dest.category?.trim() || "Uncategorised";
      counts.set(label, (counts.get(label) ?? 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([category, count]) => ({ category, count }))
      .sort((a, b) => b.count - a.count || a.category.localeCompare(b.category));
  }, [destinations]);

  const addDestination = useCallback(
    (input: DemoDestinationInput): Destination => {
      const nowIso = new Date().toISOString();
      let createdRecord: Destination | null = null;

      setDestinations((prev) => {
        const nextId =
          prev.reduce((maxId, item) => Math.max(maxId, item.id), 100) + 1;
        createdRecord = {
          ...input,
          id: nextId,
          createdAt: nowIso,
          updatedAt: nowIso,
          versionToken: `demo-v1-${nextId}`,
        };
        return [createdRecord, ...prev];
      });

      const resolved: Destination = createdRecord ?? {
        ...input,
        id: Date.now(),
        createdAt: nowIso,
        updatedAt: nowIso,
        versionToken: "demo-v1",
      };

      setResetNotice(null);
      pushActivity(
        `Added "${input.name}"`,
        `Temporary destination added under ${input.category || "Uncategorised"}.`,
        "destination"
      );
      return resolved;
    },
    [pushActivity]
  );

  const updateDestination = useCallback(
    (
      id: number,
      input: Partial<DemoDestinationInput>
    ): Destination | null => {
      const nowIso = new Date().toISOString();
      let updatedRecord: Destination | null = null;

      setDestinations((prev) =>
        prev.map((item) => {
          if (item.id !== id) return item;
          updatedRecord = {
            ...item,
            ...input,
            updatedAt: nowIso,
          };
          return updatedRecord;
        })
      );

      setResetNotice(null);
      if (input.name) {
        pushActivity(
          `Updated "${input.name}"`,
          "Temporary edits saved in client-side demo state.",
          "destination"
        );
      } else {
        pushActivity(
          "Updated sample destination",
          "Applied temporary changes in client-side demo memory.",
          "ai"
        );
      }
      return updatedRecord;
    },
    [pushActivity]
  );

  const deleteDestination = useCallback(
    (id: number): boolean => {
      const target = destinations.find((d) => d.id === id);
      if (!target) return false;
      setDestinations((prev) => prev.filter((item) => item.id !== id));
      setResetNotice(null);
      pushActivity(
        `Removed "${target.name}"`,
        "Removed temporarily from the in-memory sample catalogue.",
        "destination"
      );
      return true;
    },
    [destinations, pushActivity]
  );

  const resetDemo = useCallback(() => {
    const freshUsers = createInitialDemoUsers();
    setDestinations(createInitialDemoDestinations());
    setUsers(freshUsers);
    setLoginSessions(createInitialDemoLoginSessions(freshUsers));
    setRecentActivities([
      {
        id: `act-reset-${Date.now()}`,
        title: "Demo environment reset",
        detail: "Restored all sample destinations, counts, and studio drafts.",
        category: "system",
        timestampLabel: nowTimeLabel(),
      },
      ...createInitialDemoActivities(),
    ]);
    setResetNonce((n) => n + 1);
    setResetNotice("Demo data reset to initial sample state.");
  }, []);

  const dismissResetNotice = useCallback(() => {
    setResetNotice(null);
  }, []);

  const value = useMemo<DemoAdminContextValue>(
    () => ({
      destinations,
      categories,
      users,
      loginSessions,
      recentActivities,
      resetNonce,
      resetNotice,
      dismissResetNotice,
      addDestination,
      updateDestination,
      deleteDestination,
      resetDemo,
    }),
    [
      destinations,
      categories,
      users,
      loginSessions,
      recentActivities,
      resetNonce,
      resetNotice,
      dismissResetNotice,
      addDestination,
      updateDestination,
      deleteDestination,
      resetDemo,
    ]
  );

  return (
    <DemoAdminContext.Provider value={value}>
      {children}
    </DemoAdminContext.Provider>
  );
}

export function useDemoAdmin(): DemoAdminContextValue {
  const ctx = useContext(DemoAdminContext);
  if (!ctx) {
    throw new Error("useDemoAdmin must be used inside DemoAdminProvider.");
  }
  return ctx;
}
