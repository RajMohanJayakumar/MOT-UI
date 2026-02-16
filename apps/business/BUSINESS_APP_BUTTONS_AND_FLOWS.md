# Business App – Buttons and End-to-End Flows

## 1. Scope

This document describes the main user-facing flows in the **Business** application, focusing on:
- Global navigation (desktop & mobile)
- **Live** page (orders / services / queue)
- **Manage** page (modes, sections, branch & business context)
- **Create Visit** wizard (orders & services)
- How these map to key backend routes in `MOT-Go/routes/business.go`

---

## 2. Global Navigation (`BusinessNavigation.tsx`)

### 2.1 Desktop top bar

Rendered on all non-auth pages except `/no-access` and `/my`.

**Main elements & buttons**

- **Logo ("Make On Time")**  
  - Click → navigate to `/my`.

- **Business context tree (BusinessContextTree)**  
  Visible when the user has or can have a business context.  
  - Selecting a **business** → updates `activeBusinessId`, invalidates queries (`['business','dashboard','orders','services','items','staff','branches','inventory','analytics']`) and refreshes data for the new business.
  - Selecting a **branch** → updates `activeBranchId`, invalidates branch-specific queries (`['branch','orders','analytics']`).
  - **Switch to Customer** action (inside the tree)
    - Opens `http://localhost:3001/discover` in a **new tab**, keeping the business session.

- **Branch selector (BranchSelector)** – only when a business is active and not on `/manage`  
  - Top-level button (pill with branch name, default **All Branches**) opens dropdown.
  - Dropdown content:
    - **All Branches** row
      - Click → clears branch filter (`onBranchChange(0)`), badge shown when no branch is selected.
    - One row per **branch**
      - Click → calls `onBranchChange(branch.id)`, closes dropdown; active branch shows a check icon; `Main` pill for `is_main_branch`.

- **Work section navigation**  
  These are always visible when the user has business access:
  - **Live** button (icon: `Radio`) → navigate to `/live`.
  - **Analytics** button (icon: `BarChart3`) → navigate to `/analytics`.

- **Manage navigation**  
  Only shown when `canManageBusiness || canManageBranch` from `usePermissions()`:
  - **Manage** button (icon: `Settings`) → navigate to `/manage`.  
    - Highlighted when current path starts with `/manage`.

- **Right-side utilities**
  - **Language switcher** → per-user language toggle.
  - **Theme toggle** → light / dark.
  - **Notification bell** → opens notification center modal.
  - **User profile menu** (`UserProfile` component)
    - **Profile** → navigate to `/profile`.
    - **Settings** → navigate to `/settings`.
    - **Logout** → clears auth session then redirects to `/auth/login`.

### 2.2 Mobile navigation

- **Bottom navigation bar** (fixed, 4 buttons)
  - **Home** → `/my`
  - **Live** → `/live`
  - **Analytics** → `/analytics`
  - **Manage** → `/manage`

- **Mobile top bar**
  - Logo **MOT Business** → `/my`
  - **Theme toggle**
  - **Business context tree** (same business/branch switch and "Switch to Customer" behavior as desktop, hidden on `/manage`).
  - **Notification bell**

---

## 3. Live Page (`/live`, `app/live/page.tsx`)

### 3.1 Top bar

- **Mobile menu button** (icon: `Menu`)  
  - Toggles the left sidebar on small screens.

- **Live title + status pill**
  - Status pill shows **Live** (connected) or **Connecting**; icon switches between `Wifi` and `WifiOff` based on WebSocket status.

- **Mode switcher (center, desktop)**
  - Buttons: **Active**, **Orders**, **Services** (config from `NAVIGATION_MODES`).
  - Clicking a mode:
    - Pushes new URL: `/live?mode=<mode>&section=<first-section-of-mode>`.
    - Closes mobile sidebar (if open).

- **Right-side action buttons**
  - **New** (primary, `data-testid="create-visit-button"`)
    - Sets `showVisitModal = true` → opens **CreateVisitModal** (unified order/service wizard).
  - **Quick Order** (outline, shown only when there are order items)
    - Sets `showOrderModal = true` → opens `CreateVisitModal` with `initialType="order"`.
  - **Quick Service** (outline, shown only when there are services)
    - Sets `showServiceModal = true` → opens `CreateVisitModal` with `initialType="service"`.
  - **Refresh** (icon-only, `RefreshCw`)
    - Calls `refreshAll()` which refetches orders and queue data.

### 3.2 Sidebar (modes & sections)

- **Mode selector (mobile-only block)** – same **Active / Orders / Services** buttons, but stacked; clicking behaves like desktop mode switch.
- **Mode description** – read-only text summarizing the current mode.
- **Section list**
  - For each mode:
    - **Active** → one section: **Dashboard** (currently the active-orders grid).
    - **Orders** → sections **All Orders** and **Statistics**.
    - **Services** → section **Service Queue**.
  - Clicking a section updates URL to `/live?mode=<mode>&section=<section>` and updates main content.

### 3.3 Active mode – active orders grid

For each active order card (status not `completed` / `cancelled`):

- **Status badge** – shows status label and color (`pending`, `confirmed`, `preparing`, `ready`, `completed`, `cancelled`).
- **Next-status button**
  - Text & target depend on current status:
    - `pending` → **Confirm** (→ `confirmed`)
    - `confirmed` → **Start Preparing** (→ `preparing`)
    - `preparing` → **Mark Ready** (→ `ready`)
    - `ready` → **Complete** (→ `completed`)
  - Clicking calls `handleStatusUpdate(order.id, nextStatus)` which uses `useUpdateOrderStatus` to update backend and shows a toast.
- **Verify PIN** button (only when order has `completion_pin` and status `ready`)
  - Opens **VerifyCompletionPinModal** for that order; after successful verification, the order can be completed.
- **Cancel** button
  - Triggers `handleCancelOrder(order.id)`:
    - Shows `confirm(...)`; if user confirms, sends `status: 'cancelled'` via `useUpdateOrderStatus` and shows success/error toast.

### 3.4 Orders mode – list & filters

**Buttons & controls**

- **Search box** – free-text search over order id/number/customer/phone.
- **Filters button** (Filter icon)
  - Toggles advanced filter panel.
  - Inside the panel: **Date range** chips: Today / Last 7 Days / Last 30 Days / All Time.
- **Status filter chips row**
  - Buttons: All, Active, Pending, Confirmed, Preparing, Ready, Completed, Cancelled.  
  - Clicking a chip sets `statusFilter` and refilters the list.

For each order row (collapsed):
- Click anywhere on the row → toggles expanded details.

Expanded view buttons:
- **Next-status** (same status progression logic as in Active mode).
- **Cancel Order** – when status is not completed/cancelled; behaves like the Cancel button in Active mode.

### 3.5 Services mode – service queue cards

Each service queue entry (where `queue_type === 'service'`):

- **Start** button (status `waiting`)
  - Calls `handleServeEntry(entry.id)` → invokes `useServeQueueEntry` to mark as serving.
- **Complete** button (status `serving`)
  - Calls `handleCompleteService(entry.id)` → invokes `useCompleteQueueEntry` and shows success/error toast.
- **Cancel** button (status `serving`)
  - Calls `handleCancelService(entry.id)` → invokes `useCancelQueueEntry` after confirmation.
- Completed/cancelled entries show **Done** or **Cancelled** labels instead of action buttons.

### 3.6 Live page modals

- **CreateVisitModal** (opened by **New**, **Quick Order**, **Quick Service**; details in section 4).
- **CreateQueueEntryModal** (optional queue-only creation; opened when `showQueueModal` is wired to a button).
- **VerifyCompletionPinModal** (opened from **Verify PIN** on active orders).

---

## 4. Create Visit Wizard (`CreateVisitModal.tsx`)

### 4.1 Steps & navigation buttons

Steps: **Type → Customer → Items → Options → Confirmation**.

- **Header step indicators** – numbered circles, turn green with a check when past steps are completed.
- **Back / Cancel button** (footer, left):
  - On first step (**Type**): label **Cancel** → closes modal.
  - On other steps: label **Back** (with arrow) → goes to previous step.
- **Next / Create button** (footer, right):
  - Label **Next** on intermediate steps, **Create** on **Options** step.
  - Disabled until `canProceed()` is satisfied: name filled on Customer, cart not empty on Items, etc.
  - On **Options** step, calls `handleSubmit()` → creates order/queue entry and advances to **Confirmation**.

