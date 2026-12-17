// The portable build embeds the same resources used by the hosted version.
export function asset(name) {
  return globalThis.ameagariFiles?.[name] ?? import.meta.env.BASE_URL + name
}
