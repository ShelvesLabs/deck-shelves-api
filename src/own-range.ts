import { CONTRACT_VERSION } from "./version";

/** The range an integration without an `apiRange` asks for: from this package's contract up to the
 *  next major. */
export const OWN_RANGE = `>=${CONTRACT_VERSION} <${Number.parseInt(CONTRACT_VERSION, 10) + 1}.0.0`;