### 4.2 Type step (Order vs Service)

Two large card buttons:
- **New Order** – sets `visitType='order'`, moves to **Customer**.
- **New Service** – sets `visitType='service'`, moves to **Customer`.

If there are no services but there are order items, the wizard auto-skips this step and starts at **Customer** with `visitType='order'`.

### 4.3 Customer step

- **Customer Name*** – required input; must be non-empty to proceed.
- **Phone** / **Email** – optional; as the user types, `useCustomerSearch` looks for matches.
- When an exact match is found:
  - A banner shows **Found existing customer** with **Use Profile** button → sets `selectedCustomer` and fills name/phone/email.
- If a customer is already selected:
  - Banner shows their info with **Change** button → clears selection and returns to editable inputs.

### 4.4 Items step

- **Category sidebar**
  - **All Items** button – clears category filter.
  - One button per category – filters items grid to that category.

- **Items grid**
  - Each item card is clickable:
    - Click → adds/increments that item in the **cart**.
    - When in cart, a badge shows current quantity.

- **Cart panel**
  - Shows line items with **-**, **+**, and **trash** buttons:
    - **+ / -** adjust quantity (removing items when qty hits 0).
    - **Trash** removes the item from the cart.

### 4.5 Options step

- If `visitType='order'`:
  - **Order Type** buttons: Dine in, Takeaway, Delivery, Pickup.
- If `visitType='service'`:
  - **Party Size** number field.
- **Notes** textarea – optional special requests.
- Info banner states that the customer will be automatically added to the queue.

### 4.6 Confirmation step

- Shows success state for:
  - **Order** – order number; PIN and QR code when available; tracking link.
  - **Service** – queue number and tracking details.
- **Copy PIN** button – copies completion PIN to clipboard.
- **Copy Link** button – copies tracking URL.
- **Done** button – calls optional `onSuccess(result)` callback and closes the modal.

---

## 5. Manage Page (`/manage`, `app/manage/page.tsx`)

### 5.1 Top bar – context & selectors

- **Mobile sidebar toggle** (Menu / X) – opens or closes left sidebar on small screens.
- **Context toggle** – two buttons:
  - **Business** – sets `context=business`, defaults to catalog/services.
  - **Branch** – sets `context=branch`; if a branch id is available, includes `branch=<id>` in the URL.
- **Business selector**
  - Button shows current business name; clicking opens dropdown listing all businesses from `businessContexts`.
  - Clicking a row → calls `handleBusinessChange(business_id)`:
    - Updates active business; invalidates `['business','branches','services','items']`; navigates to `?mode=catalog&section=services`.
- **Branch selector** (only when `context=branch`)
  - Button shows selected branch or **Select Branch** with amber warning style.
  - Dropdown lists available branches; clicking a row sets active branch and `branch=<id>` query param.

### 5.2 Mode switcher bar

- Horizontal list of modes (from `NAVIGATION_MODES`):
  - **Operations** – Station Board, Billing, Customer Activity, Sessions, Tasks.
  - **Catalog** – Services, Products, Tags, Self-Order QR.
  - **Team** – Staff, Stations, Branches (business only).
  - **Settings** – Process Stages, Tax Settings, Notifications.
- Clicking a mode button:
  - Computes the first visible section for that mode given current context (business vs branch).
  - Updates URL `?mode=<mode>&section=<section>&context=<context>[&branch=<id>]`.

### 5.3 Sidebar – sections

- For the current mode, a vertical list of **section buttons** is shown.
- Each button:
  - Navigates by updating `section=<id>` in the query string.
  - Highlights when active.
  - Is disabled when in **branch** context and no branch is selected but the section needs a branch.

### 5.4 Branch required prompt

- When context = **branch** and no branch is selected, instead of rendering a tab:
  - Shows **Select a Branch** message with explanation.
  - Renders one **branch button** per available branch; clicking a button selects that branch and continues to the current tab.

### 5.5 Tab content

- Resolved via `TabContent(section, businessId, branchId?)`:
  - Operations: `StationBoardTab`, `BillingTab`, `CustomerActivityTab`, `StationSessionsTab`, `TasksTab`.
  - Catalog: `ServicesTab`, `OrdersTab`, `TagsTab`, `SelfOrderQRTab`.
  - Team: `StaffTab`, `StationsTab`, `BranchesTab`.
  - Settings: `ProcessStagesTab`, `TaxSettingsTab`, `NotificationSoundSettingsTab`.
- Each tab has its own internal buttons (e.g. add/edit/delete entities, configure process stages, staff invites); see individual tab components in `components/manage/` for per-screen details.

---

## 6. Backend Business & Queue Routes (`MOT-Go/routes/business.go`)

These Go routes back the business app features described above:

- **Public**
  - `GET /business/categories` – public categories for discovery.
  - `GET /business/:id` – public business profile.
- **Authenticated business management**
  - `POST /business` – create business.
  - `GET /business/my` – list businesses owned by the authenticated user.
  - `PUT /business/:id` – update business.
  - `DELETE /business/:id` – delete business.
- **Dashboard & analytics** (used by dashboard/analytics views)
  - `GET /biz/:business_id/dashboard` – overview metrics.
  - `GET /biz/:business_id/realtime` – live metrics.
  - `GET /biz/:business_id/orders/active` – active orders list.
  - `GET /biz/:business_id/queue/status` – queue statistics.
  - `GET /biz/:business_id/staff/performance` – staff performance.
  - `GET /biz/:business_id/revenue/chart` – revenue chart data.
  - `GET /biz/:business_id/products/top` – top products.
- **Queue management** (driven by Live page queue/service buttons)
  - `PUT /biz/:business_id/queue/:queue_id/serve` – serve a queue entry (e.g. service Start).
  - `PUT /biz/:business_id/queue/:queue_id/skip` – skip an entry.
  - `PUT /biz/:business_id/queue/:queue_id/no-show` – mark as no-show.
- **Staff & support**
  - `GET /staff` – list staff for authenticated business context.
  - `GET /biz/:business_id/support/conversations` / `POST /...` – list & create support conversations.
  - `GET /biz/:business_id/support/conversations/:id` – conversation details.
  - `GET /biz/:business_id/support/conversations/:id/messages` – list messages.
  - `POST /biz/:business_id/support/messages` – send a new message.

---

## 7. Catalog Tabs – Services, Orders, Tags (Manage → Catalog)

This section goes deeper into the **Catalog** mode of `/manage`, describing what each button does inside:
- **ServicesTab** – service templates / branch services.
- **OrdersTab** – order items / products and stock.
- **TagsTab** – shared tags for services & orders.

### 7.1 ServicesTab – buttons & flows

Entry: `/manage?mode=catalog&section=services`.

**Sub‑tabs row**

- Buttons: **All Templates / All Services** and **Categories** (labels vary by context).
- Clicking a sub‑tab:
  - Updates query params `tab=services&subtab=<id>` and reloads the relevant view.

**All Services sub‑tab**

- **Search services…** input
  - Filters the list client‑side by name and description.
- **View toggle** (grid / list)
  - Two icon buttons:
    - Grid (`Grid3x3`) – default; shows cards with images, price, duration, tags.
    - List (`List`) – compact rows.
- **Import** (branch context only)
  - Visible only when:
    - `branchId` is set (branch context) **and**
    - there are business‑level services to import.
  - Click:
    - Opens “Import from Business” modal with list of:
      - **Services** not yet imported into this branch.
    - In the modal, each row has a button:
      - **Click row** → clones that service as a new branch service (pre‑filled via `handleImportFromBusiness('service')`), closes modal and opens **Create Service** for fine‑tuning.
- **Add Service**
  - Click:
    - If there is at least one service category:
      - Opens **CreateServiceModal** with empty (or duplicated/imported) data.
    - If there are **no** categories:
      - Opens **Category Required** warning modal instead (see below).

Per‑service actions (cards and rows):

- **More (⋮) menu** on each service:
  - **Edit**
    - Opens **EditServiceModal** pre‑filled with service data.
    - On save → calls `useUpdateService` and refreshes list.
  - **Duplicate**
    - Opens **CreateServiceModal** pre‑filled with “_Copy_” name and same fields.
    - New service is created inactive by default so it can be reviewed.
  - **Activate / Deactivate**
    - Toggles `is_active` via `useUpdateService`.
    - Badges on the card / row update to **Active** / **Inactive**.
  - **Delete**
    - Shows browser `confirm()` first.
    - On confirm → calls `useDeleteService` and removes the service.
- **Category chip**, **Active/Inactive chip**, **Tags**
  - Purely informational; clicking them does not change state.
- **Service image(s)**
  - Clicking the image or carousel opens **ImageLightbox** with all associated media.

**Categories sub‑tab**

- **Add Category**
  - Opens **CreateCategoryModal** with fields:
    - Name, description, etc.
  - On save → category becomes available for assigning services.
- **Category cards**
  - **Edit** icon:
    - Opens **EditCategoryModal**; saving updates the category.
  - **Delete** icon:
    - Opens **DeleteConfirmationModal`; confirmation permanently deletes the category.
