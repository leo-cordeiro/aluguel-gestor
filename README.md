# Aluguel Gestor

You're a Product Designer with strong experience in B2B SaaS.

Create a high-fidelity responsive SaaS web application for a Brazilian real estate rental management platform.

The product is focused exclusively on rental property management for real estate agencies.

The platform helps property managers control their rental portfolio, properties, landlords, tenants, contracts, recurring charges, payments, owner transfers, expenses, maintenance requests, documents, and upcoming events.

Do NOT design this as a sales CRM.

The core product is:

Properties → Rental Contracts → Charges → Payments → Reconciliation → Owner Transfers → Renewals

The interface should feel like a modern B2B SaaS product designed for professional real estate management companies.

1. PRODUCT POSITIONING

Product concept:

“The operating system for rental property management.”

Core value proposition:

Manage your entire rental portfolio, from contract to payment and owner transfer, without losing control of deadlines, money, or operational issues.

The platform should help the property manager answer four questions immediately:

What is happening with my rental portfolio?

What requires my attention today?

How much money is expected, received, pending, and transferred?

Which contracts, properties, tenants, or landlords require action?

2. TARGET USERS

Primary user:

Rental Property Manager / Real Estate Agency Administrator

Typical company:

Small or medium-sized real estate agency

50–2,000 managed rental properties

Multiple landlords

Hundreds or thousands of tenants

Recurring monthly billing

Property management team

The interface should support users who work with large amounts of structured information every day.

Prioritize:

clarity

speed

data density

hierarchy

filters

search

bulk actions

clear statuses

financial transparency

operational alerts

3. VISUAL DIRECTION

Create a premium, modern B2B SaaS interface.

Use a design language inspired by shadcn/ui, with:

clean cards

subtle borders

compact spacing

accessible typography

neutral surfaces

clear status badges

modern tables

dropdown menus

command/search patterns

dialogs

drawers

tabs

tooltips

alerts

toast notifications

date pickers

segmented controls

Design system: https://www.figma.com/design/6EQCtW5l1vbXqPjXJWDMxM/shadcn-studio-figma-uikit-v2.0--Copy---Copy---Copy-?node-id=23507-355717&t=aSWEyWH3SYgol4wa-1

Do not make it look like a generic banking app.

The visual language should communicate:

trust + control + efficiency + financial clarity.

Use a desktop-first SaaS layout but make all major screens responsive.

4. GLOBAL LAYOUT

Create a persistent application shell.

Left sidebar navigation:

Dashboard

Properties

Contracts

Charges

Payments

Owner Transfers

Maintenance

Landlords

Tenants

Documents

Reports

Settings

At the bottom of the sidebar:

Help

Notifications

User profile

Top navigation:

Global search

Quick action button

Notifications

User avatar

Primary CTA:

+ New

Dropdown:

New Property

New Contract

New Charge

New Landlord

New Tenant

New Maintenance Request

5. DASHBOARD — RENTAL COMMAND CENTER

Create the main dashboard as an operational command center.

Header:

Good morning, Carlos

Subtitle:

“Here is what is happening across your rental portfolio today.”

Top KPI cards:

Managed Properties

1,248

Occupied

1,186

Vacant

62

Monthly Rent

R$ 2.48M

To Receive

R$ 248K

Overdue

R$ 27.4K

To Transfer

R$ 1.84M

Create a section:

Needs Attention

Display actionable cards:

🔴 8 overdue payments

R$ 27,400 pending

[View payments]

🟡 18 contracts expire in the next 60 days

[View contracts]

🟡 12 rent adjustments upcoming

[Review adjustments]

🟠 7 maintenance requests awaiting approval

[View requests]

Create:

Monthly Financial Overview

Large chart showing:

Expected

Received

Overdue

Transferred

Use a clean bar/line visualization.

Include month selector:

January → February → March → etc.

Create:

Portfolio Overview

Cards:

Occupancy rate

Vacancy rate

Average rent

Average contract duration

Renewal rate

Default rate

Create:

Recent Activity

Timeline:

Payment received

Contract renewed

Property registered

Maintenance approved

Owner transfer completed

Contract terminated

6. PROPERTIES — PORTFOLIO MANAGEMENT

Create a complete property management screen.

Header:

Properties

Subtitle:

“Manage every property in your rental portfolio.”

Primary CTA:

+ Add property

Search:

“Search by address, owner, tenant or property code”

Filters:

Status

Property type

City

Neighborhood

Landlord

Rent range

Occupancy

Contract status

View toggle:

