const {
  STATUS,
  validateStatusTransition,
  requiresTransitionReason,
  getAllowedNextStatuses
} = require("../utils/statusHelpers");
const { validateCategory, getAllCategories } = require("../utils/categoryHelpers");
const { reportValidators } = require("../validators");
const ReportRepository = require("../repositories/ReportRepository");
const ActivityLogRepository = require("../repositories/ActivityLogRepository");
const SyncMetadataRepository = require("../repositories/SyncMetadataRepository");
const ProcessedOperationRepository = require("../repositories/ProcessedOperationRepository");
const ReportService = require("../services/ReportService");
const SyncService = require("../services/SyncService");

describe("Status Workflow & Permissions", () => {
  it("allows complete valid coordinator workflow including rejection and reopening", () => {
    expect(validateStatusTransition(STATUS.DRAFT, STATUS.SUBMITTED, "field_worker").valid).toBe(true);
    expect(validateStatusTransition(STATUS.SUBMITTED, STATUS.ASSIGNED, "coordinator").valid).toBe(true);
    expect(validateStatusTransition(STATUS.ASSIGNED, STATUS.IN_PROGRESS, "coordinator").valid).toBe(true);
    expect(validateStatusTransition(STATUS.IN_PROGRESS, STATUS.RESOLVED, "coordinator").valid).toBe(true);
    expect(validateStatusTransition(STATUS.RESOLVED, STATUS.IN_PROGRESS, "coordinator").valid).toBe(true);
    expect(validateStatusTransition(STATUS.SUBMITTED, STATUS.REJECTED, "coordinator").valid).toBe(true);
  });

  it("rejects invalid status transitions", () => {
    expect(validateStatusTransition(STATUS.DRAFT, STATUS.RESOLVED, "coordinator").valid).toBe(false);
    expect(validateStatusTransition(STATUS.SUBMITTED, STATUS.RESOLVED, "coordinator").valid).toBe(false);
    expect(validateStatusTransition(STATUS.RESOLVED, STATUS.DRAFT, "coordinator").valid).toBe(false);
    expect(validateStatusTransition(STATUS.DRAFT, STATUS.DRAFT, "coordinator").valid).toBe(false);
  });

  it("blocks field workers from coordinator-only transitions", () => {
    const res = validateStatusTransition(STATUS.SUBMITTED, STATUS.ASSIGNED, "field_worker");
    expect(res.valid).toBe(false);
    expect(res.code).toBe("FORBIDDEN");
  });

  it("requires reasons for rejection and reopening", () => {
    expect(requiresTransitionReason(STATUS.SUBMITTED, STATUS.REJECTED)).toBe(true);
    expect(requiresTransitionReason(STATUS.RESOLVED, STATUS.IN_PROGRESS)).toBe(true);
    expect(requiresTransitionReason(STATUS.ASSIGNED, STATUS.IN_PROGRESS)).toBe(false);
  });

  it("returns allowed next statuses per role", () => {
    expect(getAllowedNextStatuses(STATUS.DRAFT, "field_worker")).toEqual([STATUS.SUBMITTED]);
    expect(getAllowedNextStatuses(STATUS.SUBMITTED, "field_worker")).toEqual([]);
    expect(getAllowedNextStatuses(STATUS.RESOLVED, "coordinator")).toEqual([STATUS.IN_PROGRESS]);
  });
});

describe("Category & Input Validation", () => {
  it("validates approved infrastructure categories", () => {
    for (const cat of getAllCategories()) {
      expect(validateCategory(cat).valid).toBe(true);
    }
    expect(validateCategory("invalid_category").valid).toBe(false);
  });

  it("validates report create payload via Joi", () => {
    const valid = reportValidators.create.validate({
      title: "Broken water pump at Sector 4",
      description: "Main water pump stopped working after power surge this morning.",
      category: "broken_water_point",
      priority: "high",
      status: "submitted",
      location: { lat: 9.03, lng: 38.74, address: "Sector 4" }
    });
    expect(valid.error).toBeUndefined();

    const invalid = reportValidators.create.validate({
      title: "Short",
      description: "Too short",
      category: "unknown",
      status: "resolved"
    });
    expect(invalid.error).toBeDefined();
  });
});

