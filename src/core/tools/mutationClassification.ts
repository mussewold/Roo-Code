/**
 * Semantic classification for file writes: distinguish AST_REFACTOR (syntax change,
 * same intent) from INTENT_EVOLUTION (new feature or behavior change).
 * Used by the semantic tracking ledger and write_to_file validation.
 */

export type MutationClass = "AST_REFACTOR" | "INTENT_EVOLUTION"

const VALID_MUTATION_CLASSES: MutationClass[] = ["AST_REFACTOR", "INTENT_EVOLUTION"]

export function isValidMutationClass(value: unknown): value is MutationClass {
	return typeof value === "string" && VALID_MUTATION_CLASSES.includes(value as MutationClass)
}

/**
 * Normalizes and validates mutation_class from tool params.
 * Returns the value if valid, otherwise null.
 */
export function normalizeMutationClass(value: unknown): MutationClass | null {
	if (value === undefined || value === null) return null
	const s = String(value).trim().toUpperCase()
	if (s === "AST_REFACTOR") return "AST_REFACTOR"
	if (s === "INTENT_EVOLUTION") return "INTENT_EVOLUTION"
	return null
}

/**
 * Heuristic inference of mutation class when the model does not provide it
 * (e.g. backward compatibility). Prefer using the model-provided mutation_class when available.
 *
 * - New file (fileDidNotExist) → INTENT_EVOLUTION
 * - Existing file: could be either; default to INTENT_EVOLUTION for safety (treat as behavior change).
 */
export function inferMutationClass(options: {
	fileDidNotExist: boolean
	/** If available, relative size of change (0–1) vs original; small changes may be refactors */
	changeRatio?: number
}): MutationClass {
	if (options.fileDidNotExist) return "INTENT_EVOLUTION"
	// Optional: if changeRatio is small, could return AST_REFACTOR
	if (options.changeRatio !== undefined && options.changeRatio < 0.1) return "AST_REFACTOR"
	return "INTENT_EVOLUTION"
}
