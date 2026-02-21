/**
 * Classifies tools and commands as Safe (read) or Destructive (write, delete, execute).
 * Used by the hook middleware for UI-blocking authorization and intent boundaries.
 */

export type ToolClassification = "safe" | "destructive"

const DESTRUCTIVE_TOOL_NAMES = new Set([
	"write_to_file",
	"apply_diff",
	"edit",
	"search_and_replace",
	"search_replace",
	"edit_file",
	"apply_patch",
	"execute_command", // classified by command string below
	"generate_image",
])

/** Destructive command prefixes/patterns (heuristic). */
const DESTRUCTIVE_COMMAND_PATTERNS = [
	/^\s*(rm|del|remove)\s+/i,
	/^\s*(mv|move|ren|rename)\s+/i,
	/^\s*npm\s+(run\s+)?(build|test|publish|install|ci)\s+/i,
	/^\s*(make|cmake)\s+/i,
	/^\s*git\s+(push|commit|rebase|reset|clean)\s+/i,
	/^\s*(chmod|chown)\s+/i,
	/^\s*>\s*/, // redirect overwrite
]

/** Safe command prefixes (read-only). */
const SAFE_COMMAND_PATTERNS = [
	/^\s*(cat|type|head|tail|less|more)\s+/i,
	/^\s*ls\s+/i,
	/^\s*(find|grep|rg|ag)\s+/i,
	/^\s*git\s+(status|log|diff|show)\s+/i,
]

export function classifyTool(toolName: string, params?: { command?: string }): ToolClassification {
	if (!DESTRUCTIVE_TOOL_NAMES.has(toolName)) {
		return "safe"
	}
	if (toolName !== "execute_command") {
		return "destructive"
	}
	const cmd = (params?.command ?? "").trim()
	if (!cmd) return "destructive"
	// Heuristic: if command looks read-only, safe; else destructive
	for (const p of SAFE_COMMAND_PATTERNS) {
		if (p.test(cmd)) return "safe"
	}
	for (const p of DESTRUCTIVE_COMMAND_PATTERNS) {
		if (p.test(cmd)) return "destructive"
	}
	// Default execute_command to destructive (run scripts, etc.)
	return "destructive"
}
