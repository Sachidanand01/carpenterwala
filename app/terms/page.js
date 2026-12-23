import Link from 'next/link';
import Breadcrumbs from '@/components/Breadcrumbs';

export const metadata = {
  title: "Terms and Conditions | Carpenterwala",
  description: "Read the Terms and Conditions for using Carpenterwala, our 0% commission home services directory, Digital Warranty Locker, and AI Assistant / MCP Connectors.",
  alternates: {
    canonical: 'https://carpenterwala.com/terms',
  },
};

const sections = [
  {
    id: "intro",
    title: "1. Introduction & Acceptance",
    content:
      "Welcome to Carpenterwala Marketplace (\"Carpenterwala\", \"we\", \"us\", or \"our\"), owned and operated by Sachidanand Singh. These Terms and Conditions govern your access to and use of https://carpenterwala.com, our Customer and Service Professional portals, our Digital Warranty Locker, and our Remote Model Context Protocol (MCP) server and AI Assistant Connectors (including ChatGPT, Claude, Glama, and MCP-compatible clients). By using the platform or connecting an AI assistant to Carpenterwala, you agree to be bound by these Terms."
  },
  {
    id: "services",
    title: "2. 0% Commission Marketplace Role",
    content:
      "Carpenterwala operates a 0% commission digital directory and booking platform connecting homeowners (\"Customers\") with independent, background-verified trade professionals (\"Pros\") across carpentry, painting, plumbing, and electrical services. Carpenterwala does not employ service professionals, does not perform physical repair work directly, and acts strictly as a technology intermediary to facilitate discovery, transparent labor rate benchmarks, and direct connection."
  },
  {
    id: "payments",
    title: "3. Direct Peer-to-Peer Payments & Invoices",
    content:
      "Carpenterwala charges zero (0%) platform commission and does not process online prepayments, hold customer escrow, or collect platform fees on trade labor. Customers agree on the final work scope directly with the independent Professional and settle payment directly via Cash, UPI (Google Pay, PhonePe, Paytm), or direct bank transfer (NEFT/IMPS) upon inspecting the completed job. Because payments are settled directly between Customer and Professional, Carpenterwala does not issue corporate GST labor invoices on behalf of independent technicians. Standard labor rate cards and online cost calculators are transparent benchmark estimates only and exclude hardware or raw materials unless agreed directly with the Professional."
  },
  {
    id: "cancellation",
    title: "4. Phone-First Coordination, Rescheduling & Cancellations",
    content:
      "Carpenterwala follows a Phone-First policy because technicians work on active job sites with tools and electrical lines. Customers can reschedule or cancel an active booking via the website or an authenticated AI assistant connector. If a Professional is already en route, Customers are expected to notify them promptly via the direct phone number provided with the booking. Since Carpenterwala does not collect prepayments or hold escrow, any payment adjustments or material reimbursements are settled directly between the Customer and the Professional."
  },
  {
    id: "ai-connectors",
    title: "5. AI Assistant & Remote MCP Connector Terms",
    content:
      "When you access Carpenterwala through third-party AI assistants (such as ChatGPT, Claude, or Glama) via our Remote MCP server (/api/mcp): (a) authenticated actions require your explicit sign-in and consent via OAuth 2.1 + PKCE; (b) you are responsible for reviewing and confirming parameters before instructing an AI assistant to dispatch a booking, request a callback, cancel/reschedule an appointment, submit a review, or delete a warranty record; (c) automated tool outputs such as labor estimates, wastage calculations, and AI-extracted warranty details are provided for convenience and must be independently verified by you; and (d) your use of third-party AI platforms is also subject to those platforms' own terms of service and privacy policies."
  },
  {
    id: "warranty-locker",
    title: "6. Digital Warranty Locker & AI OCR Disclaimer",
    content:
      "Our Digital Warranty Locker allows authenticated Customers to store personal backup copies of appliance receipts, tax invoices, and warranty cards, and optionally pre-fill details using AI-powered OCR scanning. These uploads and automated expiry reminders are provided strictly for personal convenience and reference. AI OCR extraction is best-effort and may occasionally misread faded or handwritten bills—you are solely responsible for verifying and confirming all extracted fields before saving. Carpenterwala is not a warranty provider, insurer, or legal custodian of manufacturer warranty claims, and bears no liability for manufacturer coverage eligibility or expired warranties."
  },
  {
    id: "user-conduct",
    title: "7. User & Professional Responsibilities",
    content:
      "Customers must provide accurate contact and locality information, ensure a safe working environment, and treat service professionals with respect. Service Professionals must provide truthful trade credentials and KYC documents during onboarding, maintain lawful conduct, and honor transparent pricing discussions. Fraudulent bookings, fake reviews, spam, scraping abuse, rate-limit circumvention, or harassment will result in immediate account suspension or permanent removal."
  },
  {
    id: "liability",
    title: "8. Disclaimer of Warranties & Limitation of Liability",
    content:
      "The Carpenterwala website, calculators, Digital Warranty Locker, and MCP/AI integrations are provided on an \"as is\" and \"as available\" basis without warranties of any kind. Independent Professionals are solely responsible for the quality, safety, workmanship, and materials of the services they perform. To the maximum extent permitted by applicable Indian law, Carpenterwala shall not be liable for any indirect, incidental, special, consequential, or property damages arising from services performed by independent Professionals, temporary service interruptions, or third-party AI client behavior."
  },
  {
    id: "privacy",
    title: "9. Privacy Policy & Data Protection",
    content:
      "Your use of Carpenterwala—including OAuth 2.1 authentication, Digital Warranty Locker storage, AI OCR scanning, and Remote MCP integrations—is governed by our Privacy Policy at https://carpenterwala.com/privacy. Please review it carefully to understand our data practices, third-party sub-processors, 90-day KYC auto-purge policy, and data deletion rights."
  },
  {
    id: "governing-law",
    title: "10. Governing Law & Contact",
    content:
      "These Terms and Conditions are governed by and construed in accordance with the laws of India. Any disputes arising out of or relating to these Terms or the platform shall be subject to the exclusive jurisdiction of the competent courts in Bangalore, Karnataka, India. Carpenterwala is independently owned and operated by Sachidanand Singh. For legal or support inquiries, contact us at contact@carpenterwala.com."
  }
];