describe("ReportService Workflow & Isolation", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("requires rejection reason and logs status change when valid", async () => {
    vi.spyOn(ReportRepository, "findById").mockResolvedValue({
      id: "rep-1",
      title: "Water outage in Zone B",
      description: "No water supply in Zone B since 6am.",
      status: "submitted",
      priority: "high",
      category: "service_interruption",
      creator_id: "user-1",
      server_version_number: 1,
      local_version_number: 1
    });

    await expect(
      ReportService.changeStatus("rep-1", "rejected", "coord-1", "coordinator", "   ")
    ).rejects.toThrow(/reason is required/i);

    const updateSpy = vi.spyOn(ReportRepository, "update").mockResolvedValue({
      id: "rep-1",
      title: "Water outage in Zone B",
      description: "No water supply in Zone B since 6am.",
      status: "rejected",
      priority: "high",
      category: "service_interruption",
      creator_id: "user-1",
      resolution_notes: "Rejected: Duplicate report",
      server_version_number: 2,
      local_version_number: 1
    });
    const logSpy = vi.spyOn(ActivityLogRepository, "create").mockResolvedValue({ id: "log-1" });

    const updated = await ReportService.changeStatus(
      "rep-1",
      "rejected",
      "coord-1",
      "coordinator",
      "Duplicate report"
    );

    expect(updated.status).toBe("rejected");
    expect(updateSpy).toHaveBeenCalledWith(
      "rep-1",
      expect.objectContaining({ status: "rejected", resolutionNotes: "Rejected: Duplicate report" })
    );
    expect(logSpy).toHaveBeenCalledWith(
      "rep-1",
      "status_change",
      "coord-1",
      "web",
      expect.objectContaining({ oldValue: "submitted", newValue: "rejected (Duplicate report)" })
    );
  });

  it("preserves prior resolution notes when reopening resolved report", async () => {
    vi.spyOn(ReportRepository, "findById").mockResolvedValue({
      id: "rep-2",
      status: "resolved",
      creator_id: "user-1",
      resolved_at: "2026-12-10T10:00:00.000Z",
      resolution_notes: "Replaced valve",
      server_version_number: 3
    });
    const updateSpy = vi.spyOn(ReportRepository, "update").mockResolvedValue({
      id: "rep-2",
      status: "in_progress",
      creator_id: "user-1",
      resolution_notes: "Previous resolution: Replaced valve\nReopened: Leak returned",
      server_version_number: 4
    });
    vi.spyOn(ActivityLogRepository, "create").mockResolvedValue({ id: "log-2" });

    await ReportService.changeStatus("rep-2", "in_progress", "coord-1", "coordinator", "Leak returned");

    expect(updateSpy).toHaveBeenCalledWith(
      "rep-2",
      expect.objectContaining({
        status: "in_progress",
        resolutionNotes: expect.stringContaining("Replaced valve")
      })
    );
    expect(updateSpy).toHaveBeenCalledWith(
      "rep-2",
      expect.objectContaining({
        resolutionNotes: expect.stringContaining("Reopened: Leak returned")
      })
    );
  });

  it("scopes listReports to creatorId for field workers", async () => {
    const findAllSpy = vi.spyOn(ReportRepository, "findAll").mockResolvedValue([]);
    vi.spyOn(ReportRepository, "countAll").mockResolvedValue(0);

    await ReportService.listReports({}, "worker-42", "field_worker", 20, 0);

    expect(findAllSpy).toHaveBeenCalledWith(
      expect.objectContaining({ creatorId: "worker-42" }),
      20,
      0
    );
  });
});

