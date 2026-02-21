/**
 * Post-hook: append one agent trace record to .orchestration/agent_trace.jsonl
 * after a successful write_to_file. Injects REQ-ID into related and content_hash into ranges.
 */

import fs from "fs/promises"
import path from "path"

import type { AgentTraceRecord } from "./agentTraceSchema"
import { getAgentTracePath } from "./agentTraceSchema"
import type { MutationClass } from "./mutationClassification"
import { sha256Content } from "../../utils/contentHash"

/**
 * REQ-ID (Phase 1 request identifier). We use taskId.instanceId for uniqueness per request.
 */
export function getReqId(taskId: string, instanceId: string): string {
	return `${taskId}.${instanceId}`
}

/**
 * Appends one agent trace record to agent_trace.jsonl.
 * Ensures .orchestration directory exists. Injects content_hash into ranges and reqId into related.
 */
export async function appendAgentTrace(options: {
	cwd: string
	/** Phase 1 REQ-ID to inject into related[] */
	reqId: string
	intent_id: string
	mutation_class: MutationClass
	path: string
	content: string
}): Promise<void> {
	const contentHash = sha256Content(options.content)
	const tracePath = getAgentTracePath(options.cwd)
	const dir = path.dirname(tracePath)

	await fs.mkdir(dir, { recursive: true })

	const record: AgentTraceRecord = {
		id: `${options.reqId}.${Date.now()}`,
		timestamp: new Date().toISOString(),
		tool: "write_to_file",
		intent_id: options.intent_id,
		mutation_class: options.mutation_class,
		path: options.path,
		ranges: {
			content_hash: contentHash,
		},
		related: [options.reqId],
	}

	const line = JSON.stringify(record) + "\n"
	await fs.appendFile(tracePath, line, "utf8")
}
