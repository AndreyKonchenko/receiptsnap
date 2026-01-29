# ReceiptSnap Design Guidelines

## Brand Identity

**Purpose**: ReceiptSnap empowers micro business owners to track expenses effortlessly—no subscriptions, no complexity, just snap and go.

**Tone**: Organic/Natural with Minimalist Restraint
- Soft, rounded corners create approachability without being cartoonish
- Generous whitespace with breathing room between elements
- Calm, earthy light green palette that feels productive without stress
- The memorable element: A satisfying "snap-to-sheet" animation when a receipt is successfully processed

**Differentiation**: Unlike bloated accounting software, ReceiptSnap is a single-purpose tool that does ONE thing exceptionally well. The UI prioritizes speed—users can capture a receipt in under 10 seconds.

---

## Navigation Architecture

**Root Navigation**: Tab Navigation (3 tabs)
- **Receipts** (left): Browse expense history
- **Add** (center, primary): Camera/upload receipt (core action)
- **Settings** (right): Account, preferences, Google Drive connection status

**Information Architecture**:
1. **Auth Flow** (Stack-only, shown before tabs):
   - Splash Screen → Login Screen → Permissions Screen
2. **Main App** (Tab-based):
   - Receipts Tab: Receipt List → Receipt Detail (modal)
   - Add Tab: Camera/Upload → Review OCR Fields → Success
   - Settings Tab: Settings List → Account Details → About

---

## Screen-by-Screen Specifications

### 1. Splash Screen
**Purpose**: Launch screen with branding while checking auth state

**Layout**:
- Transparent header (none)
- Centered logo and app name
- Root view: Non-scrollable, centered content
- Safe area insets: Full screen (ignore insets for splash)

**Components**: 
- App icon (large, 120x120pt)
- App name in display typeface
- Tagline: "Snap. Track. Done."

---

### 2. Login Screen
**Purpose**: Google OAuth authentication

**Layout**:
- No header
- Root view: Non-scrollable, centered content
- Safe area insets: top = insets.top + Spacing.xl, bottom = insets.bottom + Spacing.xl

**Components**:
- Hero illustration (login-hero.png, 240x180pt)
- Headline: "Track expenses in seconds"
- Subheadline: "Snap receipts, auto-sync to Google Sheets"
- "Sign in with Google" button (rounded, primary color, with Google icon)
- Privacy policy & terms links (small, muted text)

---

### 3. Receipts Tab (List)
**Purpose**: Browse expense history

**Layout**:
- Transparent header with title "Receipts" and search icon (right button)
- Root view: Scrollable list
- Safe area insets: top = headerHeight + Spacing.xl, bottom = tabBarHeight + Spacing.xl

**Components**:
- Empty state (if no receipts): Illustration (empty-receipts.png) with text "No receipts yet. Tap + to add your first expense."
- Receipt cards: Date, vendor name, amount, thumbnail image (left aligned)
- Pull-to-refresh

---

### 4. Add Tab (Camera)
**Purpose**: Capture or upload receipt image

**Layout**:
- Transparent header with title "Add Receipt" and close button (left, only if modal)
- Root view: Camera viewport (full screen behind header)
- Floating action buttons for gallery/Drive import
- Safe area insets: top = headerHeight + Spacing.xl, bottom = tabBarHeight + Spacing.xl

**Components**:
- Full-screen camera preview
- Capture button (large, circular, centered at bottom)
- Gallery import button (small, bottom-left corner)
- Google Drive import button (small, bottom-right corner)
- Flash toggle (top-right, on camera preview)

---

### 5. Review OCR Fields Screen
**Purpose**: Confirm and edit extracted receipt data

**Layout**:
- Default header with title "Review Receipt" and Cancel (left) / Save (right) buttons
- Root view: Scrollable form
- Safe area insets: top = Spacing.xl (header is opaque), bottom = insets.bottom + Spacing.xl

