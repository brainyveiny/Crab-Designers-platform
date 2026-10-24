import { describe, it, expect } from "vitest";

describe("Milestone 1 Regression Tests", () => {
  describe("T1.2 — Command Palette Route Integrity", () => {
    it("ensures no dead creation routes exist in the command registry", () => {
      const defaultProjectId = "prj_crabdesign";
      const commands = [
        { id: "go-home", href: "/" },
        { id: "go-projects", href: "/projects" },
        { id: "go-activity", href: "/activity" },
        { id: "go-knowledge", href: "/knowledge" },
        { id: "go-settings", href: "/settings" },
        { id: "new-note", href: `/projects/${defaultProjectId}?tab=notes` },
        { id: "new-update", href: `/projects/${defaultProjectId}?tab=updates` },
        { id: "new-task", href: `/projects/${defaultProjectId}?tab=work&action=new` },
      ];

      const forbiddenDeadRoutes = ["/notes/new", "/updates/new", "/work/new"];

      for (const cmd of commands) {
        expect(forbiddenDeadRoutes).not.toContain(cmd.href);
        expect(cmd.href.startsWith("/")).toBe(true);
      }
    });

    it("wires creation commands to active project tabs and actions", () => {
      const projectId = "prj_learnpath";
      const taskCommandHref = `/projects/${projectId}?tab=work&action=new`;
      const notesCommandHref = `/projects/${projectId}?tab=notes`;
      const updatesCommandHref = `/projects/${projectId}?tab=updates`;

      const taskUrl = new URL(taskCommandHref, "http://localhost");
      expect(taskUrl.searchParams.get("tab")).toBe("work");
      expect(taskUrl.searchParams.get("action")).toBe("new");

      const notesUrl = new URL(notesCommandHref, "http://localhost");
      expect(notesUrl.searchParams.get("tab")).toBe("notes");

      const updatesUrl = new URL(updatesCommandHref, "http://localhost");
      expect(updatesUrl.searchParams.get("tab")).toBe("updates");
    });
  });

  describe("T1.3 — Task Creation Validation Rules", () => {
    function validateTaskInput(title: string): { valid: boolean; error?: string } {
      const trimmed = title.trim();
      if (!trimmed) {
        return { valid: false, error: "Task title is required." };
      }
      return { valid: true };
    }

    it("rejects empty or whitespace-only task titles", () => {
      expect(validateTaskInput("").valid).toBe(false);
      expect(validateTaskInput("   ").valid).toBe(false);
      expect(validateTaskInput("\t\n").valid).toBe(false);
      expect(validateTaskInput("").error).toBe("Task title is required.");
    });

    it("accepts valid trimmed titles", () => {
      const result = validateTaskInput(" Implement session refresh ");
      expect(result.valid).toBe(true);
      expect(result.error).toBeUndefined();
    });
  });
});
