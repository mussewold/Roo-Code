import * as fs from "fs/promises"
import * as path from "path"

import type { Task } from "../task/Task"
import type { ToolCallbacks } from "./BaseTool"
import { classifyTool } from "./commandClassification"
import { pathMatchesOwnedScope } from "./intentScope"
import { isIntentExcluded } from "../intent/intentIgnore"
import { sha256Content } from "../../utils/contentHash"

/** Standardized JSON tool-error for autonomous recovery (LLM self-correction). */
export function formatToolErrorJson(code: string, message: string): string {
	return JSON.stringify({ error: code.toLowerCase().replace(/\s+/g, "_"), message, code })
}

export type ToolHookResult = "proceed" | "blocked"

/** Tools that modify files and their path param name. */
const WRITE_TOOLS_PATH_PARAM: Record<string, string> = {
	write_to_file: "path",
	apply_diff: "path",
	edit: "file_path",
	search_and_replace: "file_path",
	search_replace: "file_path",
	edit_file: "file_path",
}

/**
 * Pre-hook for tool execution: scope enforcement for file-editing tools, optional destructive approval.
 * Returns "blocked" if the hook blocked (caller must push result and not call tool.handle).
 * Returns "proceed" if the caller should proceed with tool.handle().
 */
export async function runToolWithHooks(
	task: Task,
	toolName: string,
	params: Record<string, unknown>,
	callbacks: ToolCallbacks,
): Promise<{ result: ToolHookResult; message?: string }> {
	const { pushToolResult } = callbacks
	const intentId = task.currentIntentId

	// Optimistic locking: if agent read the file earlier, verify it hasn't been modified (stale file)
	const pathParam = WRITE_TOOLS_PATH_PARAM[toolName]
	if (pathParam) {
		const filePath = (params[pathParam] as string)?.trim()
		if (filePath) {
			const absolutePath = path.resolve(task.cwd, filePath)
			try {
				const exists = await fs
					.access(absolutePath)
					.then(() => true)
					.catch(() => false)
				if (exists) {
					const storedHash = task.readHashesByPath.get(absolutePath)
					if (storedHash) {
						const currentContent = await fs.readFile(absolutePath, "utf8")
						const currentHash = sha256Content(currentContent)
						if (currentHash !== storedHash) {
							const message = `Stale File: ${filePath} was modified by another agent or human. Re-read the file before editing.`
							pushToolResult(formatToolErrorJson("STALE_FILE", message))
							return { result: "blocked", message }
						}
					}
				}
			} catch {
				// If we can't read (e.g. permissions), allow the tool to run; it will fail with its own error
			}
		}

		// Scope enforcement: file-editing tools must target owned_scope of active intent
		if (intentId && filePath) {
			const excluded = await isIntentExcluded(task.cwd, intentId, "write")
			if (!excluded) {
				const ownedScope = await task.intentLoader.getOwnedScope(intentId)
				if (ownedScope.length > 0) {
					const inScope = pathMatchesOwnedScope(filePath, ownedScope, task.cwd)
					if (!inScope) {
						const readablePath = path.resolve(task.cwd, filePath)
						const message = `Scope Violation: ${intentId} is not authorized to edit [${readablePath}]. Request scope expansion.`
						pushToolResult(formatToolErrorJson("SCOPE_VIOLATION", message))
						return { result: "blocked", message }
					}
				}
			}
		}
	}

	// Optional: UI-blocking approval for destructive tools (if not excluded by intentignore)
	const classification = classifyTool(toolName, params as { command?: string })
	if (classification === "destructive" && intentId) {
		const excluded = await isIntentExcluded(task.cwd, intentId, "execute")
		if (!excluded) {
			// Use existing askApproval flow; tools already call askApproval. So we don't double-prompt here.
			// If we wanted an extra vscode.window.showWarningMessage we'd do it here and on reject return blocked.
		}
	}

	return { result: "proceed" }
}