**Components**:
- Receipt image preview (thumbnail, tappable to view full size)
- Form fields (with labels):
  - Vendor (text input)
  - Date (date picker)
  - Amount (currency input)
  - Comments (multiline text input with mic icon for voice input)
- Save button in header (primary color when enabled, muted when disabled/saving)

---

### 6. Settings Tab
**Purpose**: Account management and app preferences

**Layout**:
- Default header with title "Settings"
- Root view: Scrollable list
- Safe area insets: top = Spacing.xl, bottom = tabBarHeight + Spacing.xl

**Components**:
- User avatar and name (top card)
- Google Drive connection status indicator (green dot if connected)
- List items:
  - Account (navigate to Account Details)
  - Notifications (toggle)
  - Theme (Light/Dark/Auto)
  - About (navigate to About screen)
  - Log Out (confirmation alert)

---

## Color Palette

**Primary**: `#52B788` (sage green, calming and productive)
**Primary Dark**: `#2D6A4F` (for pressed states)
**Background**: `#FAFAFA` (off-white, reduces eye strain)
**Surface**: `#FFFFFF` (cards, forms)
**Border**: `#E8E8E8` (subtle dividers)
**Text Primary**: `#1A1A1A` (near-black for readability)
**Text Secondary**: `#6B6B6B` (muted text)
**Text Tertiary**: `#999999` (placeholder text)
**Success**: `#52B788` (same as primary)
**Error**: `#E76F51` (warm red-orange)
**Warning**: `#F4A261` (amber)

---

## Typography

**Display Font**: Nunito (Google Font) - friendly, rounded, approachable
**Body Font**: System (SF Pro on iOS, Roboto on Android) - maximum legibility

**Type Scale**:
- Display: Nunito Bold, 32pt (welcome, headlines)
- Title: Nunito Bold, 24pt (screen titles)
- Heading: Nunito SemiBold, 18pt (section headers)
- Body: System Regular, 16pt (primary text)
- Secondary: System Regular, 14pt (metadata, labels)
- Caption: System Regular, 12pt (hints, footnotes)

---

## Visual Design

**Touchable Components**:
- Buttons: 12pt border radius, subtle scale transform (0.96) on press
- Cards: 16pt border radius, no shadow (border only)
- Floating action buttons: 28pt border radius, drop shadow (offset: {width: 0, height: 2}, opacity: 0.10, radius: 2)
- List items: No border radius, background color change on press (#F5F5F5)

**Icons**: Use Feather icons from @expo/vector-icons (clean, minimal)

**Input Fields**: 
- 12pt border radius
- 1pt border (#E8E8E8)
- Focus state: Primary color border
- Padding: 16pt vertical, 20pt horizontal

---

## Assets to Generate

1. **icon.png** - App icon for device home screen
   - Minimalistic design: Receipt outline with checkmark inside, sage green on white
   - WHERE USED: Device home screen, app switcher

2. **splash-icon.png** - Splash screen icon during app launch
   - Same design as app icon, larger format
   - WHERE USED: Splash screen

3. **login-hero.png** - Illustration for login screen
   - Depicts simplified receipt being scanned by phone camera with data flowing to spreadsheet
   - Style: Flat, minimal, 2-color (sage green + dark green)
   - WHERE USED: Login screen hero area

4. **empty-receipts.png** - Empty state for Receipts tab
   - Depicts open folder with magnifying glass and single receipt flying out
   - Style: Soft, subtle, single-color (#D1E7DD light green)
   - WHERE USED: Receipts tab when no receipts exist

5. **success-checkmark.png** - Success animation asset
   - Circular checkmark with subtle "pop" effect
   - Style: Sage green, outlined
   - WHERE USED: Success modal after receipt saved

6. **avatar-default.png** - Default user avatar
   - Simple user silhouette in circular frame
   - Style: Sage green on light green background
   - WHERE USED: Settings screen, profile display