- **Empty state**
  - When there are no categories:
    - Shows helper text and primary **Add Category** button.
    - In branch context, also shows **Import from Business**:
      - Opens Import modal listing business categories not yet imported for this branch.

**Category Required warning**

- Trigger:
  - User clicks **Add Service** while there are zero categories.
- Modal buttons:
  - **Cancel** – closes the warning.
  - **Create Category** – closes the warning and automatically switches to the **Categories** sub‑tab for the user to create the first category.

### 7.2 OrdersTab – buttons & flows

Entry: `/manage?mode=catalog&section=orders`.

**Sub‑tabs row**

- Buttons: **All Templates / All Items** and **Categories**.
- Clicking a sub‑tab:
  - Updates query params `tab=orders&subtab=<id>` and reloads the relevant view.

**All Items sub‑tab**

- **Stock Alerts** banner (optional)
  - Appears when **low‑stock** or **out‑of‑stock** items exist.
  - Text summarizes counts (e.g., “3 items out of stock, 5 items low on stock”).
- **Search order items…** input
  - Filters items by name and description.
- **Stock filter** select
  - Options: **All Stock**, **Low Stock**, **Out of Stock**.
  - Changes which subset of items is shown, using pre‑computed low/out‑of‑stock lists.
- **View toggle** (grid / list)
  - Same behavior as Services:
    - Grid cards vs list rows.
- **Import** (branch context only)
  - Visible only when:
    - `branchId` is set and
    - there are business‑level order items or categories to import.
  - Click:
    - Opens **Import from Business** modal (items or categories).
    - For **items**:
      - Each row → **Import** button clones an item into this branch (marking it as child via `parent_item_id`).
    - For **categories**:
      - Each row → **Import** button creates a branch category referencing the business parent.
- **Add Item**
  - If categories exist:
    - Opens **CreateOrderItemModal** with required fields (price, category, inventory flags, etc.).
  - If there are no categories:
    - Opens **Category Required** warning (see below).

Per‑item actions (cards and rows):

- **More (⋮) menu**:
  - **Edit Item**
    - Opens **EditOrderItemModal**; saving calls `useUpdateOrderItem`.
  - **Duplicate**
    - Opens **CreateOrderItemModal** pre‑filled with data; new item is inactive by default.
  - **Activate / Deactivate**
    - Toggles `is_active` and updates status chips.
  - **Delete**
    - Shows `confirm()` and then calls `useDeleteOrderItem`.
- **Stock indicators**
  - “Stock: N” label + colored badge:
    - **In Stock** (green), **Low Stock** (amber), **Out of Stock** (red).
  - These are computed and read‑only.
- **Tags**
  - Appear as small gray chips; read‑only and managed via **TagsTab**.

**Categories sub‑tab**

- **Import** (branch only)
  - Opens Import modal listing business order categories not yet imported.
  - Each row has **Import** button; clicking clones the category into the branch.
- **Add Category**
  - Opens **CreateCategoryModal** for order categories.
- **Category cards**
  - **Edit** icon → **EditCategoryModal**.
  - **Delete** icon → **DeleteConfirmationModal**.
- **Empty state**
  - When there are no categories:
    - Shows helper text and **Add Category** button.

**Category Required warning**

- Trigger:
  - User clicks **Add Item** while there are zero categories.
- Modal buttons:
  - **Cancel** – closes the warning.
  - **Create Category** – closes the warning and switches to **Categories** sub‑tab.

### 7.3 TagsTab – buttons & flows

Entry: `/manage?mode=catalog&section=tags`.

Tags are **shared between services and orders** and can be managed at business or branch level.

**Header region**

- Title and subtitle explaining that tags apply to both services and orders.
- **Search tags…** input
  - Filters tags by name.
- **Import** (branch context only)
  - Shown when there are business‑level tags not yet imported for this branch.
  - Click → opens **Import Tag from Business** modal listing available tags.
- **Add Tag**
  - Opens **Create Tag** modal.

**Tag cards**

- Each card shows:
  - A color dot with the tag color.
  - Tag name.
  - “Imported from business” label when `parent_tag_id` is set.
- Hover actions:
  - **Edit** icon
    - Opens **Edit Tag** modal with fields pre‑filled.
  - **Delete** icon
    - Opens **Delete Tag** confirmation modal.

**Create Tag modal**

- Fields:
  - **Name** (text).
  - **Color** (color picker).
- Buttons:
  - **Cancel** – closes modal and resets local state.
  - **Create** – calls `useCreateServiceTag` with:
    - `applies_to='service,order'` so tags work for both entities.
  - Disabled while saving or when name is empty.

**Edit Tag modal**

- Same fields as “Create”.
- Buttons:
  - **Cancel** – closes without saving.
  - **Save** – calls `useUpdateServiceTag` with new name/color.

**Delete Tag modal**

- Uses shared `DeleteConfirmationModal`.
- Buttons:
  - **Cancel** – closes without deleting.
  - **Delete** – calls `useDeleteServiceTag` and removes the tag.

**Import Tag from Business modal**

- Lists each business tag that is not yet imported.
- Each row:
  - Color dot and tag name.
  - Entire row is a button:
    - Click → clones tag into the branch via `useCreateServiceTag` with `parent_tag_id` pointing to the business tag.
- Footer:
  - **Close** button – closes the modal.

---

## 8. Key Flow Diagrams

The following Mermaid diagrams capture the most important high‑level flows for the Business app.

### 8.1 Navigation & Page Flow

```mermaid
flowchart LR
  Login[Login / Auth] --> My[/Business Home /my/]
  My -->|Top nav / bottom nav| Live[/Live /live/]
  My --> Analytics[/Analytics /analytics/]
  My --> Manage[/Manage /manage/]

  Live -->|Manage Catalog, Team, Settings| Manage
  Manage -->|Operate in real time| Live

  Live -->|"Switch to Customer"| CustomerApp[(Customer App /discover)]
```

### 8.2 Visit Creation & Queue Flow

```mermaid
flowchart TD
  Live[/Live Page/] -->|New / Quick Order / Quick Service| CreateVisit[CreateVisitModal]
  CreateVisit --> TypeStep[Select type (Order / Service)]
  TypeStep --> CustomerStep[Enter or select customer]
  CustomerStep --> ItemsStep[Select items / services]
  ItemsStep --> OptionsStep[Options (order type / party size, notes)]
  OptionsStep --> Submit[Create]

  Submit -->|Order| OrderCreated[(Order created in backend)]
  Submit -->|Service| ServiceQueued[(Service queue entry created)]

  OrderCreated --> QueueEntry[(Queue entry created for order visit)]
  ServiceQueued --> QueueEntry

  QueueEntry --> LiveUpdates[Live page updates (cards / queue lists)]
  OrderCreated --> Tracking[PIN + QR + tracking link shown on Confirmation]
  ServiceQueued --> Tracking

  Tracking --> CustomerView[(Customer tracking / pickup flow)]
```

### 8.3 Process Stages & Automation Flow

```mermaid
flowchart TD
  Create[Create Order / Service / Booking] --> InitialStage[Initial process stage (e.g. Ordered)]
  InitialStage --> StageFlow
  StageFlow{{Manual or Auto stage changes}}
  StageFlow --> NextStages[Intermediate stages (e.g. Confirmed, Preparing, Ready)]
  NextStages --> FinalStage[Final / Completed stage]
  NextStages --> CancelStage[Cancellation stage]

  StageFlow -->|Time-based rules, SLA, events| AutomationRules[(Automation rules)]
  AutomationRules --> StageFlow

  StageFlow --> QueueUpdate[(Queue entry status / position update)]
  StageFlow --> CustomerNotify[(Customer-visible status & notifications)]
  CustomerNotify --> CustomerApp[(Customer app tracking views)]
  StageFlow --> StaffNotify[(Internal notifications & sounds)]
```

