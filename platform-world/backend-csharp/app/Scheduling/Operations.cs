// 逐操作声明 FastEndpoints 路由、英文标签、权限和稳定 operationId。
namespace AIIS.Backend.app.Scheduling;

public static partial class ModuleManifest
{
    internal static readonly Operation[] Operations =
    [
        new(typeof(CalendarEndpoint), "calendar", "GET", "/api/v1/scheduling/calendar",
            "Scheduling - Calendar", "calendar_api_v1_scheduling_calendar_get", "scheduling.read"),
        new(typeof(EffectiveEndpoint), "effective", "GET", "/api/v1/scheduling/effective-config",
            "Scheduling - Configuration", "effective_api_v1_scheduling_effective_config_get", "scheduling.read"),
        new(typeof(PublicEffectiveEndpoint), "public_effective", "GET", "/api/v1/integration/scheduling/effective-config",
            "Scheduling - Configuration - Integration", "public_effective_api_v1_integration_scheduling_effective_config_get", "anonymous"),
        new(typeof(FieldsEndpoint), "fields", "GET", "/api/v1/scheduling/fields",
            "Scheduling - Fields", "fields_api_v1_scheduling_fields_get", "scheduling.read"),
        new(typeof(ToggleFieldEndpoint), "toggle_field", "PATCH", "/api/v1/scheduling/fields/{id}/enabled",
            "Scheduling - Fields", "toggle_field_api_v1_scheduling_fields__id__enabled_patch", "scheduling.config"),
        new(typeof(AddFieldEndpoint), "add_field", "POST", "/api/v1/scheduling/fields",
            "Scheduling - Fields", "add_field_api_v1_scheduling_fields_post", "scheduling.config"),
        new(typeof(SaveFieldEndpoint), "save_field", "PUT", "/api/v1/scheduling/fields/{id}",
            "Scheduling - Fields", "save_field_api_v1_scheduling_fields__id__put", "scheduling.config"),
        new(typeof(RecordsEndpoint), "records", "GET", "/api/v1/scheduling/records",
            "Scheduling - Records", "records_api_v1_scheduling_records_get", "scheduling.read"),
        new(typeof(RecordEndpoint), "record", "GET", "/api/v1/scheduling/records/{id}",
            "Scheduling - Records", "record_api_v1_scheduling_records__id__get", "scheduling.read"),
        new(typeof(PatchEndpoint), "patch", "PATCH", "/api/v1/scheduling/records/{id}/fields",
            "Scheduling - Records", "patch_api_v1_scheduling_records__id__fields_patch", "scheduling.write"),
        new(typeof(CreateEndpoint), "create", "POST", "/api/v1/scheduling/records",
            "Scheduling - Records", "create_api_v1_scheduling_records_post", "scheduling.write"),
        new(typeof(PublicRecordsEndpoint), "public_records", "GET", "/api/v1/integration/scheduling/records",
            "Scheduling - Records - Integration", "public_records_api_v1_integration_scheduling_records_get", "anonymous"),
        new(typeof(PublicRecordEndpoint), "public_record", "GET", "/api/v1/integration/scheduling/records/{id}",
            "Scheduling - Records - Integration", "public_record_api_v1_integration_scheduling_records__id__get", "anonymous"),
        new(typeof(PushEndpoint), "push", "POST", "/api/v1/integration/scheduling/records",
            "Scheduling - Records - Integration", "push_api_v1_integration_scheduling_records_post", "anonymous"),
        new(typeof(ShiftsEndpoint), "shifts", "GET", "/api/v1/scheduling/versions/{id}/shifts",
            "Scheduling - Shifts", "shifts_api_v1_scheduling_versions__id__shifts_get", "scheduling.config"),
        new(typeof(ToggleShiftEndpoint), "toggle_shift", "PATCH", "/api/v1/scheduling/shifts/{id}/enabled",
            "Scheduling - Shifts", "toggle_shift_api_v1_scheduling_shifts__id__enabled_patch", "scheduling.config"),
        new(typeof(AddShiftEndpoint), "add_shift", "POST", "/api/v1/scheduling/versions/{id}/shifts",
            "Scheduling - Shifts", "add_shift_api_v1_scheduling_versions__id__shifts_post", "scheduling.config"),
        new(typeof(SaveShiftEndpoint), "save_shift", "PUT", "/api/v1/scheduling/shifts/{id}",
            "Scheduling - Shifts", "save_shift_api_v1_scheduling_shifts__id__put", "scheduling.config"),
        new(typeof(CurrentShiftEndpoint), "current_shift", "GET", "/api/v1/integration/scheduling/current-shift",
            "Scheduling - Shifts - Integration", "current_shift_api_v1_integration_scheduling_current_shift_get", "anonymous"),
        new(typeof(TeamsEndpoint), "teams", "GET", "/api/v1/scheduling/teams",
            "Scheduling - Teams", "teams_api_v1_scheduling_teams_get", "scheduling.read"),
        new(typeof(TeamEndpoint), "team", "GET", "/api/v1/scheduling/teams/{id}",
            "Scheduling - Teams", "team_api_v1_scheduling_teams__id__get", "scheduling.read"),
        new(typeof(ToggleTeamEndpoint), "toggle_team", "PATCH", "/api/v1/scheduling/teams/{id}/status",
            "Scheduling - Teams", "toggle_team_api_v1_scheduling_teams__id__status_patch", "scheduling.config"),
        new(typeof(AddTeamEndpoint), "add_team", "POST", "/api/v1/scheduling/teams",
            "Scheduling - Teams", "add_team_api_v1_scheduling_teams_post", "scheduling.config"),
        new(typeof(SaveTeamEndpoint), "save_team", "PUT", "/api/v1/scheduling/teams/{id}",
            "Scheduling - Teams", "save_team_api_v1_scheduling_teams__id__put", "scheduling.config"),
        new(typeof(PublicTeamsEndpoint), "public_teams", "GET", "/api/v1/integration/scheduling/teams",
            "Scheduling - Teams - Integration", "public_teams_api_v1_integration_scheduling_teams_get", "anonymous"),
        new(typeof(VersionsEndpoint), "versions", "GET", "/api/v1/scheduling/versions",
            "Scheduling - Versions", "versions_api_v1_scheduling_versions_get", "scheduling.config"),
        new(typeof(VersionEndpoint), "version", "GET", "/api/v1/scheduling/versions/{id}",
            "Scheduling - Versions", "version_api_v1_scheduling_versions__id__get", "scheduling.config"),
        new(typeof(NewVersionEndpoint), "new_version", "POST", "/api/v1/scheduling/versions",
            "Scheduling - Versions", "new_version_api_v1_scheduling_versions_post", "scheduling.config"),
        new(typeof(ActivateEndpoint), "activate", "POST", "/api/v1/scheduling/versions/{id}/activate",
            "Scheduling - Versions", "activate_api_v1_scheduling_versions__id__activate_post", "scheduling.config"),
        new(typeof(CopyVersionEndpoint), "copy_version", "POST", "/api/v1/scheduling/versions/{id}/copy",
            "Scheduling - Versions", "copy_version_api_v1_scheduling_versions__id__copy_post", "scheduling.config"),
        new(typeof(DisableEndpoint), "disable", "POST", "/api/v1/scheduling/versions/{id}/disable",
            "Scheduling - Versions", "disable_api_v1_scheduling_versions__id__disable_post", "scheduling.config"),
        new(typeof(SaveVersionEndpoint), "save_version", "PUT", "/api/v1/scheduling/versions/{id}",
            "Scheduling - Versions", "save_version_api_v1_scheduling_versions__id__put", "scheduling.config"),
    ];
}

