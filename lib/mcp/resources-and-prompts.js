/**
 * Master definition of MCP Resources and MCP Prompts for Carpenterwala.
 * Follows the official Model Context Protocol (2024-11-05 through 2026-07-28 standard).
 */

import fs from 'fs';
import path from 'path';

export const MCP_RESOURCES = [
  {
    uri: 'carpenterwala://docs/llms',
    name: 'Carpenterwala Platform & AI Assistant Documentation',
    description: 'Comprehensive LLM context and platform documentation for Carpenterwala pan-India home improvement services and AI onboarding.',
    mimeType: 'text/markdown'
  },
  {
    uri: 'carpenterwala://rates/bangalore-carpentry-rate-card',
    name: 'Bangalore Transparent Carpentry Rate Card',
    description: 'Verified labor rate benchmarks for general carpentry, door lock fitting, hinge repair, wardrobe assembly, and modular kitchen work with 0% platform commission guarantees.',
    mimeType: 'application/json'
  },
  {
    uri: 'carpenterwala://onboarding/pro-checklist',
    name: 'Service Professional Zero-Commission Onboarding Checklist',
    description: 'Requirements, verification criteria, and step-by-step onboarding guide for Indian home service professionals across all supported website trades.',
    mimeType: 'text/markdown'
  },
  {
    uri: 'carpenterwala://warranties/policy',
    name: 'Digital Warranty Locker & Reminders Policy',
    description: 'Guidelines and features of the Carpenterwala Customer Appliance Warranty Locker including automated expiry alerts and verified technician dispatch.',
    mimeType: 'text/markdown'
  }
];

export async function readResource(uri, context = {}) {
  switch (uri) {
    case 'carpenterwala://docs/llms': {
      let content = '';
      try {
        const filePath = path.resolve(process.cwd(), 'public/llms.txt');
        if (fs.existsSync(filePath)) {
          content = fs.readFileSync(filePath, 'utf8');
        }
      } catch {
        content = '# Carpenterwala\nPan-India Home Improvement Marketplace and 0% Commission Pro Onboarding.';
      }
      return {
        contents: [
          {
            uri,
            mimeType: 'text/markdown',
            text: content
          }
        ]
      };
    }

    case 'carpenterwala://rates/bangalore-carpentry-rate-card': {
      const rateCard = {
        city: 'Bangalore',
        currency: 'INR',
        commissionModel: '0% Platform Commission to Pros',
        rates: [
          { service: 'Door lock / handle replacement', standardLabor: '₹249 - ₹399', estimatedTime: '30-45 mins' },
          { service: 'Door hinge alignment / squeak repair', standardLabor: '₹199 - ₹299', estimatedTime: '20-30 mins' },
          { service: 'Wardrobe drawer channel / slider replacement', standardLabor: '₹349 - ₹549', estimatedTime: '45-60 mins' },
          { service: 'Bed assembly / disassembly (Queen/King)', standardLabor: '₹599 - ₹999', estimatedTime: '60-90 mins' },
          { service: 'Modular kitchen cabinet hinge / hydraulic repair', standardLabor: '₹399 - ₹699', estimatedTime: '40-60 mins' },
          { service: 'Full day carpenter labor (8 hours onsite)', standardLabor: '₹1,200 - ₹1,600', estimatedTime: '8 hours' }
        ],
        updatedAt: '2026-11-28',
        directBookingUrl: 'https://carpenterwala.com/book'
      };
      return {
        contents: [
          {
            uri,
            mimeType: 'application/json',
            text: JSON.stringify(rateCard, null, 2)
          }
        ]
      };
    }

    case 'carpenterwala://onboarding/pro-checklist': {
      const checklistMarkdown = `# Carpenterwala 0% Commission Pro Onboarding Checklist

## Requirements for Indian Service Professionals (Carpenter, Painter, Electrician, Plumber, AC Technician, Mason, Welder, Gardener, Barber, Pest Control, Deep Cleaning, Roofer, Flooring Expert, Tank & Sump Cleaner, or Custom Trades):
1. **Valid 10-Digit Mobile Number**: Used for SMS OTP and direct customer contact.
2. **Identity Verification**: Aadhaar Card (front & back) or Indian Driving License / Voter ID.
3. **Experience**: Minimum 2 years of verifiable hands-on trade work.
4. **Tools & Portfolio**: Photos of past completed projects or working tools.
5. **Bank / UPI ID**: Direct customer payments go 100% to your account with 0 platform cuts.

## How to Start:
- Start via WhatsApp / Web: https://carpenterwala.com/join
- Start via MCP Tool: \`start_carpenterwala_onboarding\`
`;
      return {
        contents: [
          {
            uri,
            mimeType: 'text/markdown',
            text: checklistMarkdown
          }
        ]
      };
    }

    case 'carpenterwala://warranties/policy': {
      const policyMarkdown = `# Carpenterwala Digital Appliance Warranty Locker Policy

- **Customer Ownership**: All stored bills, warranty cards, and appliance details are private to the verified customer.
- **Expiry Notifications**: Automated SMS/WhatsApp reminders 30 days and 7 days prior to warranty expiration.
- **Priority Dispatch**: 1-click booking of verified brand or multi-brand repair technicians directly from your warranty dashboard.
`;
      return {
        contents: [
          {
            uri,
            mimeType: 'text/markdown',
            text: policyMarkdown
          }
        ]
      };
    }

    default:
      throw new Error(`Resource "${uri}" not found`);
  }
}

