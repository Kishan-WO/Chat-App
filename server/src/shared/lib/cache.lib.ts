import { LRUCache } from "lru-cache";

export const onlineUsers = new LRUCache<string, string>({
  max: 50000,
  allowStale: false,
});

export const typingIndicators = new LRUCache<string, string>({
  max: 10000,
  ttl: 1000 * 4,
  allowStale: false,
});
