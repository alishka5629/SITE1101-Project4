/**
 * Defensive Cybersecurity & Native Web Crypto SHA-256 Engine.
 * - Firewall engine evaluates strictly local simulated packets against ordered ACL rules.
 * - Integrity engine uses native browser crypto.subtle.digest('SHA-256', ...) directly.
 */

export const DEFAULT_FIREWALL_RULES = [
  { id: "r1", enabled: true, action: "ALLOW", protocol: "TCP", port: 443, source: "ANY", note: "HTTPS TLS termination to edge proxy" },
  { id: "r2", enabled: true, action: "DENY", protocol: "TCP", port: 22, source: "PUBLIC", note: "Block unsolicited public SSH login probes" },
  { id: "r3", enabled: true, action: "DENY", protocol: "TCP", port: 5432, source: "ANY", note: "Keep internal Postgres port isolated from DMZ" },
  { id: "r4", enabled: true, action: "ALLOW", protocol: "TCP", port: 80, source: "ANY", note: "HTTP redirect ingress (rate-capped)" }
];

export const PACKET_SCENARIOS = {
  https: {
    label: "HTTPS Client -> Edge (:443)",
    packets: [
      { id: "pkt-1", protocol: "TCP", port: 443, source: "PUBLIC", target: "DMZ Proxy", sizeBytes: 512, ratePerMin: 18 },
      { id: "pkt-2", protocol: "TCP", port: 443, source: "PUBLIC", target: "DMZ Proxy", sizeBytes: 1024, ratePerMin: 20 }
    ]
  },
  ssh: {
    label: "Public SSH Brute Probe (:22)",
    packets: [
      { id: "pkt-3", protocol: "TCP", port: 22, source: "PUBLIC", target: "Internal Host", sizeBytes: 128, ratePerMin: 14 },
      { id: "pkt-4", protocol: "TCP", port: 443, source: "PUBLIC", target: "DMZ Proxy", sizeBytes: 640, ratePerMin: 14 }
    ]
  },
  db: {
    label: "Direct DB Exposure Probe (:5432)",
    packets: [
      { id: "pkt-5", protocol: "TCP", port: 5432, source: "PUBLIC", target: "Internal DB", sizeBytes: 256, ratePerMin: 5 }
    ]
  },
  flood: {
    label: "HTTP Request Burst (:80)",
    packets: [
      { id: "pkt-6", protocol: "TCP", port: 80, source: "PUBLIC", target: "DMZ Proxy", sizeBytes: 340, ratePerMin: 145 },
      { id: "pkt-7", protocol: "TCP", port: 443, source: "PUBLIC", target: "DMZ Proxy", sizeBytes: 420, ratePerMin: 145 }
    ]
  }
};

export function evaluatePacket(packet, rules, rateLimitPerMin = 100) {
  const cap = Math.min(500, Math.max(10, Number(rateLimitPerMin) || 100));
  if ((Number(packet.ratePerMin) || 0) > cap) {
    return {
      packet,
      decision: "DROP",
      matchedRule: "RATE_LIMIT",
      reason: `Blocked by rate limiter (${packet.ratePerMin}/min > cap ${cap}/min)`,
      hop: 1
    };
  }

  for (const rule of rules) {
    if (!rule.enabled) continue;
    const portMatch = Number(rule.port) === Number(packet.port);
    const protoMatch = rule.protocol === "ANY" || rule.protocol === packet.protocol;
    const srcMatch = rule.source === "ANY" || rule.source === packet.source;
    if (portMatch && protoMatch && srcMatch) {
      const allow = rule.action === "ALLOW";
      return {
        packet,
        decision: allow ? "ALLOW" : "DROP",
        matchedRule: rule.id,
        reason: `${rule.action} by ${rule.id.toUpperCase()} (${rule.note})`,
        hop: allow ? 3 : 1
      };
    }
  }

  return {
    packet,
    decision: "DROP",
    matchedRule: "IMPLICIT_DENY",
    reason: `Default implicit deny on ${packet.protocol}/${packet.port}`,
    hop: 1
  };
}

export function evaluateFirewallScenario(scenarioKey, rules, rateLimitPerMin = 100) {
  const scenario = PACKET_SCENARIOS[scenarioKey] ?? PACKET_SCENARIOS.ssh;
  const results = scenario.packets.map(pkt => evaluatePacket(pkt, rules, rateLimitPerMin));
  const allowed = results.filter(r => r.decision === "ALLOW").length;
  const blocked = results.length - allowed;
  return {
    scenarioKey,
    label: scenario.label,
    allowed,
    blocked,
    results
  };
}

export async function sha256Hex(text) {
  const bytes = new TextEncoder().encode(String(text ?? ""));
  const buf = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(buf)]
    .map(b => b.toString(16).padStart(2, "0"))
    .join("");
}

export function compareDigestBits(hexA, hexB) {
  const diffMask = new Array(256).fill(0);
  if (!hexA || !hexB || hexA.length !== 64 || hexB.length !== 64) {
    return { diffMask, flippedBits: 0, avalanchePct: 0 };
  }
  let flippedBits = 0;
  for (let i = 0; i < 64; i++) {
    const xor = (parseInt(hexA[i], 16) ^ parseInt(hexB[i], 16)) & 0x0f;
    for (let b = 3; b >= 0; b--) {
      const bit = (xor >> b) & 1;
      diffMask[i * 4 + (3 - b)] = bit;
      flippedBits += bit;
    }
  }
  return {
    diffMask,
    flippedBits,
    avalanchePct: Number(((flippedBits / 256) * 100).toFixed(1))
  };
}