Table / Cards

PROPERTY TABLE

Columns:

Property

Owner

Tenant

Status

Monthly Rent

Contract

Next Payment

Actions

Example:

Apartment 302
Savassi, Belo Horizonte

Owner:
Mariana Silva

Tenant:
Roberto Almeida

Status:
🟢 Occupied

Rent:
R$ 3,200

Contract:
Active

Next payment:
Oct 10

Statuses:

🟢 Occupied

🔵 Available

🟡 Contract Ending

🟠 Maintenance

🔴 Payment Issue

⚫ Inactive

7. PROPERTY DETAILS

Create a detailed property page.

Header:

Apartment 302

Status:
🟢 Occupied

Address:

Rua Pernambuco, 1234 — Savassi, Belo Horizonte

Primary actions:

Edit

Add expense

Create maintenance request

View contract

Create tabs:

Overview

Contract

Financial

Maintenance

Documents

History

PROPERTY OVERVIEW

Show:

Property type:
Apartment

Bedrooms:
3

Bathrooms:
2

Area:
94 m²

Monthly rent:
R$ 3,200

Condominium:
R$ 780

IPTU:
R$ 180

CURRENT TENANCY

Tenant:

Roberto Almeida

Contract:

01/10/2025 → 30/09/2027

Status:

Active

FINANCIAL SUMMARY

Monthly rent:
R$ 3,200

Average monthly expenses:
R$ 960

Management fee:
8%

Owner transfer:
R$ 2,240

PROPERTY TIMELINE

Create a visual timeline:

01/10/2025
Contract started

10/10/2025
First payment

10/01/2026
Rent adjustment

15/08/2026
Maintenance request

10/09/2026
Payment received

01/10/2026
Contract renewal window opens

8. NEW PROPERTY — MULTI-STEP CREATION

Create a progressive disclosure flow.

Step 1:

Property Information

Fields:

Property type

Property code

Address

Number

Complement

Neighborhood

City

State

ZIP code

Step 2:

Property Details

Bedrooms

Bathrooms

Parking spaces

Area

Furnished

Property condition

Step 3:

Ownership

Landlord

Ownership percentage

Management fee

Additional fees

Step 4:

Rental Configuration

Monthly rent

Condominium

IPTU

Insurance

Payment due date

Default penalty

Interest

Adjustment index

Step 5:

Documents

Upload:

Property deed

ID

Authorization

Other documents

Final step:

Review & Create Property

Show a summary before submission.

9. CONTRACTS

Create a contract management screen.

Header:

Rental Contracts

KPIs:

Active:
1,186

Expiring in 30 days:
8

Expiring in 60 days:
18

Pending renewal:
12

Filters:

Status

Expiration date

Property

Landlord

Tenant

Rent range

Renewal status

Table columns:

Contract

Property

Tenant

Rent

Start

Expiration

Status

Next action

Example status:

🟢 Active

🟡 Renewal soon

🟠 Renewal pending

🔴 Expired

⚫ Terminated

10. CONTRACT DETAILS

Create a detailed contract screen.

Header:

Contract #48291

Status:
🟢 Active

Property:
Apartment 302

Tenant:
Roberto Almeida

Landlord:
Mariana Silva

Contract information:

Start date

Expiration date

Monthly rent

Adjustment index

Next adjustment

Payment due date

Management fee

Guarantee

Create a prominent section:

Next Events

🟡 Rent adjustment

In 14 days

🟡 Renewal window

In 45 days

🟢 Next payment

Oct 10

Create:

Contract Timeline

Show all relevant events chronologically.

Actions:

Edit contract

Generate document

Send for signature

Start renewal

Terminate contract

11. CHARGES

Create a dedicated financial management screen.

Header:

Charges

Subtitle:

“Monitor expected and generated rental charges.”

KPIs:

Expected:
R$ 2.48M

Generated:
R$ 2.43M

Received:
R$ 2.10M

Overdue:
R$ 27.4K

Filters:

Period

Status

Property

Tenant

Landlord

Payment method

Amount

Due date

Table:

Tenant

Property

Reference

Due date

Amount

Status

Payment

Actions

Statuses:

🟢 Paid

🟡 Pending

🔴 Overdue

🔵 Processing

⚫ Cancelled

12. CHARGE DETAILS

Create a detailed drawer or page.

Example:

Charge #92831

Tenant:
Roberto Almeida

Property:
Apartment 302

Reference:
October 2026

Base rent:
R$ 3,200

Condominium:
R$ 780

IPTU:
R$ 180