### 8.4 Stations, Sessions & Billing Flow

```mermaid
flowchart TD
  QueueEntry[(Queue / Visit)] --> AssignStation[Assign / Seat at Station]
  AssignStation --> StationSession[Start Station Session]
  StationSession --> ServiceWork[Perform service / serve order]
  ServiceWork --> Billing[Billing tab builds bill from items & services]
  Billing --> BillCreated[(Bill stored with tax groups & amounts)]
  BillCreated --> SessionEnd[End Station Session]

  StationSession --> StationAnalytics[(Station analytics: sessions, duration, occupancy, revenue)]
  BillCreated --> RevenueAnalytics[(Revenue & product analytics)]
```

### 8.5 Self-Order & Handover Flow

```mermaid
flowchart TD
  SelfOrderQR[(Branch / Table self-order QR)] --> CustomerScan[Customer scans code]
  CustomerScan --> CustomerOrderFlow[Customer app order / service selection]
  CustomerOrderFlow --> OrderOrServiceCreated[(Order / Service created)]
  OrderOrServiceCreated --> QueueEntry

  StaffHandover[Staff creates Handover Ticket in Customer Activity] --> HandoverToken[(Handover token + PIN)]
  HandoverToken --> CustomerScanAlt[Customer scans / enters token]
  CustomerScanAlt --> CustomerOrderFlow
```

### 8.6 Tasks & Analytics Flow

```mermaid
flowchart TD
  Issue[Operational / customer issue] --> TaskCreate[Create Task in Tasks tab]
  TaskCreate --> TaskLifecycle[Start / In Progress / Complete / Cancel]
  TaskLifecycle --> StaffActivity[(Per-staff task metrics)]
  StaffActivity --> TaskAnalytics[(Task analytics in Analytics Dashboard)]

  StationUsage[(Station sessions & bills)] --> StationAnalytics[(Station analytics in Analytics Dashboard)]
```

## 9. Operations Tabs – Stations, Sessions, Billing, Customer Activity

This section covers the **Operations** mode tabs under `/manage`, and how their buttons connect to
queues, orders, services, stations and analytics.

### 9.1 StationBoardTab – live station status board

Entry: `/manage?mode=operations&section=station-board`.

**Purpose & data**

- Shows a **real-time view** of all stations (tables, counters, bays) for a branch.
- Uses hooks like `useStations`, `useStationStatuses` and WebSocket/interval refresh to keep data in sync.

**Top controls**

- **Status filter chips** – All, Available, Busy, Needs Cleaning, Offline, etc.
  - Clicking a chip filters station cards client-side by status.
- **Area dropdown** – filters stations by area (e.g. Main Hall, Terrace).
- **View toggle** – grid vs list layout.
- **Refresh** – refetches station + status data.

**Station card actions**

- Clicking a station card opens a **Station Status** modal:
  - Shows current status and available **Quick Actions** (e.g. Mark Available, Mark Busy, Needs Cleaning).
  - Shows a full list of statuses as a grid; clicking a tile sets that status via `useUpdateStation`.
- Changing a station status affects:
  - Availability in **StationSessionsTab** (which stations can accept sessions).
  - **Station analytics** (occupancy, utilization, turnaround time) in `AnalyticsDashboardTab`.

### 9.2 StationSessionsTab – sessions per station

Entry: `/manage?mode=operations&section=station-sessions`.

**Top summary cards**

- Show high-level counts such as **Active Sessions**, **Available Stations**, **Total Guests**.

**Available stations list**

- Shows stations that are currently available (from StationBoard / station statuses).
- **Start Session** button on each row:
  - Opens `StartSessionModal` to enter party size and optional notes.
  - On submit → calls `useStartSession`:
    - Creates a **station session** tied to station + branch + optional queue/visit.
    - Updates station status to **Busy**.

**Active sessions list**

For each active session card:

- Shows station label, started-at time, duration, guest count, notes.
- **End Session** button:
  - Calls `useEndSession`, storing end time and freeing the station (status → Available / Needs Cleaning).
  - Feeds into **station analytics** (session count, occupancy, avg duration etc.).
- **View History** button:
  - Opens a modal listing past sessions for that station; read-only, fed into analytics.

### 9.3 BillingTab – bills from items, services & tax groups

Entry: `/manage?mode=operations&section=billing`.

**Left side – item/service library**

- Search and category filters over **order items** and **services** available to this branch.
- Cards for each item/service show name, base/branch price, and type badges.
- Clicking a card adds it as a line item to the **cart**.

**Right side – cart & payment**

- Cart items each have `+`, `-`, and remove buttons to adjust quantity.
- A **Tax Group** selector applies one of the configured tax groups (from **TaxSettingsTab**) to the bill.
- Customer selection (existing vs guest) and optional notes.
- **Generate Bill** button:
  - Calls `billingService.createBill` with:
    - Line items (items + services with quantities and prices),
    - Chosen tax group,
    - Optional station/session and customer IDs.
  - Persists a **Bill** record used by:
    - Revenue analytics in `AnalyticsDashboardTab` and backend `/revenue` routes.
    - Potential integrations with customer app (showing past bills / receipts).

### 9.4 CustomerActivityTab – unified customer timeline

Entry: `/manage?mode=operations&section=customer-activity`.

**Filters & search**

- Filters by **activity type** (queue, orders, services, bookings, waitlist).
- Filters by status (active, completed, cancelled).
- Search by customer name, email, phone, or tracking token.

**Activity cards**

Each card represents a customer-facing entity:

- Queue entries (service or order queues).
- Orders (including those created from self-order QR or handover tickets).
- Services and bookings.

Buttons per active card:

- **Complete** – marks the underlying entity as completed:
  - Updates order/service/queue status.
  - Triggers **process stage updates** (if mapped) and any matching **automation rules**.
  - Pushes status changes to the customer app via tracking views.
- **Cancel** – cancels the entity, marking it as a cancellation stage where applicable.

**Handover Ticket flow**

- **Create Handover Ticket** button:
  - Calls `selfOrderTokenService.generateHandoverTicket`:
    - Optionally includes customer name/phone/email.
    - Can require a PIN and have an expiry.
  - Shows a **handover slip** with QR + short code + PIN.
  - Customers can scan or enter this token in the **customer app** to:
    - See their order/service.
    - Confirm pickup / completion, which in turn updates process stages and queue entries.

### 9.5 SelfOrderQRTab – static self-order entry points

Entry: `/manage?mode=catalog&section=self-order-qr`.

**Token list**

- For a branch context, lists **self-order tokens**:
  - `branch_self_order` – generic "Scan to order" for the whole branch.
  - `table_order` – table-specific QR for dine-in flow.
- Tokens show code, type, created-at, and active/cancelled status.

**Generate QR**

- **Generate QR** button opens a modal to choose:
  - Branch QR vs Table QR.
  - For table QR, a **table number**.
- On submit:
  - Calls `selfOrderTokenService.generateBranchToken` or `generateTableToken`.
  - Persists a token pointing to customer self-order flows.

**Per-token actions**

- **Copy Code** – copies the token code to clipboard.
- **Print** – opens a print-friendly view with QR + code + type + table/branch.
- **Cancel** – (for active tokens) calls `selfOrderTokenService.cancel` after confirmation.

**Connections**

- When customers scan these QR codes in the **customer app**:
  - They are taken directly into a **self-order** flow for the correct branch/table.
  - Orders/services created there appear in:
    - **Live page** (orders/services views),
    - **CustomerActivityTab** (timeline),
    - **Queues** (as entries when configured),
    - **Analytics** (orders, revenue, wait times).

### 9.6 CurrentItemsTab – unified items view

(If enabled in the UI; implementation lives in `CurrentItemsTab.tsx`.)

- Combines **services** and **order items** for the selected business/branch into one table/grid.
- Filters:
  - Search (name, description, category).
  - Type (all / services / order items).
  - Status (active / inactive).
