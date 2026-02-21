import * as fs from "fs/promises"
import * as path from "path"

/**
 * .intentignore: exclude certain intents or operations from hook enforcement.
 * File format: one entry per line. Lines starting with # are comments.
 * - "INT-001" = exclude intent INT-001 from extra checks
 * - "INT-001:write" = exclude write operations for INT-001
 * Location: .orchestration/.intentignore or .orchestration/intentignore
 */
const INTENTIGNORE_FILENAMES = [".intentignore", "intentignore"]

let cachedPath: string | null = null
let cachedLines: string[] | null = null

export async function isIntentExcluded(
	cwd: string,
	intentId: string | null,
	operation?: "write" | "execute" | "all",
): Promise<boolean> {
	if (!intentId) return false
	const lines = await loadIntentIgnore(cwd)
	for (const line of lines) {
		const t = line.trim()
		if (!t || t.startsWith("#")) continue
		if (t === intentId && (!operation || operation === "all")) return true
		if (operation && t === `${intentId}:${operation}`) return true
	}
	return false
}

async function loadIntentIgnore(cwd: string): Promise<string[]> {
	const dir = path.join(cwd, ".orchestration")
	const key = dir
	if (cachedPath === key && cachedLines !== null) return cachedLines
	cachedPath = key
	cachedLines = []
	for (const name of INTENTIGNORE_FILENAMES) {
		const filePath = path.join(dir, name)
		try {
			const content = await fs.readFile(filePath, "utf8")
			cachedLines = content.split(/\r?\n/)
			return cachedLines
		} catch {
			// file not found, try next name
		}
	}
	return cachedLines
}