Insurance:
R$ 45

Discount:
-R$ 100

Total:
R$ 4,105

Due date:
10/10/2026

Status:
Pending

Actions:

Send reminder

Copy PIX

Download invoice

Edit charge

13. PAYMENT MANAGEMENT

Create:

Payments

Show:

Expected

Received

Pending

Overdue

Create a reconciliation-style table.

Columns:

Payment

Tenant

Property

Amount

Date

Method

Status

Allow actions:

Mark as received

Reconcile

View details

Send receipt

14. OWNER TRANSFERS

Create a dedicated screen.

Header:

Owner Transfers

Subtitle:

“Track how much each landlord should receive.”

KPIs:

Available to transfer:
R$ 1.84M

Transferred:
R$ 1.62M

Pending:
R$ 220K

Table:

Landlord

Properties

Gross rent

Expenses

Management fee

Net transfer

Status

Example:

Mariana Silva

8 properties

R$ 28,400

-R$ 3,200 expenses

-R$ 2,272 management fee

R$ 22,928

Status:

🟢 Ready

Action:

View transfer

15. OWNER TRANSFER DETAILS

Create a financial statement.

Header:

Owner Transfer — Mariana Silva

Period:

September 2026

Income:

Apartment 302
R$ 3,200

House 18
R$ 4,800

Apartment 102
R$ 2,900

Expenses:

Maintenance
-R$ 380

Condominium
-R$ 780

Management fee
-R$ 872

Net transfer:

R$ 8,868

CTA:

Approve transfer

Send statement

16. MAINTENANCE

Create:

Maintenance Requests

KPIs:

Open:
27

Awaiting approval:
7

In progress:
12

Completed:
48

Table:

Request

Property

Tenant

Category

Cost

Status

Created

Statuses:

🔵 New

🟡 Awaiting approval

🟠 In progress

🟢 Completed

🔴 Blocked

17. MAINTENANCE DETAILS

Create a request detail page.

Example:

Maintenance #1284

Property:
Apartment 302

Tenant:
Roberto Almeida

Issue:

“Kitchen faucet is leaking.”

Category:

Plumbing

Timeline:

Request received

Property manager contacted

Technician assigned

Quote received

Owner approval

Work scheduled

Completed

Quote:

R$ 380

Actions:

Send to owner

Approve

Reject

Assign provider

18. LANDLORDS

Create:

Landlords

Show:

Name

Properties

Monthly revenue

Occupancy

Pending transfers

Contract status

Allow:

+ Add landlord

19. LANDLORD PROFILE

Create:

Mariana Silva

Overview:

8 properties

R$ 28,400 monthly rent

96% occupancy

0 overdue payments

Tabs:

Overview

Properties

Financial

Documents

History

20. TENANTS

Create:

Tenants

Columns:

Name

Property

Contract

Rent

Payment status

Contract expiration

Tenant profile:

Personal information

Current property

Contract

Payment history

Maintenance requests

Documents

Communication history

21. NOTIFICATIONS CENTER

Create a notification center with categories:

Financial

Payment overdue

Payment received

Transfer available

Contracts

Contract expiring

Rent adjustment

Document pending

Maintenance

New request

Approval needed

Work completed

Use priority:

🔴 Critical

🟡 Attention

🔵 Informational

22. REPORTS

Create a reporting area.

Reports:

Financial

Revenue

Receivables

Overdue payments

Transfers

Expenses

Portfolio

Occupancy

Vacancy

Average rent

Property performance

Contracts

Active

Expiring

Renewed

Terminated

Maintenance

Open requests

Average resolution time

Cost per property

Allow:

Export CSV

Export PDF

Date range

23. GLOBAL SEARCH

Create a command-style global search.

Shortcut:

⌘ K / Ctrl K

Search across:

Properties

Contracts

Landlords

Tenants

Charges

Payments

Example:

User types:

“Apartment 302”

Results:

Property

Contract

Tenant

Charges

Maintenance

24. EMPTY STATES

Design meaningful empty states.

Examples:

“No properties yet”

“Add your first rental property to start building your portfolio.”

CTA:

Add property

“No overdue payments”

“Great! All payments are currently up to date.”

“No maintenance requests”

“Your portfolio has no open maintenance requests.”

25. LOADING STATES

Create skeleton loading states for:

Dashboard

Tables

Property details

Financial data

Reports

26. ERROR STATES

Create realistic error handling.

Examples:

“Unable to load payments.”

CTA:

Try again

Form validation:

Invalid ZIP code

Missing landlord