export default function TermsPage() {
  return (
    <div className="container animate-fade-in" style={{ padding: "2rem 2rem 4rem 2rem" }}>
      <Breadcrumbs items={[
        { name: "Home", url: "/" },
        { name: "Terms & Conditions", url: "/terms" }
      ]} />
      <div style={{ marginBottom: "4rem" }}>
        <h1 className="text-gradient" style={{ fontSize: "3rem", marginBottom: "1rem" }}>Terms &amp; Conditions</h1>
        <p style={{ opacity: 0.7 }}>Last updated: December 7, 2026</p>
      </div>

      <div className="footer-grid" style={{ gridTemplateColumns: "1fr 3fr", gap: "4rem", alignItems: "start" }}>
        {/* Sidebar Navigation */}
        <div className="glass sticky-top" style={{ padding: "1.5rem", position: "sticky", top: "2rem" }}>
          <h2 style={{ marginBottom: "1.5rem", fontSize: "1rem", color: "var(--primary)", fontWeight: "bold" }}>TABLE OF CONTENTS</h2>
          <nav className="flex flex-col gap-3">
            {sections.map(section => (
              <a
                key={section.id}
                href={`#${section.id}`}
                className="toc-link"
              >
                {section.title}
              </a>
            ))}
          </nav>
        </div>

        {/* Content Area */}
        <div className="flex flex-col gap-8">
          {sections.map(section => (
            <div key={section.id} id={section.id} className="glass" style={{ padding: "2.5rem" }}>
              <h2 style={{ marginBottom: "1.5rem", fontSize: "1.8rem" }}>{section.title}</h2>
              <p style={{ lineHeight: "1.8", opacity: 0.85, fontSize: "1.05rem" }}>
                {section.content}
              </p>
            </div>
          ))}

          <div className="glass" style={{ padding: "2rem", textAlign: "center", background: "rgba(59, 130, 246, 0.1)" }}>
            <p style={{ marginBottom: "0.75rem" }}>Have questions about our terms or AI connector policies?</p>
            <p style={{ marginBottom: "1.5rem", fontSize: "0.95rem", opacity: 0.8 }}>
              Email us at <a href="mailto:contact@carpenterwala.com" style={{ color: "var(--accent)", fontWeight: 600 }}>contact@carpenterwala.com</a> or review our{' '}
              <Link href="/privacy" style={{ color: "var(--accent)", fontWeight: 600 }}>Privacy Policy</Link>.
            </p>
            <Link href="/contact" className="btn btn-primary">Contact Legal &amp; Support Team</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
