import { describe, expect, it } from "vitest";
import { TabSync, type BroadcastLike } from "../src/tabSync";

class FakeChannel implements BroadcastLike {
  onmessage: ((event: { data: unknown }) => void) | null = null;
  messages: unknown[] = [];
  postMessage(message: unknown) { this.messages.push(message); }
  close() {}
  emit(data: unknown) { this.onmessage?.({ data }); }
}

class MemoryStorage {
  private map = new Map<string, string>();
  getItem(key: string) { return this.map.get(key) ?? null; }
  setItem(key: string, value: string) { this.map.set(key, value); }
  removeItem(key: string) { this.map.delete(key); }
}

describe("TabSync", () => {
  it("publishes state to the channel", () => {
    const channel = new FakeChannel();
    const sync = new TabSync("app", { channel, storage: new MemoryStorage(), sourceId: "me" });
    sync.syncState("theme", "dark");
    expect(channel.messages).toHaveLength(1);
    expect((channel.messages[0] as any).key).toBe("theme");
  });

  it("receives remote messages and ignores its own source", () => {
    const channel = new FakeChannel();
    const sync = new TabSync("app", { channel, sourceId: "me" });
    const seen: string[] = [];
    sync.subscribe((m) => { if (m.type === "custom") seen.push(m.topic); });
    channel.emit({ type: "custom", topic: "ping", payload: null, sourceId: "other", sentAt: 1 });
    channel.emit({ type: "custom", topic: "mine", payload: null, sourceId: "me", sentAt: 1 });
    expect(seen).toEqual(["ping"]);
  });

  it("falls back to storage when no channel exists", () => {
    const storage = new MemoryStorage();
    const sync = new TabSync("app", { channel: null, storage, sourceId: "me" });
    sync.syncState("locale", "en");
    expect(sync.readState("locale")).toBe("en");
    sync.logout();
    expect(storage.getItem("tab-sync:app")).toContain("logout");
  });
});