Invalid rent amount

Invalid date

Contract expiration before start date

27. CONFIRMATION MODALS

Create confirmation dialogs for risky actions:

Delete property

Terminate contract

Cancel charge

Approve owner transfer

Reject maintenance request

Example:

“Terminate contract?”

“This action will close the contract and stop future recurring charges.”

Buttons:

Cancel

Terminate contract

28. RESPONSIVE DESIGN

Desktop is the primary experience.

Also create responsive adaptations for:

tablet

mobile

On mobile:

collapse sidebar

use bottom navigation or menu

convert tables into cards

preserve critical financial information

use sticky primary actions

prioritize alerts and upcoming events.

29. IMPORTANT UX PRINCIPLES

Follow these principles throughout the application:

1. Action over information

Do not simply display data.

Always make clear:

“What should I do next?”

2. Context before action

Before showing an action, show enough context for the user to understand the consequence.

3. Progressive disclosure

Do not overwhelm users with every financial field at once.

Show essential information first and advanced configuration when needed.

4. Financial transparency

Every amount should be explainable.

Users should understand:

Gross amount

Fees

Expenses

Adjustments

Net amount

5. Exception-first design

The system should make exceptions highly visible:

overdue

missing documents

expiring contracts

pending approval

failed payment

blocked transfer

maintenance issue

6. Dense but readable

This is a professional back-office product.

Do not create excessive whitespace that forces users to scroll unnecessarily.

Use compact tables and strong information hierarchy.

30. DESIGN SYSTEM

Build the UI using reusable components inspired by shadcn/ui.

Include:

Buttons

Inputs

Selects

Combobox

Date picker

Tables

Cards

Badges

Tabs

Dialogs

Drawers

Dropdown menus

Tooltips

Alerts

Toasts

Progress bars

Avatars

Breadcrumbs

Pagination

Command menu

Timeline

Charts

Financial cards

Status indicators

Create consistent states:

Default

Hover

Focus

Active

Disabled

Loading

Error

Success

31. ACCESSIBILITY

Follow WCAG principles.

Ensure:

sufficient contrast

visible focus states

keyboard navigation

semantic labels

accessible forms

status indicators that don't rely only on color

readable typography

minimum touch target sizes.

32. PROTOTYPE INTERACTIONS

Create realistic interactions.

Examples:

Dashboard → click overdue payments → Payments filtered to overdue.

Dashboard → click expiring contract → Contract detail.

Properties → Add property → multi-step form.

Property → Contract → Financial → Maintenance.

Charges → Payment → Reconciliation.

Owner transfer → View statement → Approve transfer.

Maintenance → Quote → Owner approval.

Contract → Renewal → renewal workflow.

33. MAIN PROTOTYPE FLOW

Build this primary end-to-end flow:

Dashboard

↓

Needs Attention

↓

“18 contracts expire in 60 days”

↓

Contracts

↓

Select contract

↓

Contract Detail

↓

Start renewal

↓

Review tenant + property + financial information

↓

Update contract

↓

Generate document

↓

Send for signature

↓

Confirmation

34. SECONDARY FINANCIAL FLOW

Build:

Dashboard

↓

Overdue payments

↓

Charges

↓

Charge details

↓

Payment received

↓

Reconciliation

↓

Owner transfer

↓

Transfer statement

↓

Approve transfer

35. THIRD FLOW — PROPERTY MANAGEMENT

Build:

Properties

↓

Add property

↓

Property information

↓

Ownership

↓

Rental configuration

↓

Documents

↓

Review

↓

Create property

↓

Property details

36. CONTENT AND DATA

Use realistic Brazilian data.

Use:

Brazilian names

Brazilian addresses

BRL currency

Brazilian phone numbers

CEP

CPF placeholders

Brazilian states

Brazilian real estate terminology.

Use realistic values such as:

R$ 1.800

R$ 2.450

R$ 3.200

R$ 5.800

Avoid lorem ipsum.

The product should feel like a real Brazilian SaaS application.

37. IMPORTANT

Do not create a generic dashboard template.

The interface must communicate that this is a specialized rental property management platform.

Prioritize:

portfolio visibility

financial control

contract management

payment management

owner transfers

maintenance

alerts

upcoming events

operational efficiency

The main UX concept should be:

“Show me what is happening, tell me what requires attention, give me the context, and let me solve it immediately.”

Create all screens as a coherent product, using one consistent design system, navigation structure, data model, visual language, and interaction model.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/a0ee84ce-68b4-4c8b-969e-80ff1ed56a43).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