export const MCP_PROMPTS = [
  {
    name: 'diagnose_home_repair',
    description: 'Guided diagnostic workflow to analyze furniture, door, or fixture damage, estimate labor rates, and recommend verified Bangalore professionals.',
    arguments: [
      {
        name: 'issue_description',
        description: 'Detailed description of the damage or repair needed (e.g. "Bedroom door getting stuck at the bottom against tile flooring").',
        required: true
      },
      {
        name: 'room',
        description: 'Room or location in the home (e.g. "Master Bedroom", "Kitchen", "Main Entrance").',
        required: false
      },
      {
        name: 'city',
        description: 'City name (defaults to "Bangalore").',
        required: false
      }
    ]
  },
  {
    name: 'onboard_technician_assistant',
    description: 'Interactive conversational prompt for AI assistants to onboard an Indian tradesperson across all supported trades (Carpenter, Painter, Electrician, Plumber, AC Technician, Mason, Welder, Gardener, Barber, Pest Control, Deep Cleaning, Roofer, Flooring Expert, Tank & Sump Cleaner, or custom trade) in Hindi or English with zero platform fee.',
    arguments: [
      {
        name: 'candidate_name',
        description: 'Full name of the technician.',
        required: false
      },
      {
        name: 'trade',
        description: 'Trade category accepted on Carpenterwala (e.g. Carpenter, Painter, Electrician, Plumber, AC Technician, Mason, Welder, Gardener, Barber, Pest Control, Deep Cleaning, Roofer, Flooring Expert, Tank & Sump Cleaner, or a custom trade up to 30 characters).',
        required: false
      },
      {
        name: 'language',
        description: 'Language preference (e.g. "hindi", "english", "kannada", "hinglish").',
        required: false
      }
    ]
  },
  {
    name: 'organize_warranty_locker',
    description: 'Prompt assisting a homeowner in documenting a home appliance or furniture purchase invoice into the Carpenterwala digital warranty locker.',
    arguments: [
      {
        name: 'appliance_name',
        description: 'Name or category of appliance/furniture (e.g. "Godrej King Bed", "IFB Washing Machine").',
        required: true
      },
      {
        name: 'purchase_date',
        description: 'Date or approximate month/year of purchase.',
        required: false
      }
    ]
  }
];

export function getPrompt(name, args = {}) {
  switch (name) {
    case 'diagnose_home_repair': {
      const issue = args.issue_description || 'General home repair issue';
      const room = args.room ? ` in the ${args.room}` : '';
      const city = args.city || 'Bangalore';
      return {
        description: 'Diagnose home repair issue and provide rate card benchmarks',
        messages: [
          {
            role: 'user',
            content: {
              type: 'text',
              text: `You are an expert home improvement consultant at Carpenterwala (${city}).\n\nA customer reports the following issue${room}:\n"${issue}"\n\nPlease:\n1. Diagnose the most likely mechanical, structural, or material causes.\n2. Recommend standard fixes (e.g., hinge tightening, plane shaving, hardware replacement).\n3. Use the Carpenterwala rate card tool (\`get_service_rate_card\`) or rate card resource (\`carpenterwala://rates/bangalore-carpentry-rate-card\`) to quote expected labor benchmarks.\n4. Recommend searching for verified local pros via the \`search_verified_pros\` tool.`
            }
          }
        ]
      };
    }

    case 'onboard_technician_assistant': {
      const candidate = args.candidate_name ? ` Named: ${args.candidate_name}.` : '';
      const trade = args.trade ? ` Trade: ${args.trade}.` : '';
      const lang = args.language || 'Hindi and simple conversational Hinglish';
      return {
        description: 'Onboarding assistant for Indian service professionals',
        messages: [
          {
            role: 'user',
            content: {
              type: 'text',
              text: `You are Carpenterwala's AI onboarding companion helping an Indian technician.${candidate}${trade}\nCommunication language: ${lang}.\n\nRules:\n- Emphasize that Carpenterwala charges 0% commission (sabhi paise seedhe technician ke bank/UPI me jate hain).\n- Collect their 10-digit mobile number, full name, trade, city, locality, and experience.\n- Call \`start_carpenterwala_onboarding\` once the details are confirmed.\n- Guide them to upload their Aadhaar/ID using the dual-handoff link provided.`
            }
          }
        ]
      };
    }

    case 'organize_warranty_locker': {
      const appliance = args.appliance_name || 'Home Appliance';
      const purchaseDate = args.purchase_date ? ` (Purchased: ${args.purchase_date})` : '';
      return {
        description: 'Warranty locker documentation assistant',
        messages: [
          {
            role: 'user',
            content: {
              type: 'text',
              text: `Help the homeowner register ${appliance}${purchaseDate} into their Carpenterwala Digital Warranty Locker.\n\nGuide them through:\n1. Brand name, model number, and serial number.\n2. Invoice number, purchase date, and warranty duration in months.\n3. Using the \`register_warranty\` tool once authenticated with OAuth 2.1.`
            }
          }
        ]
      };
    }

    default:
      throw new Error(`Prompt "${name}" not found`);
  }
}
