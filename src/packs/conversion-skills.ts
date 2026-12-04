// The named guides MCP lists as prompts and resources. Kept under its old module name because the
// adapters import it; the content now comes from the six shipped skills (see shipped-skills.ts).
// Per-system aliases (kages-core, …) are left out: those names already have their own MCP prompt and
// resource, and listing them twice would give one prompt name two meanings.
import { systems } from "../engine/data.ts";
import { guideIndex, namedGuides } from "./shipped-skills.ts";

export const conversionSkills = () => namedGuides().filter((g) => !Object.hasOwn(systems, g.name.replace(/^kages-/, "")));
/** Discovery stays compact; agents load only the guide matching their task. */
export const conversionIndex = guideIndex;
