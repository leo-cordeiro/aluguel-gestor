import { createIcon } from "../create-icon"

/** Pagamentos */
export const PaymentIcon = createIcon("PaymentIcon", () => (
  <>
    <rect x="3" y="6" width="18" height="14" rx="2" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ stroke: "var(--ag-line, currentColor)", strokeOpacity: "var(--ag-line-opacity, 1)" }} />
    <path d="M6 6l8.5-2.8a1 1 0 0 1 1.3.7L16.3 6" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ stroke: "var(--ag-line, currentColor)", strokeOpacity: "var(--ag-line-opacity, 1)" }} />
    <path d="M21 10.5h-3.5a2.5 2.5 0 0 0 0 5H21" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ stroke: "var(--ag-line, currentColor)", strokeOpacity: "var(--ag-line-opacity, 1)" }} />
    <circle cx="17.5" cy="13" r="1" stroke="none" style={{ fill: "var(--ag-line, currentColor)", fillOpacity: "var(--ag-line-opacity, 1)" }} />
  </>
))

export default PaymentIcon