describe("SyncService Idempotency, Duplicate Prevention & Conflicts", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("returns original result without creating duplicate on idempotent retry", async () => {
    vi.spyOn(ProcessedOperationRepository, "findByIdempotencyKey").mockResolvedValue({
      id: "po-1",
      idempotency_key: "rep-1_create_key",
      report_id: "rep-1",
      result_status: "success",
      server_version: 1,
      response_payload: {
        operationId: "op-1",
        status: "success",
        reportId: "rep-1",
        serverVersion: 1
      }
    });
    const createSpy = vi.spyOn(ReportRepository, "create");

    const result = await SyncService.processOperations(
      [
        {
          id: "op-1",
          reportId: "rep-1",
          operationType: "create",
          idempotencyKey: "rep-1_create_key",
          reportData: {
            title: "Broken main water valve",
            description: "Water valve broken at intersection of 5th street.",
            category: "broken_water_point"
          }
        }
      ],
      "user-1",
      "field_worker"
    );

    expect(result.data.successCount).toBe(1);
    expect(result.data.results[0].idempotent).toBe(true);
    expect(createSpy).not.toHaveBeenCalled();
  });

  it("creates report and records idempotency key on first sync", async () => {
    vi.spyOn(ProcessedOperationRepository, "findByIdempotencyKey").mockResolvedValue(null);
    vi.spyOn(ProcessedOperationRepository, "findByOperationId").mockResolvedValue(null);
    vi.spyOn(ReportRepository, "findById").mockResolvedValue(null);
    const createSpy = vi.spyOn(ReportRepository, "create").mockResolvedValue({
      id: "rep-99",
      title: "Damaged electrical panel",
      description: "Control panel cover is broken and exposed to rain.",
      category: "damaged_equipment",
      priority: "high",
      status: "submitted",
      creator_id: "user-1",
      server_version_number: 1,
      local_version_number: 1
    });
    vi.spyOn(SyncMetadataRepository, "create").mockResolvedValue({});
    vi.spyOn(ActivityLogRepository, "create").mockResolvedValue({});
    const recordSpy = vi.spyOn(ProcessedOperationRepository, "record").mockResolvedValue({});

    const result = await SyncService.processOperations(
      [
        {
          id: "op-99",
          reportId: "rep-99",
          operationType: "create",
          idempotencyKey: "rep-99_create_1",
          reportData: {
            title: "Damaged electrical panel",
            description: "Control panel cover is broken and exposed to rain.",
            category: "damaged_equipment",
            priority: "high",
            status: "submitted"
          }
        }
      ],
      "user-1",
      "field_worker"
    );

    expect(result.data.successCount).toBe(1);
    expect(createSpy).toHaveBeenCalledWith(expect.objectContaining({ id: "rep-99", creatorId: "user-1" }));
    expect(recordSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        idempotencyKey: "rep-99_create_1",
        reportId: "rep-99",
        resultStatus: "success"
      })
    );
  });

  it("detects version conflict when server version is newer than client version", async () => {
    vi.spyOn(ProcessedOperationRepository, "findByIdempotencyKey").mockResolvedValue(null);
    vi.spyOn(ProcessedOperationRepository, "findByOperationId").mockResolvedValue(null);
    vi.spyOn(ReportRepository, "findById").mockResolvedValue({
      id: "rep-conflict",
      title: "Server updated title",
      description: "Server description length over twenty characters.",
      category: "safety_concern",
      priority: "high",
      status: "assigned",
      creator_id: "user-1",
      server_version_number: 3,
      local_version_number: 1
    });
    vi.spyOn(ActivityLogRepository, "create").mockResolvedValue({});
    vi.spyOn(ProcessedOperationRepository, "record").mockResolvedValue({});

    const result = await SyncService.processOperations(
      [
        {
          id: "op-c1",
          reportId: "rep-conflict",
          operationType: "update",
          serverVersionNumber: 1,
          idempotencyKey: "rep-conflict_update_1",
          reportData: { title: "Offline stale edit" }
        }
      ],
      "user-1",
      "field_worker"
    );

    expect(result.data.conflictCount).toBe(1);
    expect(result.data.results[0].status).toBe("conflict");
    expect(result.data.results[0].conflict.serverVersion).toBe(3);
  });
});