- Sorting by name, type, category, price, updated time.
- Per-row actions:
  - **View / Edit / Duplicate** – navigate into the corresponding **ServicesTab** or **OrdersTab** flows.
- Connections:
  - Read-only view that helps staff cross-check what is currently sellable.
  - Mirrors activation and overrides from **BranchesTab → Branch Items** and Catalog tabs.

## 10. Team & Ownership Tabs – Stations, Branches, Settings

### 10.1 StationsTab – manage areas & stations

Entry: `/manage?mode=team&section=stations` (branch context required).

**Layout**

- Groups stations by **area** (e.g. Main Hall, Terrace).
- Shows an extra **Unassigned Stations** group for stations without an area.

**Buttons & flows**

- **Add Area** – opens `AreaFormModal` to create a station area.
- **Add Station** – from header or within an area:
  - Opens `StationFormModal` to set label, capacity, area and other metadata.
  - Resulting stations are used by **StationBoardTab** and **StationSessionsTab`**.
- Per-area actions:
  - **Edit Area** – rename/update area.
  - **Delete Area** – with confirmation; may move stations to Unassigned.
- Per-station actions:
  - **Edit** – launches `StationFormModal` pre-filled.
  - **View QR** – placeholder/optional action for printing station-specific QR.
  - **Delete** – removes the station (with confirmation).

Connections:

- Station definitions created here drive:
  - The **StationBoard** visualization.
  - Which stations can host **sessions**.
  - Downstream **station analytics** (utilization, occupancy, revenue per station).

### 10.2 BranchesTab – branches, communities & per-branch items

Entry: `/manage?mode=team&section=branches` (business context).

**Branches list view**

- Search box filters by branch name, address, city.
- **Add Branch** button:
  - Opens `CreateBranchModal` (branch name, address, phone, opening hours, etc.).
  - On submit, calls `useCreateBranch` and returns created branch data (ID, name, business_id).
- Branch cards show:
  - Address, phone, hours.
  - Status badge: **Active / Inactive** (reflecting `is_active`).
  - Community badges:
    - "In Community" if `community_id` is set.
    - "Request Pending" / "Request Rejected" from `useMyJoinRequests`.

**Branch card menu (⋮)**

- **Manage Branch** – opens **Branch Management View** for that branch.
- **Edit Details** – re-opens `CreateBranchModal` in edit mode.
- **Activate / Deactivate** – toggles `is_active` via `useUpdateBranch`.
- **Invite Branch Owner** – opens `OwnerInviteModal` with `inviteType="branch_owner"`.
- **Join Community** – when not in community and no pending request:
  - Opens **JoinCommunityModal**.
  - User selects a community and optional message; submits via `useCreateJoinRequest`.
- **Delete** – opens `DeleteConfirmationModal` and then calls `useDeleteBranch`.

**Branch Management View**

Tabs inside branch management:

- **Details** – read-only profile of the branch (name, status, contact, hours, community membership).
- **Items** – per-branch activation & overrides for services and order items:
  - Sub-tabs: **Services** and **Order Items**.
  - Each row shows the service/item with base price & duration (from Catalog).
  - Toggle switch:
    - **Activate / Deactivate** for branch via `useActivateBranchService` / `useDeactivateBranchService` (or items equivalents).
  - **Edit price/duration overrides** (when active):
    - Per-row **Edit** opens inline editor fields.
    - On save, calls `useUpdateBranchServiceActivation` / `useUpdateBranchItemActivation` to store branch-specific overrides.
  - These overrides affect:
    - What appears in **CreateVisitModal** and **BillingTab** for that branch.
    - Pricing in **Live** operations and **analytics**.
- **Staff** – (via `useBranchStaff`):
  - Shows staff list for the branch.
  - Includes actions to manage staff (view details, potentially invite / remove via other tabs).
- **Owners** – (via `useBranchOwners` and `useBranchOwnerInvitations`):
  - Shows primary owner and co-owners for the branch.
  - Allows inviting new branch owners and viewing pending invitations.

Connections:

- Branch activation & overrides directly influence:
  - Which services/items can be sold or queued in that branch.
  - Prices seen in **customer app**, **Billing**, and **analytics**.
- Community membership and join requests integrate branches into **shared communities** (future discovery/marketplace features).

### 10.3 SettingsTab – business/branch ownership

Entry:

- **Business settings** – `/manage?mode=settings&section=settings` with no branch.
- **Branch settings** – `/manage?mode=settings&section=settings&context=branch&branch=<id>`.

**Branch Settings (when branchId is provided)**

- **Branch Profile** panel:
  - Shows branch name, address, phone, email, type (`owned` vs others), and active status.
- **Branch Ownership** panel (via `BranchOwnershipSection`):
  - Lists **primary owner** and **co-owners**.
  - Buttons:
    - **Add Co-Owner** – opens `OwnerInviteModal` with `inviteType="branch_owner"` and this branch.
    - **Transfer** (for primary owner) – opens a modal to pick a co-owner; calls `useTransferBranchOwnership` to complete transfer.
  - Per co-owner:
    - **Remove** button (trash icon) – calls `useRemoveBranchOwner` after confirmation.
  - **Pending Invitations** section:
    - Shows invitee email/name and Pending badge using `useBranchOwnerInvitations`.

**Business Settings (no branch)**

- **Business Profile** panel:
  - Shows business name and your role (Owner or Co-Owner) from `activeRole`.
- **Ownership** panel:
  - Primary owner highlighted with crown icon and "Primary Owner" badge.
  - **Add Co-Owner** button – opens `OwnerInviteModal` with `inviteType="business_owner"`.
  - **Transfer Ownership** button (for primary owners):
    - Opens a modal listing co-owners; calls `useTransferBusinessOwnership` to complete transfer.
  - Per co-owner:
    - **Remove co-owner** button – uses `useRemoveBusinessOwner` and shows inline spinner while in progress.

Connections:

- Ownership data here controls **who can access the Business app** and manage branches / settings.
- Combined with role-based permissions (`available_roles`, `activeRole`), this determines access to:
  - **Manage** pages (catalog, operations, settings).
  - **Analytics** and other sensitive views.

## 11. Process Stages & Automation – Deep Connections

Entry: `/manage?mode=settings&section=process-stages`.

The **ProcessStagesTab** controls how orders, services and similar entities move through stages such as
Ordered → Confirmed → Completed, and how **automation rules** react to events.

### 11.1 Business-level process templates

- Sub-tabs for **Process Stages** and **Automation Rules**.
- Type selector for **Service** vs **Order** stages.
- Template list:
  - Each template represents a reusable workflow (e.g. "Default Service", "Fast Track Order").
  - Buttons:
    - **New Template** – creates a new template with default stages (Ordered, Confirmed, Completed etc.).
    - **Set as Default** – marks a template as default for that entity type.
    - **Delete Template** – removes a template (not allowed for the active default, depending on implementation).

**Stage cards inside a template**

- Each stage has editable fields such as:
  - Name, description, color.
  - Flags: **Initial**, **Final**, **Cancellation**, **Customer visible**, **Notify customer**, **Show queue position**.
  - **Auto-transition delay** (minutes) for time-based movement to next stage.
  - **Sound on enter** / sound type for notification sounds.
- Buttons per stage card:
  - **Edit** – opens a modal to edit the stage.
  - **Delete** – when not initial/final (protected), removes the stage.
- Drag-and-drop reordering (using `@dnd-kit`):
  - Reorders stages and updates their `sort_order`.
  - Impacts which stage is considered "next" in manual progressions.

Connections:

- Process templates are referenced whenever an order/service/booking is created:
  - The entity enters the **initial stage**.
  - Stage progression (manual or automatic) feeds:
    - **Live page** buttons and labels (e.g. Confirm, Start Preparing, Complete).
    - **CustomerActivityTab** statuses and messaging.
    - **NotificationSoundSettingsTab** (which sounds to play on stage changes).
    - **Automation rules** triggers.

### 11.2 Branch-level template assignment

Within the same tab, the branch view shows **Assigned Templates** vs **Available Templates** for a branch.

- For each entity type (service/order):
  - **Assigned templates** list with **Remove** buttons.
  - **Available templates** list with **Assign** buttons.
- Assigning a template to a branch makes that workflow available for:
  - Orders/services created within that branch.
  - Queue and Live flows scoped to that branch.

### 11.3 Automation rules

- Shared **Automation Rules** section powered by hooks like:
  - `useAutomationRules`, `useUpdateAutomationRule`, `useDeleteAutomationRule`.
  - `CreateAutomationRuleModal` for new rules.
- Each rule has:
  - `trigger_type` – e.g. `on_create`, `on_stage_change`, `on_sla_breach`, `on_time_elapsed`, `on_qr_scan`, `on_check_in`, `manual`, `scheduled`.
  - `entity_type` – `order`, `service`, `appointment`, `booking`.
  - `visibility` – **customer_visible** vs **business_only**.
  - JSON **conditions** and **actions** describing what to check and what to do.
  - `is_active` flag.
- UI actions per rule:
  - **Add Rule** – opens Create modal.
  - **Enable/Disable** – toggle switch or play/pause button.
  - **Delete** – removes rule.
  - **Expand** – view/edit full conditions/actions.

Connections:

- Automation rules are evaluated by the backend when events occur:
  - Order/service creation or stage changes.
  - Queue events (serve, no-show, position changes).
  - Time-based triggers (elapsed minutes since stage entry / SLA).
  - Customer actions (QR scan, check-in, completion PIN verification).
- Rules can:
  - Automatically **advance stages** or move items in/out of queues.
  - Send **notifications** to staff or customers.
  - Play **sounds** based on `NotificationSoundSettingsTab` preferences.
  - Write audit/analytics events.

## 12. Tax, Notification Sounds & Analytics Tabs

### 12.1 TaxSettingsTab – tax groups & components

Entry: `/manage?mode=settings&section=tax-settings`.

- Lists existing **tax groups** with:
  - Name, description.
  - Type badge: **Inclusive** vs **Exclusive**.
  - Total rate and number of components.
  - **Default** badge for the default group.
- Buttons:
  - **Add Tax Group** – opens modal with fields:
    - Name, description, tax type, total rate, components, is_default.
  - **Edit** – opens same modal pre-filled; uses `useUpdateTaxGroup`.
  - **Delete** – removes group via `useDeleteTaxGroup` (with confirmation).
  - **Set Default** – marks selected group as default.
- Components (inside expanded view):
  - Each component has name and rate (e.g. CGST, SGST).

Connections:

- Tax groups are referenced by:
  - **Items & services** when pricing is shown with tax.
  - **BillingTab** when generating final bills and computing breakdown.
  - **Analytics** (revenue including/excluding tax, tax summaries).

### 12.2 NotificationSoundSettingsTab – sound behaviour

Entry: `/manage?mode=settings&section=notification-sounds`.

- Global controls:
  - **Enable sounds** toggle.
  - **Critical only** toggle (play only high-importance sounds).
  - **Volume** slider.
  - **Quiet hours** time range.
- Per-event settings:
  - One row per event type (e.g. New order, Stage changed, Queue position, SLA breach).
  - Toggles for enable/disable.
  - Sound selection dropdown.
  - **Play** button to preview using `notificationSoundService.playSound`.

Connections:

- Works together with **Process Stages** and **Automation rules**:
  - Stage changes and rule actions can emit events.
  - These settings decide whether staff hear sounds and which ones.
- Helps staff notice:
  - New self-order / handover orders entering queues.
  - Urgent items (SLA breaches, long waits).

### 12.3 TasksTab – internal work management

Entry: `/manage?mode=operations&section=tasks`.

- Columns for **Pending**, **In Progress**, **Completed**, **Cancelled`** tasks.
- Filters by status and priority.
- **New Task** button:
  - Opens a modal (title, description, priority, due date).
  - On submit, calls `useCreateTask`.
