import { Task } from "../task/Task"
import { BaseTool, ToolCallbacks } from "./BaseTool"

interface SelectActiveIntentParams {
	intent_id: string
}

export class SelectActiveIntentTool extends BaseTool<"select_active_intent"> {
	readonly name = "select_active_intent" as const

	async execute(params: SelectActiveIntentParams, task: Task, callbacks: ToolCallbacks): Promise<void> {
		const { pushToolResult, handleError } = callbacks
		const intentId = params?.intent_id?.trim()

		if (!intentId) {
			task.consecutiveMistakeCount++
			task.recordToolError("select_active_intent")
			pushToolResult("You must cite a valid active Intent ID.")
			return
		}

		try {
			const result = await task.intentLoader.loadConstraintsAndScope(intentId)
			if (result.startsWith("ERROR:")) {
				task.consecutiveMistakeCount++
				task.recordToolError("select_active_intent")
				pushToolResult(result)
				return
			}
			task.consecutiveMistakeCount = 0
			task.currentIntentId = intentId
			pushToolResult(result)
		} catch (error) {
			await handleError("loading intent context", error as Error)
			pushToolResult("You must cite a valid active Intent ID.")
		}
	}
}

export const selectActiveIntentTool = new SelectActiveIntentTool()
