import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { memoryStorage } from "./memory-storage";
import { initialState, type State } from "../model";
import { STORAGE, type BatchIndex } from "../storage";
import {
  LOOKUP_MENU_ID,
  PENDING_LOOKUP,
  freshPending,
} from "../pending-lookup";
beforeEach(() => vi.resetModules());
afterEach(() => vi.unstubAllGlobals());

async function setup({
  granted = true,
  popup = Promise.resolve(),
}: { granted?: boolean; popup?: Promise<void> } = {}) {
  const state: State = {
    ...initialState(),
    settings: { ...initialState().settings, abuseEnabled: false },
  };
  const storage = memoryStorage(state);
  vi.stubGlobal(
    "fetch",
    vi.fn(
      async (_url: string, init: RequestInit) =>
        new Response(
          (JSON.parse(init.body as string).ips as string[])
            .map((ip) => JSON.stringify({ type: "row", result: { ip } }))
            .join("\n") + '\n{"type":"done"}\n',
        ),
    ),
  );
  let click: Function = () => {};
  const chrome = {
    runtime: {
      id: "test",
      getURL: (p: string) => `chrome-extension://test/${p}`,
      onMessage: { addListener: vi.fn() },
      onInstalled: { addListener: vi.fn() },
      onStartup: { addListener: vi.fn() },
    },
    storage: { local: storage.local },
    alarms: { create: vi.fn(), clear: vi.fn(), onAlarm: { addListener: vi.fn() } },
    action: {
      setPopup: vi.fn(),
      openPopup: vi.fn(() => popup),
      onClicked: { addListener: vi.fn() },
    },
    tabs: { create: vi.fn() },
    permissions: { contains: vi.fn(async () => granted) },
    contextMenus: {
      onClicked: { addListener: (f: Function) => (click = f) },
      removeAll: vi.fn(async () => {}),
      create: vi.fn(),
    },
  };
  vi.stubGlobal("chrome", chrome);
  await import("../background");
  const pending = () =>
    vi.waitFor(() => {
      expect(storage.data[PENDING_LOOKUP]).toBeDefined();
      return storage.data[PENDING_LOOKUP];
    });
  return { chrome, storage, click: (text: string) => click({ menuItemId: LOOKUP_MENU_ID, selectionText: text }), pending };
}

it("extracts IPs from a selection, opens the popup and starts the batch at once", async () => {
  const { chrome, storage, click, pending } = await setup();
  click("blocked 1.1.1.1, then 8.8.8.8 and 1.1.1.1 again; foo 999.1.1.1");
  expect(chrome.action.openPopup).toHaveBeenCalledTimes(1);
  expect(await pending()).toMatchObject({
    text: "1.1.1.1\n8.8.8.8",
    started: true,
  });
  const index = storage.data[STORAGE.index] as BatchIndex;
  expect(index.ids).toHaveLength(1);
  expect(
    storage.data[STORAGE.batch(index.ids[0])].rows.map(
      (row: { ip: string }) => row.ip,
    ),
  ).toEqual(["1.1.1.1", "8.8.8.8"]);
  expect(chrome.tabs.create).not.toHaveBeenCalled();
});

it("fills the IPs without starting when Server access is not granted yet", async () => {
  const { storage, click, pending } = await setup({ granted: false });
  click("8.8.8.8");
  expect(await pending()).toMatchObject({
    text: "8.8.8.8",
    started: false,
    notice: "需要 Server 存取權限才能查詢。",
  });
  expect((storage.data[STORAGE.index] as BatchIndex).ids).toHaveLength(0);
});

it("reports selections without IPs and falls back to a tab without a popup", async () => {
  const { chrome, click, pending } = await setup({
    popup: Promise.reject(new Error("no popup")),
  });
  click("no addresses here");
  expect(await pending()).toMatchObject({
    text: "",
    started: false,
    notice: "選取的文字中找不到有效 IP。",
  });
  await vi.waitFor(() => expect(chrome.tabs.create).toHaveBeenCalled());
});

it("ignores stale or malformed hand-offs", () => {
  const now = Date.now();
  expect(freshPending({ text: "1.1.1.1", started: true, at: now }, now)).toEqual({
    text: "1.1.1.1",
    started: true,
    at: now,
  });
  expect(freshPending({ text: "1.1.1.1", at: now - 11 * 60_000 }, now)).toBeUndefined();
  expect(freshPending({ text: 1, at: now }, now)).toBeUndefined();
  expect(freshPending(undefined, now)).toBeUndefined();
});
