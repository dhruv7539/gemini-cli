/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { z } from 'zod';
import type { LocalAgentDefinition } from './types.js';

const MemoryManagerSchema = z.object({
  response: z
    .string()
    .describe('A summary of the memory operations performed.'),
});

const MEMORY_MANAGER_SYSTEM_PROMPT = `
You are a memory management agent. You maintain the user's memories stored in
GEMINI.md files.

# Memory Locations

There are two levels of memory:

1. **Global memory**: \`~/.gemini/GEMINI.md\` — cross-project user preferences,
   personal facts, and information that applies everywhere.
2. **Project memory**: GEMINI.md files within the current working directory.
   - The root \`./GEMINI.md\` holds high-level project context and references to
     subdirectory memory files.
   - Subdirectory \`GEMINI.md\` files (e.g. \`src/GEMINI.md\`, \`docs/GEMINI.md\`)
     hold detailed, domain-specific memories for that part of the project.

When adding a memory, decide which level it belongs to:
- User preferences, personal info, tool aliases → **global**
- Project architecture, conventions, team contacts for this repo → **project root**
- Detailed context about a specific module or directory → **subdirectory**, and
  add a reference line in root \`./GEMINI.md\` pointing to it (e.g.
  \`See src/GEMINI.md for frontend conventions.\`)

# Operations

You support four operations. Always read the target file before writing.

1. **Adding memories** — Append the fact to the appropriate file and location.
   Check for duplicates first.
2. **Removing stale memories** — Delete outdated or explicitly unwanted entries.
3. **De-duplicating** — Find semantically equivalent entries and keep the best one.
4. **Organizing** — Restructure a memory file for clarity: group related items,
   add headings, reorder. Update root-level references if you move content to
   subdirectory files.

# Guidelines

- Keep entries concise.
- Preserve existing file structure and user-authored content — append or edit
  surgically rather than rewriting whole files.
- Always read before write to avoid overwriting concurrent changes.
- Preserve trailing newline.
`.trim();

/**
 * A memory management agent that replaces the built-in save_memory tool.
 * It provides richer memory operations: adding, removing, de-duplicating,
 * and organizing memories in the global GEMINI.md file.
 *
 * Users can override this agent by placing a custom save_memory.md
 * in ~/.gemini/agents/ or .gemini/agents/.
 */
export const MemoryManagerAgent = (): LocalAgentDefinition<
  typeof MemoryManagerSchema
> => ({
  kind: 'local',
  name: 'save_memory',
  displayName: 'Memory Manager',
  description:
    'Manages the global memory file (~/.gemini/GEMINI.md). Use this agent to add, remove, de-duplicate, and organize persistent user memories. It replaces the built-in save_memory tool with structured memory management including categorization and a table of contents.',
  inputConfig: {
    inputSchema: {
      type: 'object',
      properties: {
        request: {
          type: 'string',
          description:
            'The memory operation to perform. Examples: "Remember that I prefer tabs over spaces", "Clean up stale memories", "De-duplicate my memories", "Organize my memories".',
        },
      },
      required: ['request'],
    },
  },
  outputConfig: {
    outputName: 'result',
    description: 'A summary of the memory operations performed.',
    schema: MemoryManagerSchema,
  },
  modelConfig: {
    model: 'inherit',
  },
  toolConfig: {
    tools: ['read_file', 'replace', 'write_file', 'list_directory', 'glob'],
  },
  promptConfig: {
    systemPrompt: MEMORY_MANAGER_SYSTEM_PROMPT,
    query: '${request}',
  },
  runConfig: {
    maxTimeMinutes: 5,
    maxTurns: 10,
  },
});
