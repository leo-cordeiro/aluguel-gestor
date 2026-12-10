import { createIcon } from "../create-icon"

/** Manutenções */
export const MaintenanceIcon = createIcon("MaintenanceIcon", () => (
  <>
    <rect x="3" y="8" width="18" height="12" rx="2" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ stroke: "var(--ag-line, currentColor)", strokeOpacity: "var(--ag-line-opacity, 1)" }} />
    <path d="M9 8V6a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ stroke: "var(--ag-line, currentColor)", strokeOpacity: "var(--ag-line-opacity, 1)" }} />
    <path d="M3 13h18" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ stroke: "var(--ag-line, currentColor)", strokeOpacity: "var(--ag-line-opacity, 1)" }} />
    <rect x="10.5" y="11.5" width="3" height="3.5" rx="1" stroke="none" style={{ fill: "var(--ag-line, currentColor)", fillOpacity: "var(--ag-line-opacity, 1)" }} />
  </>
))

export default MaintenanceIcon