- Task card actions:
  - **Start** – moves from Pending → In Progress (`useStartTask`).
  - **Complete** – marks Completed (`useCompleteTask`).
  - **Cancel** – marks Cancelled (`useCancelTask`).
  - **Open details** – shows modal with full description, assignment, due/created times.
- Comments:
  - Detail modal shows comments (via `useTaskComments`).
  - **Add Comment** form posts new comments with `useAddTaskComment`.

Connections:

- Operational tasks may be linked conceptually to:
  - Service/order issues, queue bottlenecks, or maintenance on stations.
- Completion times and counts feed into **TaskAnalytics** (see below).

### 12.4 AnalyticsDashboardTab – station & task analytics

Entry: `/analytics` (and from Manage → Analytics where wired).

- Date range selector: Today / Last 7 days / Last 30 days / Last 90 days.
- **Station analytics** cards:
  - Total sessions, average duration, occupancy rate, total revenue, avg group size, avg bill per session.
  - **Performance by Station** table (label, area, sessions, avg duration, revenue).
- **Task analytics** cards:
  - Total tasks, completed tasks, completion rate, avg completion time, in-progress, overdue.
  - **Performance by Staff** table (assigned/completed counts, completion rate, avg time).

Connections:

- Station analytics are powered by:
  - **StationSessionsTab** (sessions),
  - **BillingTab** (revenue per station / session),
  - Station definitions in **StationsTab**.
- Task analytics are powered by:
  - **TasksTab** task lifecycle and completion times.
- These analytics are exposed through backend `/biz/:business_id/...` analytics routes and
  surfaced here in a business-owner-friendly dashboard.

---

## 13. Customer App – Navigation, Pages & How They Connect to Business Flows

This section documents the **Customer app** (`@mot/customer`) and how its pages and buttons
connect to **Business app** flows, queues, orders, services, and process stages.

At a high level:

- The Customer app is the **primary interface for end‑customers** to:
  - Discover businesses.
  - Place orders (including self‑order at the venue).
  - Join/track queues and appointments.
  - View history, favorites, and manage profile/settings.
- It uses the same shared infrastructure as the Business app:
  - `QueryProvider`, `WebSocketProvider`, `ThemeProvider`, `ToastProvider`, `I18nProvider`.
  - Real‑time updates for tracking via WebSockets.
  - Shared notification and sound systems.

### 13.1 Customer Layout & Global Providers

- **File**: `apps/customer/app/layout.tsx`
- Wraps all pages in:
  - `QueryProvider` (React Query – data fetching and caching).
  - `ThemeProvider` + `themeScript` (dark/light theme).
  - `I18nProvider` (per‑user language).
  - `WebSocketProvider` (real‑time tracking, notifications).
  - `ToastProvider` (in‑app toasts).
  - `CustomerGuard` (auth guard for protected areas like orders, profile, settings).
  - `CustomerNavigation` (top/bottom navigation; see below).

Effects on Business flows

- The same WebSocket and notification stacks used in **Business Live/Manage** are reused here
  for customer tracking (`/track/[token]`) and order updates (`/orders`).
- Any **process stage** or **automation rule** that emits customer‑visible updates will
  surface here via:
  - **Orders** page cards.
  - **Public tracking** page.

### 13.2 Customer Navigation – Main Sections

- **File**: `apps/customer/components/CustomerNavigation.tsx`

Desktop / tablet (top bar):

- Logo ("Make On Time")
  - **Click** → `/discover` (always the entry point).
- Main nav items (buttons/links):
  - **Discover** (`/discover`)
  - **Orders** (`/orders`)
  - **Bookings** (`/bookings`)
  - **Favorites** (`/favorites`)
  - **Help** (`/help`)
- Right‑side controls:
  - **LanguageSwitcher** (per‑user language; stored and reused across sessions).
  - **CompactThemeToggle** (dark/light mode).
  - **NotificationBell** (customer notifications – order status, queue position, offers).
  - **UserProfile dropdown**:
    - **Profile** → `/profile`.
    - **Settings** → `/settings`.
    - **Logout** → clears auth via `useAuth.logout()` and redirects to `/auth/login`.

Mobile (top + bottom):

- **Top bar** (sticky):
  - Logo (MOT) → `/discover`.
  - **CompactThemeToggle**.
  - **NotificationBell** (notifications modal).
  - **Cart button** (`/cart` – via cart store):
    - Badge shows number of items (`useCartStore.getItemCount()`), driven by **Business
      Business Details → Menu tab** `Add to Cart` buttons.
  - **UserProfile dropdown** (same actions as desktop: profile/settings/logout).

- **Bottom nav**:
  - Tab buttons: Discover / Orders / Bookings / Favorites / Help.
  - Active state based on `pathname.startsWith(href)`.
  - Always rendered with a spacer (`h-20`) so content is not hidden behind it.

