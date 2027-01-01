import { describe, it, expect } from "vitest";
import { DemoSeniorsAdapter, validateSnapshot, searchSortSchools, rosterForSchool, admissionsForSchool, ROSTER_PREVIEW_CAP } from "./seniors-connector";
import { SEED_TICKETS, filterTickets, openTicketsBySchool, ticketsForSchool } from "./phase1";

describe("Phase 2b per-school detail (demo)", () => {
  it("every school has students/teachers/parents/admins/classes/admissions counts", async () => {
    const snap = await new DemoSeniorsAdapter().fetchSnapshot();
    for (const sc of snap.schools) {
      expect(sc.students).toBeGreaterThan(0);
      expect(sc.teachers).toBeGreaterThan(0);
      expect(sc.parentsLinked).toBeGreaterThan(0);
      expect(sc.admins).toBeGreaterThan(0);
      expect(sc.classes).toBeGreaterThan(0);
      expect(sc.admissionsPending).toBeGreaterThanOrEqual(0);
    }
    expect(snap.schools.reduce((a, s) => a + s.students, 0)).toBe(snap.totals.students);
  });
  it("basic roster preview per school: name/role/class-or-subject/status, no contact fields", async () => {
    const snap = await new DemoSeniorsAdapter().fetchSnapshot();
    for (const sc of snap.schools) expect(rosterForSchool(snap, sc.id).length).toBeGreaterThan(0);
    const teachers = rosterForSchool(snap, "demo-school-1", "teacher");
    expect(teachers.every((r) => r.role === "teacher" && r.classOrSubject.length > 0)).toBe(true);
    for (const r of snap.rosterPreview) {
      expect(Object.keys(r)).not.toContain("email");
      expect(Object.keys(r)).not.toContain("phone");
      expect(r.name).toContain("(demo)"); // synthetic labelled
    }
  });
  it("admissions link to a school", async () => {
    const snap = await new DemoSeniorsAdapter().fetchSnapshot();
    expect(admissionsForSchool(snap, "demo-school-1").length).toBe(1);
    expect(snap.admissions.every((a) => a.schoolId)).toBe(true);
  });
});

describe("Phase 2b privacy guardrails in validation", () => {
  const base = async () => JSON.parse(JSON.stringify(await new DemoSeniorsAdapter().fetchSnapshot()));
  it("rejects roster entries carrying email/phone/grades", async () => {
    for (const key of ["email", "phone", "marks", "dob"]) {
      const p = await base(); p.rosterPreview[0][key] = "x";
      expect(() => validateSnapshot(p)).toThrowError(/validation/);
    }
  });
  it("rejects roster preview over the per-school cap", async () => {
    const p = await base();
    p.rosterPreview = Array.from({ length: ROSTER_PREVIEW_CAP + 1 }, (_, i) => ({ ...p.rosterPreview[0], id: `r${i}` }));
    expect(() => validateSnapshot(p)).toThrowError(/validation/);
  });
  it("accepts older payloads without roster/admins (defaults, no crash)", async () => {
    const p = await base(); delete p.rosterPreview;
    for (const s of p.schools) { delete s.admins; delete s.classes; delete s.admissionsPending; }
    const snap = validateSnapshot(p);
    expect(snap.rosterPreview).toEqual([]);
    expect(snap.schools[0].admins).toBe(0);
  });
});

describe("Phase 2b search/sort + tickets by school", () => {
  it("searches by city and sorts by students/teachers/name/tickets", async () => {
    const snap = await new DemoSeniorsAdapter().fetchSnapshot();
    expect(searchSortSchools(snap.schools, { q: "mysuru" }).map((s) => s.id)).toEqual(["demo-school-2"]);
    expect(searchSortSchools(snap.schools, { sort: "students" })[0].id).toBe("demo-school-1");
    expect(searchSortSchools(snap.schools, { sort: "name" })[0].name).toContain("Demo International");
    const counts = openTicketsBySchool(SEED_TICKETS);
    expect(searchSortSchools(snap.schools, { sort: "tickets", openTicketsBySchool: counts })[0].id).toBe("demo-school-1");
  });
  it("tickets raised link to schools: counts, list and inbox filter", () => {
    expect(openTicketsBySchool(SEED_TICKETS).get("demo-school-1")).toBe(2);
    expect(ticketsForSchool(SEED_TICKETS, "demo-school-2").map((t) => t.code)).toEqual(["SEN-102", "SEN-100"]);
    expect(filterTickets(SEED_TICKETS, { schoolId: "demo-school-1" }).length).toBe(2);
    expect(filterTickets(SEED_TICKETS, { projectId: "seniors", schoolId: "demo-school-3" })[0].code).toBe("SEN-101");
  });
});
