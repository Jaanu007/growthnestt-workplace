# GrowthNestt Workspace

GrowthNestt Workspace is a full-stack company operations application for managing people, projects, tasks, attendance, leave, chat, calendars, documents, reporting, notifications, activity, and AI-assisted decision-making. The interface carries the existing GrowthNestt phoenix logo, burgundy and gold palette, Space Grotesk display typography, and Inter body typography.

## Technology

- TanStack Start, React 19, TypeScript, and Tailwind CSS
- Netlify Functions for authenticated APIs and long-poll live updates
- Netlify Identity for login, role-based access, and employee account provisioning
- Netlify Database with Drizzle ORM and deploy-time migrations
- Netlify Blobs for authenticated document storage
- Netlify AI Gateway with OpenAI for Nestt AI
- jsPDF and SheetJS for PDF and Excel exports

## Roles

- **Super Admin** manages the company workspace and creates Manager or Employee accounts.
- **Manager** creates projects and tasks, assigns work, and reviews leave.
- **Employee** manages assigned work, attendance, leave, chat, documents, and personal reporting context.

Public signup, social login, OTP, and password-recovery UI are intentionally absent. On a fresh deployment, the first successful administrator sign-in initializes the Identity account and seeds a small operational workspace. All later employee accounts are created from the People screen by the Super Admin.

## Local Development

Install dependencies:

```bash
pnpm install
```

Start the Netlify development environment:

```bash
netlify dev --port 8889
```

Netlify Identity authentication requires a deployed Netlify URL. Use a deploy preview or production deployment to test login and role-aware server behavior. The local environment remains useful for frontend work and non-authenticated static review.

## Deployment

The project is configured by `netlify.toml`. Netlify automatically applies migrations from `netlify/database/migrations`, provisions the managed Postgres database on first connection, bundles functions from `netlify/functions`, and enables Identity through the committed feature marker.

Netlify AI Gateway must be available on the connected account for Nestt AI responses. No provider API key is stored in the repository.