Connection to Business app

- Customer navigation is the **mirror** of Business navigation:
  - Business `/my`, `/live`, `/analytics`, `/manage` →
  - Customer `/discover`, `/orders`, `/bookings`, `/favorites`, `/help`.
- Role & session continuity:
  - If the same user account has roles for both **customer** and **business**, they can use
    separate app URLs (customer vs business) without re‑authenticating; the shared auth store
    and tokens are reused across apps.

---

## 14. Customer App – Core Flows

This section covers the main customer flows and how they connect to **queues**, **orders**,
**process stages**, **self‑order tokens**, and **Business Live/Manage**.

### 14.1 Authentication & Entry

#### 14.1.1 Login (`/auth/login`)

- **File**: `apps/customer/app/auth/login/page.tsx`.
- Inputs:
  - **Email**.
  - **Password**.
  - Optional **SSO providers** via `SSOButtons` (e.g., Google) using `useSSO`.
- Buttons & actions:
  - **Sign In** (primary submit button):
    - Calls `apiClient.post('/auth/login', { email, password })`.
    - On success, stores `{ user, available_roles, active_role }` in `useAuthStore`.
    - After a short persistence delay, redirects to `/discover`.
  - **SSO buttons**:
    - On success call to `ssoLogin(provider, idToken, '/discover')`.
  - **Forgot password** link → `/auth/forgot-password`.
  - **Back (mobile)**: top‑left arrow → navigates to `/` (marketing site or root).

Flow connection

- After login, the **CustomerGuard** in `layout.tsx` allows access to orders, profile,
  settings, etc.
- The same auth session is used when the same email logs into the **Business** or **Admin** apps
  (with different roles), enabling cross‑app flows in tests (e.g., create business as owner,
  then book as customer).

#### 14.1.2 Root redirect & landing

- `/customer` root (`app/page.tsx`) redirects to `/discover`.
- The **marketing site** (`@mot/web`) can deep‑link into customer pages such as
  `/customer/auth/login` or `/customer/discover`.

---

### 14.2 Discover → Business Details → Queue / Orders / Appointments

#### 14.2.1 Discover page (`/discover`)

- **File**: `apps/customer/app/discover/page.tsx`.
- Key UI elements:
  - **City selector** (top left): uses `useCities()` and `CitySelector`.
  - **Search bar** with live suggestions from `enhancedDiscoveryService.getSearchSuggestions`.
  - **Location button** (MapPin): fetches GPS location via `useLocation()`.
  - **Filters** (mobile bottom‑sheet + desktop sidebar): category, price range, Open Now,
    sort by distance/rating/popularity.
  - **Business cards** grid from `useDiscovery(filters)`; click → `/business/[id]`.
  - **Recommendations** / **Popular** carousels from `useRecommendations` and
    `usePopularBusinesses`.

Connection to Business & Admin

- Discover uses:
  - Global **categories** from Admin.
  - Business approval and visibility from Admin & Business settings.
  - Branch and service availability from Business app.

#### 14.2.2 Business details page (`/business/[id]`)

