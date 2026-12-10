import { createIcon } from "../create-icon"

/** Repasses */
export const TransferIcon = createIcon("TransferIcon", () => (
  <>
    <rect x="3" y="4" width="18" height="9" rx="2" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ stroke: "var(--ag-line, currentColor)", strokeOpacity: "var(--ag-line-opacity, 1)" }} />
    <circle cx="12" cy="8.5" r="1.75" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ stroke: "var(--ag-line, currentColor)", strokeOpacity: "var(--ag-line-opacity, 1)" }} />
    <path d="M5 18h14" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ stroke: "var(--ag-line, currentColor)", strokeOpacity: "var(--ag-line-opacity, 1)" }} />
    <path d="M16.5 15.5 19 18l-2.5 2.5" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ stroke: "var(--ag-line, currentColor)", strokeOpacity: "var(--ag-line-opacity, 1)" }} />
  </>
))

export default TransferIcon
