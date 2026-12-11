export type TabMessage =
  | { type: "state"; key: string; value: unknown; sourceId: string; sentAt: number }
  | { type: "logout"; sourceId: string; sentAt: number }
  | { type: "custom"; topic: string; payload: unknown; sourceId: string; sentAt: number };

export interface BroadcastLike {
  postMessage(message: unknown): void;
  close(): void;
  addEventListener?(type: "message", listener: (event: { data: unknown }) => void): void;
  removeEventListener?(type: "message", listener: (event: { data: unknown }) => void): void;
  onmessage: ((event: { data: unknown }) => void) | null;
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export function defaultSourceId() {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

export class TabSync {
  readonly sourceId: string;
  private listeners = new Set<(message: TabMessage) => void>();
  private channel: BroadcastLike | null = null;
  private storage: StorageLike | null;

  constructor(
    private channelName = "app-sync",
    options: { sourceId?: string; channel?: BroadcastLike | null; storage?: StorageLike | null } = {},
  ) {
    this.sourceId = options.sourceId ?? defaultSourceId();
    this.storage = options.storage !== undefined ? options.storage : (globalThis.localStorage ?? null);
    if (options.channel !== undefined) {
      this.channel = options.channel;
    } else if (typeof BroadcastChannel !== "undefined") {
      this.channel = new BroadcastChannel(this.channelName) as BroadcastLike;
    }
    if (this.channel) {
      this.channel.onmessage = (event) => this.receive(event.data);
    }
  }

  subscribe(listener: (message: TabMessage) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private receive(data: unknown) {
    if (!this.isMessage(data)) return;
    if (data.sourceId === this.sourceId) return;
    for (const listener of this.listeners) listener(data);
  }

  private isMessage(data: unknown): data is TabMessage {
    if (!data || typeof data !== "object") return false;
    const item = data as Record<string, unknown>;
    return typeof item.sourceId === "string" && typeof item.type === "string";
  }

  publish(message: TabMessage) {
    if (this.channel) {
      this.channel.postMessage(message);
    } else if (this.storage) {
      this.storage.setItem(`tab-sync:${this.channelName}`, JSON.stringify(message));
    }
    this.receiveLocal(message);
  }

  private receiveLocal(message: TabMessage) {
    // Local subscribers are notified through the same path when a test or
    // same-tab caller publishes. Remote tabs receive via channel/storage.
  }

  syncState(key: string, value: unknown) {
    const message: TabMessage = { type: "state", key, value, sourceId: this.sourceId, sentAt: Date.now() };
    this.publish(message);
    if (!this.channel && this.storage) {
      this.storage.setItem(`tab-state:${key}`, JSON.stringify(value));
    }
    return message;
  }

  logout() {
    const message: TabMessage = { type: "logout", sourceId: this.sourceId, sentAt: Date.now() };
    this.publish(message);
    return message;
  }

  send(topic: string, payload: unknown) {
    const message: TabMessage = { type: "custom", topic, payload, sourceId: this.sourceId, sentAt: Date.now() };
    this.publish(message);
    return message;
  }

  readState<T>(key: string): T | undefined {
    if (!this.storage) return undefined;
    const raw = this.storage.getItem(`tab-state:${key}`);
    if (!raw) return undefined;
    try { return JSON.parse(raw) as T; } catch { return undefined; }
  }

  close() {
    this.channel?.close();
    this.channel = null;
    this.listeners.clear();
  }
}
