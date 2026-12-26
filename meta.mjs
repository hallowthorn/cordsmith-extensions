// Shared by the manager, the runtime and the registry's checker.
export function parseMeta(code) {
  const m = {};
  const head = /^\s*\/\*\*([\s\S]*?)\*\//.exec(code);
  if (head) for (const line of head[1].split("\n")) {
    const f = /^\s*\*?\s*@(\w+)\s+(.+?)\s*$/.exec(line);
    if (f) m[f[1].toLowerCase()] = f[2];
  }
  m.hosts = (m.network || "").split(/[\s,]+/).filter(Boolean);
  return m;
}
export function checkMeta(m, file) {
  const e = [];
  if (!m.id) e.push("Add an @id line to the header, like @id my-extension.");
  else if (!/^[a-z0-9][a-z0-9-]{1,39}$/.test(m.id)) e.push("@id can only use lowercase letters, numbers and dashes (2 to 40 characters).");
  else if (file && file !== m.id + ".js") e.push(`The file is ${file} but @id is ${m.id}. They need to match.`);
  if (!m.name) e.push("Add an @name line to the header.");
  if (!m.description) e.push("Add an @description line to the header.");
  if (!m.author) e.push("Add an @author line to the header.");
  if (!/^\d+\.\d+\.\d+$/.test(m.version || "")) e.push("@version needs three numbers, like 1.0.0.");
  for (const h of m.hosts) if (!/^([a-z0-9-]+\.)+[a-z]{2,}$/.test(h)) e.push(`@network has "${h}". List plain host names, like api.example.com.`);
  return e;
}
