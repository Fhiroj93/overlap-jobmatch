/** The name of one combination of switches: "101" means that the first and the third are on. */
export const orderKey = (skills: readonly string[], on: ReadonlySet<string>) => skills.map((skill) => (on.has(skill) ? 1 : 0)).join("");