- **File**: `apps/customer/app/business/[id]/page.tsx`.
- Tabs: **Overview**, **Menu**, **Services**, **Reviews**, **Feedback`** (via `tabs` array).
- Header buttons:
  - **Back** → `/discover`.
  - **Favorite** → `useFavoriteBusiness().mutate(businessId)`.
  - **Share** → `useShareBusiness().mutate(business)`.
- Business info shows
  - Name, description, rating, review count, open/closed badge from `useIsBusinessOpen`.
  - Address, phone, opening hours, map/navigation.

Queue & appointment actions

- Uses `useJoinQueue()` and `useActiveQueueEntries()`:
  - If user not yet in queue (`isInQueue === false`):
    - **Join Queue** button opens a modal with:
      - Party size (`queuePartySize`).
      - Notes (`queueNotes`).
    - **Confirm / Join Queue** triggers:
      - `joinQueueMutation.mutateAsync({ business_id, queue_type: 'service', party_size, notes })`.
      - On success: toast + reset modal.
      - Backend: creates queue entry / visit; appears in Business **Live** and **CustomerActivityTab**.
  - If already in queue (`isInQueue === true`):
    - Page shows **current queue entry** (`currentQueueEntry`) and wait stats (`queueStats`).
    - May link to `/track/[token]` when a tracking token is attached.

Appointments

- When appointment modal is open:
  - Fetches `availableSlots` via `enhancedAppointmentService.getAvailableSlots({ business_id,
    from_date, to_date })`.
  - User picks date, slot, and notes.
  - **Book Appointment** button uses `createAppointmentMutation` →
    `enhancedAppointmentService.createAppointment(data)`.
  - On success: toast, close modal, invalidate `business-slots` query.
  - Business side sees new appointments in their appointment/queue management views.

Menu tab – cart‑based ordering

- Menu items fetched via `enhancedItemService.getItems(businessId, { is_available: true })`.
- Images fetched via `entityMediaService.getEntityMedia('product', item.id)`.
- **Add to Cart** button calls `handleAddToCart(item)`:
  - Ensures cart store has `setBusinessInfo(businessId, business.name)`.
  - Adds `{ itemId, businessId, name, description, price, quantity: 1, imageUrl }` to cart.
  - Shows toast; cart badge updates in navigation.
- Checkout flow uses this cart (see §14.3).

Services tab – service selection

- Services fetched via `serviceApi.getByBusiness(businessId)` with optional images via
  `entityMediaService.getEntityMedia('service')`.
- Cards typically allow selecting services that will map to:
  - Queue entries for services.
  - Appointments for future times.
  - Business **ProcessStagesTab** templates and **CurrentItemsTab**.

Reviews and Feedback tabs

- **Reviews**: uses `useBusinessReviews(businessId, 1, 10)` to list ratings and comments.
- **Feedback**:
  - Fetches public feedback via `feedbackService.getFeedbackList({ business_id, is_public: true })`.
  - Converts to `FeedbackItem[]` for `FeedbackList`.
  - **Give Feedback** button opens `FeedbackModal` and on submit calls
    `feedbackService.createFeedback({...})`.

Messaging with business

- "Message" CTA (MessageCircle icon):
  - If user not logged in: toast + redirect to `/auth/login`.
  - If logged in: opens message modal; uses:
    - `enhancedChatService.getOrCreateConversation({ business_id })`.
    - `enhancedChatService.getMessages(conversation.id)` (polling every 5s).
    - `enhancedChatService.sendMessage(conversation.id, { content, content_type: 'text' })`.

---

### 14.3 Cart & Checkout → Order Creation → Business Live

The core checkout flow (from cart to order) is:

1. **Add items to cart** from Business Details Menu tab.
2. **Open cart** (mobile top bar cart icon or Menu CTA).
3. **Checkout** via `/checkout`:
   - Confirm items, prices, and delivery/pickup details.
4. **Place Order** button:
   - Calls `enhancedOrderService.createOrder({ business_id, branch_id, order_type, items, ... })`.
5. Backend:
   - Creates an order entity.
   - Triggers order process stages and automation.
   - Order shows in Business **Live** (Orders) and **CustomerActivityTab**.

#### 14.3.1 Orders list (`/orders`)

- **File**: `apps/customer/app/orders/page.tsx`.
- Guarded by `CustomerGuard`.
- Tabs:
  - **Active Orders** (`status = 'active'`).
  - **Order History** (`status = 'completed'`).
- Controls:
  - **Refresh** button → refetches `useOrders`.
  - **Order cards**:
    - Click → `/customer/orders/[id]` for details.
  - **Empty state** CTA → `/customer/discover`.

Status mapping

- `status` values: `pending`, `confirmed`, `preparing`, `ready`, `completed`, `cancelled`.
- These mirror Business order stages and automation actions.

---

### 14.4 Self‑Order Flow (Code/QR) → Business Queues & Orders

Self‑order connects Business **SelfOrderQRTab** with Customer **self‑order pages**.

#### 14.4.1 Self‑order entry (`/self-order`)

- **File**: `apps/customer/app/self-order/page.tsx`.
- Modes: "Enter Code" and "Scan QR".
- Code + optional PIN are validated via
  `selfOrderTokenService.validateCode(code.toUpperCase(), pin || undefined)`.
- On success (and no `pin_required`): redirect to `/self-order/{token.id}?code={token.code}`.

#### 14.4.2 Self‑order flow (`/self-order/[tokenId]`)

- **File**: `apps/customer/app/self-order/[tokenId]/page.tsx`.
- Fetches token (`selfOrderTokenService.getById`) and menu (`menuService.getMenuItems`).
- Local cart manages quantities; **Place Order** calls
  `enhancedOrderService.createOrder({ business_id, branch_id, order_type, items, table_number? })`,
  then marks token used via `selfOrderTokenService.markAsUsed(token.id)`.
- Shows confirmation with order number and link to `/orders`.

---

### 14.5 Public Tracking (`/track/[token]`) → Process Stages

- **File**: `apps/customer/app/track/[token]/page.tsx`.
- Fetches tracking info via `customerTrackingApi.trackActivity(trackingToken)` and listens
  for WebSocket updates via `getWebSocketSubscriptions().subscribeToActivity`.
- Sound and browser notifications use shared services:
  `soundNotificationService`, `browserNotificationService`.
- UI shows queue position, wait time, current stage, and a progress timeline.
- Stage changes on the Business side are reflected here in near real time.

---

### 14.6 Other Customer Pages (Bookings, Favorites, Help, Profile, Settings, Feedback)

- **Bookings** (`/bookings`): upcoming/past appointments; actions map to appointment
  entities seen in Business app.
- **Favorites** (`/favorites`): businesses favorited via Business Details/Discover.
- **Help** (`/help`): help center and possibly support chat.
- **Profile** (`/profile`): customer profile editing (name, contact, preferences).
- **Settings** (`/settings`): notification and language preferences.
- **My Feedback** (`/my-feedback`): list of feedback submitted by the customer.

---

## 15. Admin App – Platform Flows & Governance

The Admin app (`@mot/admin`) provides **platform‑level governance** over businesses,
categories, subscriptions, payments, analytics, and audit logs.

### 15.1 Admin Layout & Navigation

- **Files**:
  - `apps/admin/app/layout.tsx` – root layout.
  - `apps/admin/app/(protected)/layout.tsx` – wraps protected routes with `AdminGuard` and
    `AdminNavigation`.
- Providers: `QueryProvider`, `ThemeProvider`, `I18nProvider`, `WebSocketProvider`,
  `ToastProvider`.

Admin navigation (`AdminNavigation.tsx`)

- Items:
  - **Dashboard** (`/dashboard`).
  - **Businesses**: All Businesses (`/businesses`), Pending Approval
    (`/businesses?filter=pending`, badge from `usePendingBusinesses`).
  - **Users**: All / Active / Inactive (`/users`, `/users?filter=active`,
    `/users?filter=inactive`).
  - **Categories** (`/categories`).
  - **Analytics**: Overview (`/analytics`), Revenue (`/analytics/revenue`),
    User Growth (`/analytics/users`).
  - **Subscriptions**: Plans, Subscribers, Invoices.
  - **Referrals**: Codes, Rewards.
  - **Billing**: Payment Gateway, Tax Config.
  - **Audit Logs** (`/audit-logs`).
  - **Support** (`/support`).
- Footer:
  - `UserProfile` with Profile (`/profile`), Settings (`/settings`), Logout (`/auth/login`).
  - Dedicated **Logout** button (`data-testid="logout-button"`).

Connections

- Admin controls:
  - Business approval – whether a business appears in Customer Discover and can fully
    use Business app.
  - Global categories – feed into Business Catalog and Customer Discover filters.
  - Subscription and billing – decide which Business features are available (e.g.,
    advanced automation, analytics).

---

## 16. Cross‑App End‑to‑End Journeys (Customer ↔ Business ↔ Admin)

### 16.1 Customer Order Journey (Discover → Order → Pickup)

1. Customer: `/customer/discover` → pick business → `/customer/business/[id]`.
2. Customer: Menu tab → add items → `/customer/checkout` → **Place Order**.
3. Backend: creates order, enters order process stages and automation.
4. Business: sees order in **Live → Orders** and **CustomerActivityTab**; updates stages.
5. Customer: sees status updates on `/customer/orders` and possibly `/customer/track/[token]`.
6. Business: marks order completed; customer sees it move to **History**.

### 16.2 Self‑Order at Venue (Table QR)

1. Business: generates self‑order tokens in **SelfOrderQRTab** and places QR on table.
2. Customer: `/customer/self-order` → enters/scans code → `/self-order/[tokenId]`.
3. Customer: selects items → **Place Order** → `enhancedOrderService.createOrder`.
4. Business: processes order in Live/queues and possibly stations/sessions.
5. Customer: tracks via `/orders` (and optionally `/track/[token]`).

### 16.3 Appointment / Queue Journey

1. Customer: `/customer/business/[id]` → Book Appointment (select service + slot).
2. Backend: creates appointment; Business sees it in appointment/queue views.
3. Business: converts appointment to active visit/queue entry when customer arrives.
4. Stage changes and queue updates drive analytics and, if a tracking token exists,
   are visible on `/customer/track/[token]`.

---

## 17. Web App (Marketing) – Entry Points Into All MOT Apps

The Web app (`@mot/web`) is the **public marketing site** and the primary entry into:

- The **Customer app** (for end‑customers).
- The **Business app** (for business owners/managers).

It is intentionally simple and focused on:

- Communicating the product value (“Skip the queue, save your time”).
- Providing clear CTAs that deep‑link into the correct app, where the richer flows
  described in sections **2–16** happen.

### 17.1 Web Root Layout & Shell

- **File**: `apps/web/app/layout.tsx`.
- Providers:
  - `ThemeProvider` (dark/light theme, consistent with other apps).
  - `ToastProvider` (for any marketing‑side toasts if added later).
  - `themeScript` injected in `<head>` to sync theme before paint.
- Metadata & viewport:
  - Title: “Make On Time - Skip the Queue”.
  - Description and keywords focused on queue management / order ahead / booking.
  - Responsive viewport (`device-width`, `initialScale: 1`).

The layout does **not** contain app‑level navigation; it simply wraps the marketing
content and CTAs in a themed shell.

### 17.2 Home Page Hero & Primary CTAs

- **File**: `apps/web/app/page.tsx`.

Structure:

- **Header**:
  - Logo “Make On Time” with a simple brand mark.
  - **CompactThemeToggle** (same component as other apps), so users can preview the
    theme even before entering the main apps.
- **Hero section**:
  - Headline: “Skip the Queue, Save Your Time”.
  - Sub‑heading: “Order ahead, arrive on time, skip the wait”.
  - Two primary CTAs:
    - **Get Started** (`href="http://localhost:3001"` in dev):
      - Navigates to the **Customer app** root (equivalent to `/customer`), which in turn
        redirects to `/customer/discover` after auth/guard logic.
      - This is the **main path** for end‑customers.
    - **For Businesses** (`href="http://localhost:3002"` in dev):
      - Navigates to the **Business app** root (equivalent to `/business`), where owners
        can sign in / sign up and then reach `/business/my`, `/business/live`, etc.
- **How It Works** section:
  - 3 steps visually reinforcing the app flows:
    - Discover → Order Ahead → Skip the Queue.
  - These conceptually map to Customer **Discover**, Customer/Business **order & queue
    flows**, and Business **Live** + **ProcessStages/Stations**.
- **CTA section**:
  - “Start Now – It’s Free” button (also linking to the **Customer app** root).
- **Footer**:
  - Copyright.

### 17.3 Cross‑App Connection From Marketing

From a flow/testing perspective, the Web app is the **zero‑step** in most journeys:

1. Visitor lands on `/` (Web home).
2. Clicks **Get Started** → is taken to Customer app URL.
3. From there:
   - If unauthenticated: redirected/asked to log in (`/customer/auth/login`), then sent to
     `/customer/discover`.
   - If already authenticated: goes directly into `/customer/discover`.
4. Alternatively, visitor clicks **For Businesses** → taken to Business app URL, where
   Business auth guard / onboarding flows take over.

In production, the raw `http://localhost:3001` / `http://localhost:3002` URLs will be
replaced by environment‑specific URLs (configured in `MOT-Automation/config/app-urls.ts`),
but the logical flows remain the same:

- Web → Customer → Discover → Business details → Order/Queue/Appointment.
- Web → Business → My/Live/Manage → Process Stages/Queues/Stations.