public sealed class CalendarEndpoint : SchedulingEndpoint;
public sealed class EffectiveEndpoint : SchedulingEndpoint;
public sealed class PublicEffectiveEndpoint : SchedulingEndpoint;
public sealed class FieldsEndpoint : SchedulingEndpoint;
public sealed class ToggleFieldEndpoint : SchedulingEndpoint;
public sealed class AddFieldEndpoint : SchedulingEndpoint;
public sealed class SaveFieldEndpoint : SchedulingEndpoint;
public sealed class RecordsEndpoint : SchedulingEndpoint;
public sealed class RecordEndpoint : SchedulingEndpoint;
public sealed class PatchEndpoint : SchedulingEndpoint;
public sealed class CreateEndpoint : SchedulingEndpoint;
public sealed class PublicRecordsEndpoint : SchedulingEndpoint;
public sealed class PublicRecordEndpoint : SchedulingEndpoint;
public sealed class PushEndpoint : SchedulingEndpoint;
public sealed class ShiftsEndpoint : SchedulingEndpoint;
public sealed class ToggleShiftEndpoint : SchedulingEndpoint;
public sealed class AddShiftEndpoint : SchedulingEndpoint;
public sealed class SaveShiftEndpoint : SchedulingEndpoint;
public sealed class CurrentShiftEndpoint : SchedulingEndpoint;
public sealed class TeamsEndpoint : SchedulingEndpoint;
public sealed class TeamEndpoint : SchedulingEndpoint;
public sealed class ToggleTeamEndpoint : SchedulingEndpoint;
public sealed class AddTeamEndpoint : SchedulingEndpoint;
public sealed class SaveTeamEndpoint : SchedulingEndpoint;
public sealed class PublicTeamsEndpoint : SchedulingEndpoint;
public sealed class VersionsEndpoint : SchedulingEndpoint;
public sealed class VersionEndpoint : SchedulingEndpoint;
public sealed class NewVersionEndpoint : SchedulingEndpoint;
public sealed class ActivateEndpoint : SchedulingEndpoint;
public sealed class CopyVersionEndpoint : SchedulingEndpoint;
public sealed class DisableEndpoint : SchedulingEndpoint;
public sealed class SaveVersionEndpoint : SchedulingEndpoint;
