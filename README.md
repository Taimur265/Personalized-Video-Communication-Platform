# Personalized Video Communication Platform

An enterprise platform for generating personalized video messages at scale. Create unique videos for individual recipients that incorporate recipient-specific information, contextually appropriate content, and engaging visual presentation.

## Features

### Core Capabilities
- **Recipient Intelligence Engine** - Build comprehensive profiles with contextual insights and engagement scoring
- **Communication Context Analyzer** - Adapt messaging tone, style, and structure based on communication type
- **Personalization Strategy Generator** - Generate data-driven personalization elements for each recipient
- **Script Generation Engine** - AI-powered script creation with natural language flow
- **Visual Personalization Controller** - Customize visual elements, logos, and branded content
- **Avatar/Presenter System** - AI avatars with voice synthesis and emotion mapping
- **Brand Compliance System** - Ensure brand guidelines and regulatory compliance
- **Delivery Optimization Engine** - Optimize send times, subject lines, and delivery channels

### Campaign Types
- Sales Prospecting
- Post-Demo Follow-up
- Proposal Delivery
- Customer Onboarding
- Health Check Communication
- Renewal Communication
- Internal Announcements
- Event Invitations

### Integrations
- **CRM**: Salesforce, HubSpot, Microsoft Dynamics
- **Sales Engagement**: Outreach, Salesloft, Apollo
- **Marketing Automation**: Marketo, Pardot, Mailchimp
- **Customer Success**: Gainsight, ChurnZero, Totango
- **HR Systems**: Workday, BambooHR

## Tech Stack

### Backend
- **Runtime**: Node.js with TypeScript
- **Framework**: Express.js
- **Database**: PostgreSQL with Prisma ORM
- **Queue**: Bull with Redis
- **AI**: OpenAI GPT-4 for script generation
- **Storage**: AWS S3 for video storage

### Frontend
- **Framework**: React 18 with TypeScript
- **State Management**: Zustand
- **Data Fetching**: React Query
- **Styling**: Tailwind CSS
- **Forms**: React Hook Form

## Getting Started

### Prerequisites
- Node.js 18+
- PostgreSQL 14+
- Redis 6+
- OpenAI API key
- AWS account (for S3)

### Installation

1. **Clone the repository**
```bash
git clone <repository-url>
cd personalized-video-platform
```

2. **Install backend dependencies**
```bash
npm install
```

3. **Install frontend dependencies**
```bash
cd client
npm install
cd ..
```

4. **Configure environment**
```bash
cp .env.example .env
# Edit .env with your configuration
```

5. **Set up database**
```bash
npx prisma generate
npx prisma migrate dev
```

6. **Start development servers**
```bash
# Terminal 1: Backend
npm run dev

# Terminal 2: Frontend
cd client && npm start

# Terminal 3: Worker
npm run worker
```

## Project Structure

```
├── prisma/
│   └── schema.prisma          # Database schema
├── src/
│   ├── config/                # Configuration
│   ├── controllers/           # API controllers
│   ├── middleware/            # Express middleware
│   ├── routes/                # API routes
│   ├── services/
│   │   ├── recipient-intelligence/
│   │   ├── context-analyzer/
│   │   ├── personalization-strategy/
│   │   ├── script-generation/
│   │   ├── visual-personalization/
│   │   ├── avatar-presenter/
│   │   ├── brand-compliance/
│   │   ├── delivery-optimization/
│   │   └── integrations/
│   ├── types/                 # TypeScript types
│   ├── utils/                 # Utilities
│   ├── workers/               # Background workers
│   └── index.ts               # Entry point
├── client/
│   ├── public/
│   └── src/
│       ├── components/
│       ├── pages/
│       ├── services/
│       └── stores/
└── tests/
```

## API Endpoints

### Authentication
- `POST /api/v1/auth/register` - Create account
- `POST /api/v1/auth/login` - Sign in
- `GET /api/v1/auth/me` - Get current user

### Campaigns
- `GET /api/v1/campaigns` - List campaigns
- `POST /api/v1/campaigns` - Create campaign
- `GET /api/v1/campaigns/:id` - Get campaign
- `POST /api/v1/campaigns/:id/generate` - Generate videos
- `POST /api/v1/campaigns/:id/send` - Send campaign

### Recipients
- `GET /api/v1/recipients` - List recipients
- `POST /api/v1/recipients` - Add recipient
- `POST /api/v1/recipients/bulk` - Bulk import

### Templates
- `GET /api/v1/templates` - List templates
- `POST /api/v1/templates` - Create template

### Analytics
- `GET /api/v1/analytics/dashboard` - Dashboard stats
- `GET /api/v1/analytics/campaigns` - Campaign analytics
- `GET /api/v1/analytics/top-performing` - Top performing content

## Video Generation Flow

1. **Recipient Profile Building** - Aggregate data from CRM, past interactions, and custom fields
2. **Context Analysis** - Determine appropriate tone, structure, and messaging
3. **Personalization Strategy** - Select personalization elements and social proof
4. **Script Generation** - AI generates personalized script
5. **Compliance Check** - Validate against brand guidelines
6. **Visual Assembly** - Combine avatar, visuals, and customizations
7. **Quality Validation** - Review for quality
8. **Delivery** - Send via optimized channel and timing

## Environment Variables

| Variable | Description |
|----------|-------------|
| `DATABASE_URL` | PostgreSQL connection string |
| `REDIS_HOST` | Redis host |
| `JWT_SECRET` | JWT signing secret |
| `OPENAI_API_KEY` | OpenAI API key |
| `AWS_S3_BUCKET` | S3 bucket for videos |
| `SMTP_HOST` | Email SMTP host |

## License

MIT License