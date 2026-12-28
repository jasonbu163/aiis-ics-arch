# PW initial setup and user guide

[中文](initial-setup-and-user-guide.zh-CN.md) · [PW docs](README.md)

- Implementers and admins start with section 1 and select modules in section 2.
- Operators can follow a menu link in section 2, use the values in section 3 and follow the guide to save, find and correct records.
- Integrators can choose an input in section 3, follow the linked Swagger or HTTP examples and reconcile in the Web app.

## 1. First sign-in

1. Start with a deployed application, prepared schema and initial administrator. No field data is needed. Obtain Web and backend addresses, account, grants and a privately supplied password. Sign in on the Web. For missing accounts, failed login or unavailable service stop entry and have operations check [deployment and initialization](../deployment/README.md) · [backend settings](backend-configuration-guide.md).
2. Confirm username and role. Compare the sidebar with the table. Using the daily account open permitted lists and check query, create or edit controls. Empty lists can be queried. Modules and page grants determine navigation. Verify backend capabilities and data scope separately from admin configuration and trusted-network integration. Sign in again after role changes.
3. Compare the business date with the Shanghai calendar and the first detail with response timestamps. Creation records storage, update records change, sampling records the event and refresh repeats a read. Inventory fields, options and sources before adding missing keys.

Use synthetic data only in an authorized isolated environment. Shift dates and filters together in Asia/Shanghai. Use past sample times with `+08:00`. Check keys first and replace occupied ones throughout. Records may persist. Submit each event once to one backend. Reconcile uncertain results before further action. Never retry automatically or write via the other backend. Sign in again after switching.

## 2. Suggested order · Select independent branches

|Menu and guide|Prerequisite and setup|First input → readback|When to skip|
|---|---|---|---|
|[System](system-management-guide.md)|Admin → User Management|Add operator → find role by username|Suitable account exists|
|[Plan Management](generic-plan-performance-guide.md#plan)|Write grant, example uses shared and local fields|Web or integration → Plan List|Performance only|
|[Performance Management](generic-plan-performance-guide.md#performance)|Configure reported automatic keys, plan optional|Integration → Performance List|Planning only|
|[Quality](quality-management-guide.md)|Independent, local fields for measurements|Web or integration → Quality List|No testing|
|[Scheduling](scheduling-management-guide.md)|Check menu access and Python network isolation, configure teams and effective version with shifts|Records → Schedule calendar|No roster|
|[Maintenance Management](maintenance-management-guide.md)|Independent, check stop and service options in Configuration Management|Add in register → search line and task|No logs|
|[Acquisition Data](../../docs/acquisition-data-guide.md)|Adopt acquisition and register ordinary source|Sample POST → Realtime Data and Acquisition History|No raw facts|
|[Device Status](../../docs/equipment-status-process-monitoring-guide.md#device)|Enable observation, configure source, area, metric, latest slot and card|latest → Temp Process|History only|
|[Process Monitoring](../../docs/equipment-status-process-monitoring-guide.md#process)|Share observation source, area and metric, configure history slot and chart|history → Temperature Curve|Live only|
|[Energy Management](energy-management-guide.md)|Configure separate sampling group, meter, metric and energy registration|Registered POST → admins check samples in Data Management, authorized readers check usage in Energy Stats|No meters, prices independent|

## 3. Synthetic example · Heating line

|Object|Inputs|
|---|---|
|Task, product, order|`GUIDE-A-001` · `PRODUCT-A` · `MES-A-001`|
|Date, team, line, device|2027-01-20 · Demo Team A · `LINE-A` · `MOTOR-A`|
|Target, output, test|120 m · 45 → 120 m · Thickness 1.25 → 1.24 → 1.23 mm|
|PLC|external-a · PLC-A · gen-a · DB 21 · external-sample-001 · demo_counter = 42 · 17:00|
|Observation|sma-demo-1 · heatZone1 · zone1Actual = 810.2 °C · zone1Set = 815 °C · 10:15|
|Energy|training-collector · electricity · meter-01 · energyInterval = 2.5 kWh · 10:00–10:15|

1. Create the five fields and plan. Verify new, running after two reports and finally explicit completed. Performance synchronizes status and eligible length by task number. Enter, correct and merge the quality result. Find the number in all three lists. Quality remains independent.
2. Choose a free Shanghai date today or later for scheduling and the actual practice date for maintenance. Matching team, equipment, line or text task numbers only aid comparison. There is no automatic dispatch. Forms take current revisions. Substitute IDs from effective configuration and team reads for schedule integration, then use the returned record ID for detail.
3. On the trusted network simulate field senders using the guides. Use recent past times formatted like `2027-01-20T10:15:00+08:00`. Check point, card, chart and usage independently. Use the history list ID for one cycle, source/task/target for observations and task attribution for energy. There is no automatic conversion across domains.

## 4. Before launch

- [ ] Web readiness — verify accounts, least privilege, enabled modules, fields and options by role.
- [ ] External input — name owners for performance, raw facts, both observations, meters and price feeds. Check required sources and first receipts.
- [ ] Environment and site — isolate training, confirm timezone, units, network, switches, point mapping and SPC source.
- [ ] Read the first record by key and check event time and handling for refusals, duplicates and uncertain commits.
- [ ] Record an owner and review date for each pending connection. Obtain separate launch approval.
