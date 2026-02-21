import * as path from "path"

/**
 * Checks if a file path is within the owned_scope of an intent.
 * owned_scope entries are glob-like: e.g. "src/auth/**", "src/middleware/jwt.ts"
 * Paths are compared as relative to cwd, normalized to posix.
 */
export function pathMatchesOwnedScope(filePath: string, ownedScope: string[], cwd: string): boolean {
	if (ownedScope.length === 0) return false
	const absolutePath = path.resolve(cwd, filePath)
	const relativePath = path.relative(cwd, absolutePath)
	const normalizedRelative = relativePath.split(path.sep).join("/")

	for (const pattern of ownedScope) {
		const normalizedPattern = pattern.split(path.sep).join("/").trim()
		if (matchGlob(normalizedRelative, normalizedPattern)) {
			return true
		}
	}
	return false
}

/** Simple glob: * = any segment, ** = any path suffix. */
function matchGlob(subject: string, pattern: string): boolean {
	if (pattern === "**" || pattern === "*") return true
	// Exact match
	if (pattern === subject) return true
	// ** at end: prefix match
	if (pattern.endsWith("/**")) {
		const prefix = pattern.slice(0, -3)
		if (prefix === "" && subject.length >= 0) return true
		return subject === prefix || subject.startsWith(prefix + "/")
	}
	// * in segment: one segment wildcard
	const patternParts = pattern.split("/")
	const subjectParts = subject.split("/")
	if (patternParts.length !== subjectParts.length) return false
	for (let i = 0; i < patternParts.length; i++) {
		if (patternParts[i] === "*" || patternParts[i] === "**") continue
		if (patternParts[i] !== subjectParts[i]) return false
	}
	return true
}
