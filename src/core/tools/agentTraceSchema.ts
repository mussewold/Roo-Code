/**
 * Agent Trace Schema for the semantic tracking ledger.
 * Each write_to_file success appends one JSON line to .orchestration/agent_trace.jsonl.
 */

import path from "path"

import type { MutationClass } from "./mutationClassification"

/**
 * Schema of one agent trace record (one line in agent_trace.jsonl).
 * REQ-ID is injected into related[]; content_hash is injected into ranges.
 */
export interface AgentTraceRecord {
	/** Unique id for this trace entry (e.g. uuid or taskId.timestamp) */
	id: string
	/** ISO timestamp */
	timestamp: string
	/** Tool that produced this trace */
	tool: "write_to_file"
	/** Active intent ID from write_to_file params */
	intent_id: string
	/** AST_REFACTOR | INTENT_EVOLUTION */
	mutation_class: MutationClass
	/** Relative path of the file written */
	path: string
	/**
	 * Ranges / content metadata. Must include content_hash (SHA-256 of content).
	 */
	ranges: {
		content_hash: string
		[key: string]: string | number | undefined
	}
	/**
	 * Related request/trace IDs. Must include the REQ-ID (Phase 1 request identifier).
	 */
	related: string[]
}

/**
 * Builds the path to the agent trace file under the given cwd (e.g. .orchestration/agent_trace.jsonl).
 */
export function getAgentTracePath(cwd: string): string {
	return path.join(cwd, ".orchestration", "agent_trace.jsonl")
}
