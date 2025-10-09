# CDR Test Quality Suite

## Overview

This is a full-stack web application designed to generate comprehensive FHIR (Fast Healthcare Interoperability Resources) test cases from CSV mapping files. The application allows users to upload HL7/CCDA to FHIR mapping specifications and automatically generates detailed test cases covering positive, negative, and edge scenarios for healthcare data transformation validation.

Branded as "CDR Test Quality Suite", the system leverages Google Vertex AI for intelligent test case generation and provides an intuitive Material UI-based interface for file upload, parameter configuration, and interactive JSON result visualization.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React with TypeScript using Vite as the build tool
- **UI Library**: Material UI (@mui/material) for the primary interface components, with shadcn/ui components as secondary UI elements
- **Styling**: Tailwind CSS with custom CSS variables for theming support
- **State Management**: React Query (@tanstack/react-query) for server state management and API calls
- **Routing**: Wouter for lightweight client-side routing
- **Form Handling**: React Hook Form with Zod validation
- **Theme System**: Custom Material UI theme provider with dark/light mode support

### Backend Architecture
- **Runtime**: Node.js with Express.js framework
- **Language**: TypeScript with ES modules
- **API Design**: RESTful API with JSON request/response format
- **CORS**: Enabled for cross-origin requests from the frontend
- **Development**: Hot module replacement via Vite middleware in development mode
- **Error Handling**: Centralized error middleware with structured error responses
- **Vertex AI Integration**: Two-tier architecture
  - **Node.js Layer**: Express server handles HTTP requests and orchestrates responses
  - **Python FastAPI Layer**: Microservice on localhost:8000 provides direct Vertex AI Reasoning Engine access
  - **Communication**: Node.js calls FastAPI endpoints which use Google Vertex AI SDK for Python
  - **Benefits**: Leverages Python's native Vertex AI support while maintaining TypeScript frontend/backend

### Data Layer
- **Database ORM**: Drizzle ORM configured for PostgreSQL
- **Database Provider**: Designed for Neon serverless PostgreSQL
- **Schema Management**: Shared schema definitions using Zod for validation
- **Storage Interface**: Abstracted storage layer with in-memory implementation for development

### Component Structure
The frontend follows a modular component architecture:
- **FileUpload**: Handles CSV file selection with drag-and-drop support
- **GenerationForm**: Manages test case generation parameters (batch number, user ID)
- **JsonResultViewer**: Displays generated test cases with Material UI styling and copy functionality
- **ThemeProvider**: Manages application theming and dark/light mode switching
- **ZephyrExport**: Converts and exports test cases to JIRA Zephyr-compatible CSV format
- **ChatBot**: FHIR Expert Assistant chatbot with floating action button and sliding panel
  - Context-aware responses using current test suite data
  - Material UI-based interface with message history
  - Integration with Vertex AI via FastAPI backend

### API Integration
- **Test Generation Endpoint**: `/api/generate_test_cases` for FHIR test case generation
  - **Request Format**: JSON payload containing CSV content, batch number, and user ID
  - **Response Format**: Structured JSON with test cases and statistical summary
  - **Backend**: Calls FastAPI service on localhost:8000 which connects to Vertex AI Reasoning Engine
- **Chat Endpoint**: `/api/chat` for FHIR Expert Assistant
  - **Request Format**: JSON payload containing message and optional context (test cases, CSV, selections)
  - **Response Format**: JSON with AI response message and timestamp
  - **Backend**: Calls FastAPI service on localhost:8000 which uses Vertex AI agent sessions
- **Validation**: Zod schemas for request/response validation

### Export Features
- **JSON Export**: Download test cases as formatted JSON file
- **Zephyr CSV Export**: Export test cases in JIRA Zephyr-compatible CSV format
  - **Field Mapping**: TestCaseID→Name, TestDescription→Objective, TestSteps→Numbered Plain Text
  - **Priority Mapping**: FUNCTIONAL→High, REGRESSION→Medium, EDGE→Low
  - **Auto-formatting**: Test steps converted to numbered format (1. Step\n2. Step)
  - **CSV Escaping**: Proper handling of commas, quotes, and newlines
  - **Import Ready**: Compatible with Zephyr Scale, Squad, and DC import wizards

### Build and Deployment
- **Development**: Vite dev server with HMR and Express backend
- **Production Build**: Vite builds frontend to dist/public, ESBuild bundles backend
- **Static Assets**: Served through Express with Vite middleware in development

## External Dependencies

### AI/ML Services
- **Google Vertex AI**: Core AI engine for intelligent FHIR test case generation
- **Vertex AI Agent SDK**: For accessing deployed reasoning engines and agents

### Database Services
- **Neon Database**: Serverless PostgreSQL hosting (@neondatabase/serverless)
- **Connection Pooling**: Built-in connection management for serverless environments

### UI Component Libraries
- **Material UI**: Primary UI framework (@mui/material, @mui/icons-material)
- **Radix UI**: Headless component primitives (@radix-ui/react-*)
- **Shadcn/ui**: Pre-built component library built on Radix UI

### Development Tools
- **Vite**: Build tool and development server
- **TypeScript**: Type safety and development experience
- **ESBuild**: Fast JavaScript bundler for production builds
- **Drizzle Kit**: Database migration and schema management

### Runtime Dependencies
- **Express.js**: Web application framework
- **CORS**: Cross-origin resource sharing middleware
- **React Query**: Data fetching and caching library
- **Wouter**: Lightweight routing library
- **Zod**: Runtime type validation and schema definition

### Authentication
- Currently uses session-based authentication infrastructure (connect-pg-simple for session storage)
- Authentication system is prepared but not fully implemented in the current codebase