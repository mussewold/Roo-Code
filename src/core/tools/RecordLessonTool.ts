import * as fs from "fs/promises"
import * as path from "path"

import { Task } from "../task/Task"
import type { ToolUse } from "../../shared/tools"
import { BaseTool, ToolCallbacks } from "./BaseTool"

const CLAUDE_MD = "CLAUDE.md"
const LESSONS_HEADER = "\n\n## Lessons Learned\n\n"
const LESSON_PREFIX = "- "

export class RecordLessonTool extends BaseTool<"record_lesson"> {
	readonly name = "record_lesson" as const

	async execute(params: { lesson: string }, task: Task, callbacks: ToolCallbacks): Promise<void> {
		const { pushToolResult } = callbacks
		const lesson = params.lesson?.trim()

		if (!lesson) {
			task.consecutiveMistakeCount++
			task.recordToolError("record_lesson")
			pushToolResult(await task.sayAndCreateMissingParamError("record_lesson", "lesson"))
			return
		}

		const claudePath = path.join(task.cwd, CLAUDE_MD)

		try {
			let existing = ""
			try {
				existing = await fs.readFile(claudePath, "utf8")
			} catch {
				// File doesn't exist, start fresh
			}

			const lessonEntry = `${LESSON_PREFIX}${lesson}\n`
			let newContent: string

			if (!existing.trim()) {
				newContent = `## Lessons Learned\n\n${lessonEntry}`
			} else if (!existing.includes("## Lessons Learned")) {
				newContent = existing + LESSONS_HEADER + lessonEntry
			} else {
				newContent = existing + lessonEntry
			}

			await fs.writeFile(claudePath, newContent, "utf8")
			pushToolResult(`Lesson recorded in ${CLAUDE_MD}.`)
		} catch (error) {
			const errMsg = error instanceof Error ? error.message : String(error)
			pushToolResult(`Error recording lesson: ${errMsg}`)
			await callbacks.handleError("recording lesson", error instanceof Error ? error : new Error(errMsg))
		}
	}
}

export const recordLessonTool = new RecordLessonTool()
