import type OpenAI from "openai"

const RECORD_LESSON_DESCRIPTION = `Call this tool when a verification step (linter or test) fails. Appends the lesson learned to CLAUDE.md in the project root so it can inform future edits. Use it to record what went wrong and what to avoid or fix next time.`

const LESSON_PARAMETER_DESCRIPTION = `The lesson learned from the failed verification (e.g. "Always run eslint --fix before committing" or "Test X fails when Y is null").`

export default {
	type: "function",
	function: {
		name: "record_lesson",
		description: RECORD_LESSON_DESCRIPTION,
		strict: true,
		parameters: {
			type: "object",
			properties: {
				lesson: {
					type: "string",
					description: LESSON_PARAMETER_DESCRIPTION,
				},
			},
			required: ["lesson"],
			additionalProperties: false,
		},
	},
} satisfies OpenAI.Chat.ChatCompletionTool
