# ReceiptSnap

## Overview

ReceiptSnap is a mobile expense tracking application designed for micro business owners. The core value proposition is simplicity—users can capture receipts with their phone camera, automatically extract expense data using OCR, and sync everything to Google Drive with a connected spreadsheet. The app follows a "snap and go" philosophy with minimal friction and no subscription requirements.

The application is built as a React Native/Expo mobile app with an Express.js backend, using PostgreSQL for data persistence and Google's Gemini AI for receipt OCR processing.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React Native with Expo SDK 54 for cross-platform mobile development
- **Navigation**: React Navigation v7 with a hybrid architecture:
  - Root stack navigator for auth flow and modals
  - Bottom tab navigator with 3 tabs (Receipts, Add, Settings)
  - Nested stack navigators within each tab for screen-specific flows
- **State Management**: TanStack Query for server state, React Context for auth state
- **UI Approach**: Custom themed components with Reanimated for animations, following an organic/minimalist design language with soft greens and generous whitespace
- **Typography**: Nunito font family (Regular, SemiBold, Bold weights)

### Backend Architecture
- **Framework**: Express.js 5 with TypeScript
- **API Design**: RESTful endpoints under `/api/` prefix
- **OCR Processing**: Google Gemini 2.5 Flash model via Replit AI Integrations for receipt text extraction
- **File Handling**: Multer for multipart form uploads

### Data Storage
- **Database**: PostgreSQL with Drizzle ORM
- **Schema Location**: `shared/schema.ts` - contains `users` and `receipts` tables
- **Migrations**: Drizzle Kit for schema migrations stored in `/migrations`
- **Cloud Storage**: Google Drive integration for receipt image storage and spreadsheet sync

### Authentication
- **Method**: Google OAuth via Replit Connectors
- **Token Storage**: Access tokens stored in user record, with connector-managed refresh
- **Client-side**: AsyncStorage for persisting user session

### Project Structure
```
client/           # React Native/Expo frontend
  ├── components/ # Reusable UI components
  ├── screens/    # Screen components
  ├── navigation/ # Navigation configuration
  ├── contexts/   # React contexts (Auth)
  ├── hooks/      # Custom hooks
  └── constants/  # Theme and design tokens

server/           # Express backend
  ├── routes.ts   # API route definitions
  ├── ocr.ts      # Gemini OCR processing
  ├── google-drive.ts  # Drive API integration
  └── replit_integrations/  # AI and batch processing utilities

shared/           # Shared types and schemas
  └── schema.ts   # Drizzle database schema
```

### Key Design Patterns
- Path aliases: `@/` maps to `client/`, `@shared/` maps to `shared/`
- Themed components: `ThemedText` and `ThemedView` for consistent dark/light mode support
- Error boundaries for graceful error handling
- Keyboard-aware scroll views for form screens

## External Dependencies

### AI Services
- **Gemini AI** (via Replit AI Integrations): Used for OCR processing to extract vendor, date, and amount from receipt images. Accessed through `@google/genai` package with Replit-provided credentials.

### Cloud Services
- **Google Drive API**: For storing receipt images in a dedicated folder and maintaining a linked Google Sheets spreadsheet for expense tracking. Accessed via `googleapis` package through Replit Connectors.

### Database
- **PostgreSQL**: Primary data store, connection via `DATABASE_URL` environment variable. Uses `pg` package with Drizzle ORM.

### Required Environment Variables
- `DATABASE_URL`: PostgreSQL connection string
- `AI_INTEGRATIONS_GEMINI_API_KEY`: Gemini API key from Replit
- `AI_INTEGRATIONS_GEMINI_BASE_URL`: Gemini API base URL from Replit
- `REPLIT_DEV_DOMAIN` / `REPLIT_DOMAINS`: For CORS and API URL configuration
- `EXPO_PUBLIC_DOMAIN`: Client-side API base URL

### Mobile Permissions
- Camera access for receipt capture
- Photo library access for selecting existing images