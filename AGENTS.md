<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Keep transfers in the existing /transfers URL with an Outlet parent and index leaf so owner detail navigation mounts correctly.
- Reuse rental-ui display primitives and shadcn controls for transfers to preserve the existing visual system.
- Store money as integer cents and derive net values in PostgreSQL to prevent client-side financial arithmetic tampering.
- Authorize transfer approvals using account-scoped protected role rows and a transactional RPC that locks the funding account, validates each transfer, reserves funds, and persists idempotent results and audit events.
- Keep approval distinct from bank execution; never mark money sent without a verified provider confirmation, and block execution until an actual bank adapter exists.
- Display prototype transfer data read-only only when signed out; never use demo rows or local browser state for financial authorization.
