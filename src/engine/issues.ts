import type { Issue } from "@/types/model.types";

/**
 * Collects problems found while generating a house. The engine never throws for a design
 * mistake: it leaves out what cannot be built and explains why here.
 */
export class IssueLog {
  readonly items: Issue[] = [];

  error(message: string, roomId?: string) {
    this.items.push({ severity: "error", message, roomId });
  }

  warn(message: string, roomId?: string) {
    this.items.push({ severity: "warning", message, roomId });
  }
}
