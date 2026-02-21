import * as fs from "fs/promises"
import * as path from "path"
import * as yaml from "js-yaml"

export class IntentLoader {
	private orchestrationPath: string

	constructor(cwd: string) {
		this.orchestrationPath = path.join(cwd, ".orchestration", "active_intents.yaml")
	}

	private async loadYaml(): Promise<{
		intents?: Array<{
			id: string
			name?: string
			description?: string
			constraints?: string[]
			owned_scope?: string[]
		}>
	}> {
		try {
			const content = await fs.readFile(this.orchestrationPath, "utf8")
			const data = yaml.load(content) as any
			// Support intents, active_intents, or ative_intents (typo)
			const list = data?.intents ?? data?.active_intents ?? data?.ative_intents
			return { intents: Array.isArray(list) ? list : [] }
		} catch (err: unknown) {
			const code = (err as NodeJS.ErrnoException)?.code
			if (code === "ENOENT") {
				// File or .orchestration directory doesn't exist (e.g. workspace without orchestration setup)
				return { intents: [] }
			}
			throw err
		}
	}

	/** Returns full context (description, constraints, owned_scope) for pre-hook / display. */
	async load(intentId: string): Promise<string> {
		try {
			const { intents } = await this.loadYaml()
			const intent = intents?.find((i: any) => i.id === intentId)
			if (!intent) return `ERROR: Intent ID ${intentId} not found.`
			const desc = intent.description ?? intent.name ?? ""
			return `
<intent_context id="${intent.id}">
    <description>${desc}</description>
    <constraints>${intent.constraints?.join("; ") ?? ""}</constraints>
    <owned_scope>${intent.owned_scope?.join(", ") ?? ""}</owned_scope>
</intent_context>`
		} catch (error) {
			return `ERROR: Failed to load orchestration data: ${error}`
		}
	}

	/** Returns only constraints and owned_scope for tool result (Context Injection). */
	async loadConstraintsAndScope(intentId: string): Promise<string> {
		try {
			const { intents } = await this.loadYaml()
			const intent = intents?.find((i: any) => i.id === intentId)
			if (!intent) return `ERROR: Intent ID ${intentId} not found. You must cite a valid active Intent ID.`
			const xml = `<intent_context id="${intent.id}">
    <constraints>${intent.constraints?.join("; ") ?? ""}</constraints>
    <owned_scope>${intent.owned_scope?.join(", ") ?? ""}</owned_scope>
</intent_context>`
			return xml
		} catch (error) {
			return `ERROR: Failed to load orchestration data: ${error}`
		}
	}

	/** Returns true if intentId exists in active_intents.yaml. */
	async isValidIntentId(intentId: string): Promise<boolean> {
		const { intents } = await this.loadYaml()
		const intent = intents?.find((i: any) => i.id === intentId)
		return !!intent
	}

	/** Returns owned_scope patterns for an intent (for scope enforcement). */
	async getOwnedScope(intentId: string): Promise<string[]> {
		const { intents } = await this.loadYaml()
		const intent = intents?.find((i: any) => i.id === intentId)
		return intent?.owned_scope && Array.isArray(intent.owned_scope) ? intent.owned_scope : []
	}
}
